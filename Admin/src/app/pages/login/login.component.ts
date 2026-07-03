import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { firstValueFrom } from 'rxjs';
import * as bcrypt from 'bcryptjs';
import { SignJWT } from 'jose';
import { FontAwesomeModule, FaIconLibrary } from '@fortawesome/angular-fontawesome';
import { faFilm } from '@fortawesome/free-solid-svg-icons';

const SECRET_KEY = 'Leda_Castor_007';

@Component({
  selector: 'app-admin-login',
  standalone: true,
  imports: [
    RouterModule,
    HttpClientModule,
    FormsModule,
    FontAwesomeModule
  ],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class AdminLoginComponent implements OnInit {
  faFilm = faFilm;
  email = '';
  password = '';

  private http = inject(HttpClient);
  private router = inject(Router);
  private toastr = inject(ToastrService);

  constructor(library: FaIconLibrary) {
    library.addIcons(faFilm);
  }

  ngOnInit() {
    const stored = localStorage.getItem('loggedInUser');
    if (stored) {
      try {
        const u = JSON.parse(stored);
        if (u.isAdmin) {
          this.router.navigate(['/dashboard']);
        }
      } catch { /* ignore parse errors */ }
    }
  }

  async handleLogin() {
    try {
      const users: any[] = await firstValueFrom(
        this.http.get<any[]>('http://localhost:3002/users')
      );

      const found = users.find(u =>
        u.email === this.email && u.isAdmin === true
      );

      if (found && bcrypt.compareSync(this.password, found.password)) {
        // sign JWT
        const token = await new SignJWT({ name: found.name })
          .setProtectedHeader({ alg: 'HS256' })
          .setExpirationTime('1h')
          .sign(new TextEncoder().encode(SECRET_KEY));

        localStorage.setItem('loggedInUser', JSON.stringify(found));
        localStorage.setItem('jwtToken', token);

        this.toastr.success(
          `Welcome back, ${found.name.split(' ')[0]}!`,
          '',
          { positionClass: 'toast-bottom-center', timeOut: 3000 }
        );

        setTimeout(() => this.router.navigate(['/dashboard']), 1000);
      } else {
        this.toastr.error(
          'Invalid email or password',
          '',
          { positionClass: 'toast-bottom-center', timeOut: 3000 }
        );
      }
    } catch (err) {
      console.error('Error logging in:', err);
      this.toastr.error(
        'There was a problem logging in. Please try again.',
        '',
        { positionClass: 'toast-bottom-center', timeOut: 3000 }
      );
    }
  }
}
