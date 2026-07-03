
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse, HttpClientModule } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';
import { catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';

interface User {
  id: number;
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
  selector: 'app-view-users',
  standalone: true,
  imports: [CommonModule, HttpClientModule, RouterModule],
  templateUrl: './view-users.component.html',
  styleUrls: ['./view-users.component.css']
})
export class ViewUsersComponent implements OnInit {
  users: User[] = [];
  isLoading = true;
  error: string | null = null;

  constructor(private http: HttpClient, private router: Router) {}

  ngOnInit(): void {
    const token = localStorage.getItem('jwtToken');
    if (!token || this.isTokenExpired(token)) {
      localStorage.removeItem('jwtToken');
      localStorage.removeItem('loggedInUser');
      this.router.navigate(['/login']);
      return;
    }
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

  private fetchUsers(): void {
    this.isLoading = true;
    this.error = null;

    this.http.get<User[]>('http://localhost:3002/users')
      .pipe(
        catchError((err: HttpErrorResponse) => {
          console.error('Error fetching users:', err);
          this.error = 'Failed to load users. Please try again later.';
          this.isLoading = false;
          return throwError(err);
        })
      )
      .subscribe(data => {
        this.users = data;
        this.isLoading = false;
      });
  }
}
