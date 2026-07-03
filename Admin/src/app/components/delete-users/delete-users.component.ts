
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
  selector: 'app-delete-users',
  standalone: true,
  imports: [CommonModule, HttpClientModule, RouterModule],
  templateUrl: './delete-users.component.html',
  styleUrls: ['./delete-users.component.css']
})
export class DeleteUsersComponent implements OnInit {
  users: User[] = [];
  isLoading = true;
  error: string | null = null;

  showConfirmModal = false;
  userToDelete: User | null = null;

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
        positionClass: 'toast-bottom-center', timeOut: 3000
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
          this.error = 'Failed to load users. Please try again later.';
          this.isLoading = false;
        }
      });
  }

  openConfirmModal(user: User): void {
    if (!this.verifyToken()) return;
    this.userToDelete = user;
    this.showConfirmModal = true;
  }

  confirmDelete(): void {
    if (!this.verifyToken() || !this.userToDelete) return;

    this.http.delete(`http://localhost:3002/users/${this.userToDelete.id}`)
      .subscribe({
        next: () => {
          this.users = this.users.filter(u => u.id !== this.userToDelete!.id);
          this.toastr.success('User deleted successfully!', '', {
            positionClass: 'toast-bottom-center', timeOut: 3000
          });
          this.cancelDelete();
        },
        error: (err: HttpErrorResponse) => {
          console.error('Error deleting user:', err);
          this.toastr.error('Failed to delete user. Please try again.', '', {
            positionClass: 'toast-bottom-center', timeOut: 3000
          });
          this.cancelDelete();
        }
      });
  }

  cancelDelete(): void {
    this.showConfirmModal = false;
    this.userToDelete = null;
  }
}
