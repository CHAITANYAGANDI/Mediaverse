
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse, HttpClientModule } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import * as bcrypt from 'bcryptjs';

@Component({
  selector: 'app-add-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule, RouterModule],
  templateUrl: './add-admin.component.html',
  styleUrls: ['./add-admin.component.css']
})
export class AddAdminComponent {
  formData = {
    name: '',
    user_name: '',
    email: '',
    password: ''
  };
  error: string | null = null;

  constructor(
    private http: HttpClient,
    private router: Router,
    private toastr: ToastrService
  ) {}

  private isTokenExpired(token: string): boolean {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.exp * 1000 < Date.now();
    } catch {
      return true;
    }
  }

  handleSubmit(): void {
    this.error = null;

    // Basic validation
    if (
      !this.formData.name.trim() ||
      !this.formData.user_name.trim() ||
      !this.formData.email.trim() ||
      !this.formData.password.trim()
    ) {
      this.error = 'Please fill in all fields.';
      return;
    }

    // Token check
    const token = localStorage.getItem('jwtToken');
    if (!token || this.isTokenExpired(token)) {
      this.toastr.error('Session expired. Please log in again.', '', {
        positionClass: 'toast-bottom-center',
        timeOut: 3000
      });
      localStorage.clear();
      this.router.navigate(['/login']);
      return;
    }

    // Hash password
    const saltRounds = 10;
    const hashedPassword = bcrypt.hashSync(this.formData.password, saltRounds);

    // New admin object
    const newAdmin = {
      name: this.formData.name.trim(),
      user_name: this.formData.user_name.trim(),
      email: this.formData.email.trim().toLowerCase(),
      password: hashedPassword,
      isAdmin: true,
      createdAt: new Date().toISOString()
    };

    this.http.post('http://localhost:3002/users', newAdmin)
      .subscribe({
        next: () => {
          this.toastr.success('New admin added successfully!', '', {
            positionClass: 'toast-bottom-center',
            timeOut: 3000
          });
          this.router.navigate(['/user-management/view']);
        },
        error: (err: HttpErrorResponse) => {
          console.error('Error adding admin:', err);
          this.error = 'Failed to add admin. Please try again.';
          this.toastr.error('Failed to add admin. Please try again.', '', {
            positionClass: 'toast-bottom-center',
            timeOut: 3000
          });
        }
      });
  }
}