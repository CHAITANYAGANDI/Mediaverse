import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse, HttpClientModule } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';
import { ToastrService } from 'ngx-toastr';

interface User {
  id: number | string;
  name?: string;
  email?: string;
  user_name?: string;
  isAdmin?: boolean;
  createdAt?: string;
}

@Component({
  selector: 'app-change-user-role',
  standalone: true,
  imports: [CommonModule, HttpClientModule, RouterModule],
  templateUrl: './change-user-role.component.html',
  styleUrls: ['./change-user-role.component.css']
})
export class ChangeUserRoleComponent implements OnInit {
  users: User[] = [];
  isLoading = true;
  error: string | null = null;

  showConfirmModal = false;
  userToChange: User | null = null;

  constructor(
    private http: HttpClient,
    private router: Router,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    if (!this.verifyToken()) return;
    this.fetchUsers();
  }

  private isTokenExpired(token: string): boolean {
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
      localStorage.clear();
      this.toastr.error('Session expired. Please log in again.', '', {
        positionClass: 'toast-bottom-center',
        timeOut: 3000
      });
      this.router.navigate(['/login']);
      return false;
    }
    return true;
  }

  private fetchUsers(): void {
    this.isLoading = true;
    this.http.get<User[]>('http://localhost:3002/users')
      .subscribe({
        next: data => {
          this.users = data;
          this.error = null;
          this.isLoading = false;
        },
        error: (err: HttpErrorResponse) => {
          console.error('Error fetching users:', err);
          this.error = 'Failed to load users.';
          this.isLoading = false;
        }
      });
  }

  openConfirmModal(user: User): void {
    if (!this.verifyToken()) return;
    this.userToChange = user;
    this.showConfirmModal = true;
  }

  confirmChangeRole(): void {
    if (!this.verifyToken() || !this.userToChange) return;
    const newRole = !this.userToChange.isAdmin;
    this.http.patch<User>(
      `http://localhost:3002/users/${this.userToChange.id}`,
      { isAdmin: newRole }
    ).subscribe({
      next: () => {
        this.users = this.users.map(u =>
          u.id === this.userToChange!.id ? { ...u, isAdmin: newRole } : u
        );
        this.toastr.success(
          `User "${this.userToChange!.name}" role changed successfully!`,
          '', { positionClass: 'toast-bottom-center', timeOut: 3000 }
        );
        this.cancelChangeRole();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error changing user role:', err);
        this.toastr.error('Failed to change role.', '', { positionClass: 'toast-bottom-center', timeOut: 3000 });
        this.cancelChangeRole();
      }
    });
  }

  cancelChangeRole(): void {
    this.showConfirmModal = false;
    this.userToChange = null;
  }
}