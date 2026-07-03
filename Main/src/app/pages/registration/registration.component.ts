
import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faFilm } from '@fortawesome/free-solid-svg-icons';
import * as bcrypt from 'bcryptjs';

@Component({
  selector: 'app-registration',
  standalone: true,
  imports: [CommonModule, FormsModule, FontAwesomeModule],
  templateUrl: './registration.component.html',
  styleUrls: ['./registration.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RegistrationComponent {
  // FontAwesome icon
  faFilm = faFilm;

  // form fields
  name = '';
  email = '';
  password = '';
  confirmPassword = '';

  private http = inject(HttpClient);
  private router = inject(Router);

  async handleRegister() {
    // Basic validation
    if (this.password !== this.confirmPassword) {
      alert('Passwords do not match!');
      return;
    }
    if (this.password.length < 8) {
      alert('Password must be at least 8 characters long.');
      return;
    }

    // Hash password
    const saltRounds = 10;
    const hashedPassword = bcrypt.hashSync(this.password, saltRounds);

    const newUser = {
      name: this.name,
      email: this.email,
      password: hashedPassword,
      isAdmin: false,
      createdAt: new Date().toISOString()
    };

    try {
      const response = await this.http.post('http://localhost:3002/users', newUser).toPromise();
      console.log('User created:', response);
      this.router.navigate(['/login']);
    } catch (error) {
      console.error('Error creating user:', error);
      alert('There was a problem creating your account. Please try again.');
    }
  }
}
