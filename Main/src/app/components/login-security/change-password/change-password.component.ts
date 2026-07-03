import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClientModule, HttpClient } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { firstValueFrom } from 'rxjs';
import * as bcrypt from 'bcryptjs';

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    HttpClientModule,
    RouterModule,
  ],
  templateUrl: './change-password.component.html',
  styleUrls: ['./change-password.component.css'],
})
export class ChangePasswordComponent implements OnInit {
  currentPasswordInput = '';
  newPassword = '';
  retypeNewPassword = '';

  user: any = null;
  loading = true;
  error = '';

  private apiUrl = 'http://localhost:3002';
  private http = inject(HttpClient);
  private router = inject(Router);
  private toastr = inject(ToastrService);

  ngOnInit(): void {
    const stored = localStorage.getItem('loggedInUser');
    if (!stored) {
      this.error = 'No logged-in user found in localStorage.';
      this.loading = false;
      return;
    }
    let parsed: any;
    try {
      parsed = JSON.parse(stored);
    } catch {
      this.error = 'Corrupted user data in localStorage.';
      this.loading = false;
      return;
    }
    if (!parsed.id) {
      this.error = 'Logged-in user has no ID field.';
      this.loading = false;
      return;
    }

    this.http.get<any>(`${this.apiUrl}/users/${parsed.id}`).subscribe({
      next: data => {
        this.user = data;
        this.loading = false;
      },
      error: err => {
        console.error(err);
        this.error = 'Error fetching user data from server.';
        this.loading = false;
      }
    });
  }

  private isTokenExpired(token: string | null): boolean {
    if (!token) return true;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.exp * 1000 < Date.now();
    } catch {
      return true;
    }
  }

  private verifyToken(): boolean {
    const token = localStorage.getItem('jwtToken');
    if (!token || this.isTokenExpired(token)) {
      localStorage.removeItem('jwtToken');
      localStorage.removeItem('loggedInUser');
      this.toastr.error('Session expired. Please log in again.', '', {
        positionClass: 'toast-bottom-center',
        timeOut: 3000
      });
      this.router.navigate(['/login']);
      return false;
    }
    return true;
  }

  async handleSaveChanges(): Promise<void> {
    if (!this.verifyToken()) return;
    this.error = '';

    if (!this.user) {
      this.error = 'No user data loaded.';
      this.toastr.error(this.error, '', {
        positionClass: 'toast-bottom-center',
        timeOut: 3000
      });
      return;
    }

    // Validate current password
    if (!bcrypt.compareSync(this.currentPasswordInput, this.user.password)) {
      this.error = 'Current password is incorrect.';
      this.toastr.error(this.error, '', {
        positionClass: 'toast-bottom-center',
        timeOut: 3000
      });
      return;
    }

    // Validate new passwords match
    if (this.newPassword !== this.retypeNewPassword) {
      this.error = 'New passwords do not match.';
      this.toastr.error(this.error, '', {
        positionClass: 'toast-bottom-center',
        timeOut: 3000
      });
      return;
    }

    try {
      const hashed = bcrypt.hashSync(this.newPassword, 10);
      const updatedUser = await firstValueFrom(
        this.http.patch<any>(
          `${this.apiUrl}/users/${this.user.id}`,
          { password: hashed }
        )
      );
      localStorage.setItem('loggedInUser', JSON.stringify(updatedUser));
      this.toastr.success('Password updated successfully!', '', {
        positionClass: 'toast-bottom-center',
        timeOut: 3000
      });
      setTimeout(() => this.router.navigate(['/login-security']), 3000);
    } catch (err) {
      console.error(err);
      this.error = 'Failed to update password. Please try again.';
      this.toastr.error(this.error, '', {
        positionClass: 'toast-bottom-center',
        timeOut: 3000
      });
    }
  }
}
