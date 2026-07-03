import {
    Component,
    OnInit,
    inject,
  } from '@angular/core';
  import { CommonModule } from '@angular/common';
  import { Router, RouterModule } from '@angular/router';
  import { HttpClientModule, HttpClient } from '@angular/common/http';
  import { ToastrService } from 'ngx-toastr';
  import { faTimes } from '@fortawesome/free-solid-svg-icons';
  import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
  import { firstValueFrom } from 'rxjs';
  
  @Component({
    selector: 'app-account-settings',
    standalone: true,
    imports: [
      CommonModule,
      RouterModule,
      HttpClientModule,
      
      FontAwesomeModule,
    ],
    templateUrl: './account-settings.component.html',
    styleUrls: ['./account-settings.component.css'],
  })
  export class AccountSettingsComponent implements OnInit {
    faTimes = faTimes;
    showConfirm = false;
    private apiUrl = 'http://localhost:3002';
  
    private http = inject(HttpClient);
    private router = inject(Router);
    private toastr = inject(ToastrService);
  
    ngOnInit() {}
  
    /** Decode & check JWT exp */
    private isTokenExpired(token: string | null): boolean {
      if (!token) return true;
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        return payload.exp * 1000 < Date.now();
      } catch {
        return true;
      }
    }
  
    /** if no token or expired, log out */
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
  
    handleEditProfile() {
      if (!this.verifyToken()) return;
      this.router.navigate(['/edit-profile']);
    }
  
    handleLoginSecurity() {
      if (!this.verifyToken()) return;
      this.router.navigate(['/login-security']);
    }
  
    handlePersonalInfo() {
      if (!this.verifyToken()) return;
      this.router.navigate(['/personal-info']);
    }
  
    handleDeleteAccountClick() {
      if (!this.verifyToken()) return;
      this.showConfirm = true;
    }
  
    handleCancelDelete() {
      this.showConfirm = false;
    }
  
    /** Remove all records for this user in a table */
    private async deleteAllUserRecords(table: string, userId: number) {
      const items: any[] = await firstValueFrom(
        this.http.get<any[]>(`${this.apiUrl}/${table}?user_id=${userId}`)
      );
      for (const it of items) {
        await firstValueFrom(
          this.http.delete(`${this.apiUrl}/${table}/${it.id}`)
        );
      }
    }
  
    /** Confirm & perform full account deletion */
    async handleConfirmDelete() {
      try {
        // re‑verify token
        const token = localStorage.getItem('jwtToken');
        if (!token || this.isTokenExpired(token)) {
          throw new Error('Session expired');
        }
  
        // get user
        const stored = localStorage.getItem('loggedInUser');
        if (!stored) throw new Error('Not logged in');
        const user = JSON.parse(stored);
        const userId = user.id;
        if (!userId) throw new Error('No user ID');
  
        // delete related tables
        await this.deleteAllUserRecords('user_ratings', userId);
        await this.deleteAllUserRecords('watch_list', userId);
        await this.deleteAllUserRecords('watch_history', userId);
        await this.deleteAllUserRecords('preferred_list', userId);
        await this.deleteAllUserRecords('user_requested_media', userId);
  
        // delete user
        await firstValueFrom(
          this.http.delete(`${this.apiUrl}/users/${userId}`)
        );
  
        // clear storage & notify
        localStorage.removeItem('jwtToken');
        localStorage.removeItem('loggedInUser');
        this.toastr.success('Account deleted successfully!', '', {
          positionClass: 'toast-bottom-center',
          timeOut: 3000,
        });
  
        setTimeout(() => this.router.navigate(['/login']), 3000);
      } catch (err) {
        console.error(err);
        this.toastr.error(
          err instanceof Error ? err.message : 'Failed to delete account.',
          '',
          { positionClass: 'toast-bottom-center', timeOut: 3000 }
        );
      } finally {
        this.showConfirm = false;
      }
    }
  }
  