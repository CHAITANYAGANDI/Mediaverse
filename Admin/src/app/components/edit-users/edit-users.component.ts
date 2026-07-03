import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { HttpClient, HttpErrorResponse, HttpClientModule } from '@angular/common/http';
import { ToastrService } from 'ngx-toastr';

interface User {
  id: number | string;
  name?: string;
  email?: string;
  user_name?: string;
  bio?: string;
  gender?: string;
  dob?: string;
  country?: string;
  isAdmin?: boolean;
  createdAt?: string;
}

@Component({
  selector: 'app-edit-users',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule, RouterModule],
  templateUrl: './edit-users.component.html',
  styleUrls: ['./edit-users.component.css']
})
export class EditUsersComponent implements OnInit {
  users: User[] = [];
  isLoading = true;
  error: string | null = null;

  showModal = false;
  editingUser: User | null = null;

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

  openEditModal(user: User): void {
    if (!this.verifyToken()) return;
    this.editingUser = { ...user };
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    this.editingUser = null;
  }

  handleSave(): void {
    if (!this.verifyToken() || !this.editingUser) return;

    const { id, name, email, user_name, bio, gender, dob, country } = this.editingUser;
    this.http.patch<User>(
      `http://localhost:3002/users/${id}`,
      { name, email, user_name, bio, gender, dob, country }
    ).subscribe({
      next: updated => {
        this.users = this.users.map(u => u.id === updated.id ? updated : u);
        this.toastr.success('User updated successfully!', '', {
          positionClass: 'toast-bottom-center', timeOut: 3000
        });
        this.closeModal();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error updating user:', err);
        this.toastr.error('Failed to update user. Please try again.', '', {
          positionClass: 'toast-bottom-center', timeOut: 3000
        });
      }
    });
  }
}