import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { HttpClientModule, HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-login-security',
  standalone: true,
  imports: [CommonModule, RouterModule, HttpClientModule],
  templateUrl: './login-security.component.html',
  styleUrls: ['./login-security.component.css'],
})
export class LoginSecurityComponent implements OnInit {
  user: any = null;
  loading = true;
  error = '';

  private apiUrl = 'http://localhost:3002';
  private http = inject(HttpClient);
  private router = inject(Router);

  ngOnInit() {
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
      this.error = 'Corrupted user data.';
      this.loading = false;
      return;
    }

    const id = parsed.id;
    if (!id) {
      this.error = 'Logged-in user has no ID.';
      this.loading = false;
      return;
    }

    this.http.get<any>(`${this.apiUrl}/users/${id}`).subscribe({
      next: (data) => {
        this.user = data;
        this.loading = false;
      },
      error: (err) => {
        console.error(err);
        this.error = 'Error fetching user data from the server.';
        this.loading = false;
      },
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
      this.router.navigate(['/login']);
      return false;
    }
    return true;
  }

  handleEditName() {
    if (this.verifyToken()) this.router.navigate(['/change-name']);
  }

  handleEditEmail() {
    if (this.verifyToken()) this.router.navigate(['/change-email']);
  }

  handleEditPassword() {
    if (this.verifyToken()) this.router.navigate(['/change-password']);
  }

  handleDone() {
    if (this.verifyToken()) this.router.navigate(['/account-settings']);
  }

  get maskedPassword(): string {
    return this.user?.password ? '********' : '';
  }
}
