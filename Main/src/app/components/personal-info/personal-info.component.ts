import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { ToastrService } from 'ngx-toastr';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-personal-info',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    HttpClientModule,
    RouterModule,
  ],
  templateUrl: './personal-info.component.html',
  styleUrls: ['./personal-info.component.css'],
})
export class PersonalInfoComponent implements OnInit {
  user: any = null;
  gender = 'Male';
  dob = '';
  country = 'United States';
  loading = true;
  error = '';

  private apiUrl = 'http://localhost:3002';
  private http = inject(HttpClient);
  private router = inject(Router);
  private toastr = inject(ToastrService);

  ngOnInit(): void {
    const stored = localStorage.getItem('loggedInUser');
    if (!stored) {
      this.error = 'No logged-in user found.';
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
    if (!parsed.id) {
      this.error = 'Logged-in user has no ID.';
      this.loading = false;
      return;
    }

    this.http.get<any>(`${this.apiUrl}/users/${parsed.id}`).subscribe({
      next: data => {
        this.user = data;
        if (data.gender) this.gender = data.gender;
        if (data.dob) this.dob = data.dob;
        if (data.country) this.country = data.country;
        this.loading = false;
      },
      error: err => {
        console.error(err);
        this.error = 'Error fetching user data.';
        this.loading = false;
      }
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

    if (!this.user) {
      this.error = 'No user data loaded.';
      this.toastr.error(this.error, '', {
        positionClass: 'toast-bottom-center',
        timeOut: 3000,
      });
      return;
    }

    try {
      const updated = await firstValueFrom(
        this.http.patch<any>(
          `${this.apiUrl}/users/${this.user.id}`,
          { gender: this.gender, dob: this.dob, country: this.country }
        )
      );
      localStorage.setItem('loggedInUser', JSON.stringify(updated));
      this.toastr.success('Personal Information updated successfully!', '', {
        positionClass: 'toast-bottom-center',
        timeOut: 3000,
      });
      setTimeout(() => this.router.navigate(['/account-settings']), 3000);
    } catch (err) {
      console.error(err);
      this.error = 'Failed to update personal information. Please try again.';
      this.toastr.error(this.error, '', {
        positionClass: 'toast-bottom-center',
        timeOut: 3000,
      });
    }
  }
}
