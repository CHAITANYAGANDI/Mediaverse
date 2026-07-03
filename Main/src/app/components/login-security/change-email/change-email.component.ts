import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { ToastrService } from 'ngx-toastr';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-change-email',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    HttpClientModule,
    RouterModule,
  ],
  templateUrl: './change-email.component.html',
  styleUrls: ['./change-email.component.css'],
})
export class ChangeEmailComponent implements OnInit {
  currentEmail = '';
  newEmail = '';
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
    let user: any;
    try {
      user = JSON.parse(stored);
    } catch {
      this.error = 'Corrupted user data in localStorage.';
      this.loading = false;
      return;
    }
    if (!user.id) {
      this.error = 'Logged-in user has no ID field.';
      this.loading = false;
      return;
    }
    this.http.get<any>(`${this.apiUrl}/users/${user.id}`).subscribe({
      next: (data) => {
        this.currentEmail = data.email || '';
        this.loading = false;
      },
      error: (err) => {
        console.error(err);
        this.error = 'Error fetching user data from server.';
        this.loading = false;
      },
    });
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
      this.toastr.error('Session expired. Please log in again.', '', {
        positionClass: 'toast-bottom-center',
        timeOut: 3000,
      });
      this.router.navigate(['/login']);
      return false;
    }
    return true;
  }

  async handleSaveChanges(): Promise<void> {
    if (!this.verifyToken()) return;
    this.error = '';

    const stored = localStorage.getItem('loggedInUser');
    if (!stored) {
      this.error = 'No logged-in user found in localStorage.';
      return;
    }
    let user: any;
    try {
      user = JSON.parse(stored);
    } catch {
      this.error = 'Corrupted user data in localStorage.';
      return;
    }
    if (!user.id) {
      this.error = 'Logged-in user has no ID field.';
      return;
    }

    try {
      const updatedUser = await firstValueFrom(
        this.http.patch<any>(
          `${this.apiUrl}/users/${user.id}`,
          { email: this.newEmail }
        )
      );
      localStorage.setItem('loggedInUser', JSON.stringify(updatedUser));
      this.toastr.success('Email updated successfully!', '', {
        positionClass: 'toast-bottom-center',
        timeOut: 3000,
      });
      setTimeout(() => this.router.navigate(['/login-security']), 3000);
    } catch (err) {
      console.error(err);
      this.error = 'Failed to update email. Please try again.';
      this.toastr.error('Failed to update email. Please try again.', '', {
        positionClass: 'toast-bottom-center',
        timeOut: 3000,
      });
    }
  }
}
