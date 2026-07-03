import {
    Component,
    OnInit,
    inject,
  } from '@angular/core';
  import { CommonModule } from '@angular/common';
  import { Router, RouterModule } from '@angular/router';
  import { HttpClientModule, HttpClient } from '@angular/common/http';
  import { FormsModule } from '@angular/forms';
  import { ToastrService } from 'ngx-toastr';
  import { firstValueFrom } from 'rxjs';
  
  @Component({
    selector: 'app-edit-profile',
    standalone: true,
    imports: [
      CommonModule,
      RouterModule,
      HttpClientModule,
      FormsModule,
    ],
    templateUrl: './edit-profile.component.html',
    styleUrls: ['./edit-profile.component.css']
  })
  export class EditProfileComponent implements OnInit {
    // match React defaultAvatar
    defaultAvatar = 
      `data:image/svg+xml,%3Csvg width='512' height='512' viewBox='0 0 512 512'` +
      ` fill='%23ccc' xmlns='http://www.w3.org/2000/svg'%3E` +
      `%3Cpath d='M256 256c70.7 0 128-57.3 128-128S326.7 0 256 0` +
      ` 128 57.3 128 128s57.3 128 128 128zm89.6 32h-11.2c-22 10.1-46.5` +
      ` 16-78.4 16s-56.4-5.9-78.4-16h-11.2C74.98 288 0 362.98 0 456v24` +
      ` c0 17.7 14.3 32 32 32h448c17.7 0 32-14.3 32-32v-24` +
      ` c0-93.02-74.98-168-166.4-168z'/%3E%3C/svg%3E')`;
  
    username = '';
    bio = '';
    profileImage = '';
    previewImage = '';
  
    private apiUrl = 'http://localhost:3002';
    private http = inject(HttpClient);
    private router = inject(Router);
    private toastr = inject(ToastrService);
  
    ngOnInit() {
      // load from localStorage
      const stored = localStorage.getItem('loggedInUser');
      if (!stored) {
        this.router.navigate(['/login']);
        return;
      }
      const user = JSON.parse(stored);
      this.username = user.user_name || '';
      this.bio = user.bio || '';
      this.profileImage = user.profile_image || '';
      this.previewImage = user.profile_image || '';
    }
  
    private isTokenExpired(token: string | null): boolean {
      if (!token) return true;
      try {
        const p = JSON.parse(atob(token.split('.')[1]));
        return p.exp * 1000 < Date.now();
      } catch {
        return true;
      }
    }
  
    private verifyToken(): boolean {
      const token = localStorage.getItem('jwtToken');
      if (!token || this.isTokenExpired(token)) {
        localStorage.removeItem('jwtToken');
        localStorage.removeItem('loggedInUser');
        this.router.navigate(['/login']);
        return false;
      }
      return true;
    }
  
    handleImageChange(evt: Event) {
      if (!this.verifyToken()) return;
      const input = evt.target as HTMLInputElement;
      if (!input.files?.length) return;
      const file = input.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        this.previewImage = reader.result as string;
        this.profileImage = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  
    async handleSave() {
      if (!this.verifyToken()) return;
      const stored = localStorage.getItem('loggedInUser');
      if (!stored) {
        this.toastr.error('No user logged in');
        return;
      }
      const user = JSON.parse(stored);
      try {
        const updated = {
          ...user,
          user_name: this.username,
          bio: this.bio,
          profile_image: this.profileImage
        };
        await firstValueFrom(
          this.http.patch(`${this.apiUrl}/users/${user.id}`, updated)
        );
        localStorage.setItem('loggedInUser', JSON.stringify(updated));
        this.toastr.success('Profile updated successfully!', '', {
          positionClass: 'toast-bottom-center'
        });
        // clear fields
        this.username = '';
        this.bio = '';
        this.profileImage = '';
        this.previewImage = '';
        setTimeout(() => this.router.navigate(['/account-settings']), 3000);
      } catch (err) {
        console.error(err);
        this.toastr.error('Error updating profile.', '', {
          positionClass: 'toast-bottom-center'
        });
      }
    }
  }
  