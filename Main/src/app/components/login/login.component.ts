import { Component, OnInit, inject, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule, NgForm } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faFilm } from '@fortawesome/free-solid-svg-icons';
import { ToastrService } from 'ngx-toastr';
import { finalize } from 'rxjs';


import * as bcrypt from 'bcryptjs'; 
import { SignJWT } from 'jose';


const SECRET_KEY_STRING = 'Leda_Castor_007'; 
const SECRET_KEY = new TextEncoder().encode(SECRET_KEY_STRING);

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    FontAwesomeModule
  ],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LoginComponent implements OnInit {

  private router = inject(Router);
  private http = inject(HttpClient);
  private toastr = inject(ToastrService);
  private cdRef = inject(ChangeDetectorRef);

  email = '';
  password = '';
  loading = false;
  faFilm = faFilm;

  ngOnInit(): void {
    if (localStorage.getItem('loggedInUser') && localStorage.getItem('jwtToken')) {
      this.router.navigate(['/']);
    }
  }

  
  async handleLogin(loginForm: NgForm): Promise<void> { 
    if (loginForm.invalid) {
      this.toastr.error('Please fill in both email and password.');
      return;
    }

    this.loading = true;
    this.cdRef.markForCheck();

    try {
     
      const users = await this.fetchAllUsers();

     
      const foundUser = users.find(user => user.email === this.email);

     
      if (foundUser && bcrypt.compareSync(this.password, foundUser.password)) {
     
        console.log('Demo login successful:', foundUser);

        
        let token = 'dummy-token-signing-failed'; 
        try {
            token = await new SignJWT({ name: foundUser.name, id: foundUser.id }) 
              .setProtectedHeader({ alg: 'HS256' })
              .setIssuedAt() 
              .setExpirationTime('1h') 
              .sign(SECRET_KEY);
        } catch(jwtError) {
            console.error("!!! Error signing JWT client-side:", jwtError);
            this.toastr.error('Could not create session token.');
            this.loading = false;
            this.cdRef.markForCheck();
            return;
        }


        localStorage.setItem('loggedInUser', JSON.stringify(foundUser));
        localStorage.setItem('jwtToken', token);

        this.toastr.success(`Welcome back, ${foundUser.name?.split(' ')[0] || 'User'}!`);

        setTimeout(() => {
          this.router.navigate(['/']);
        }, 1000);

      } else {
      
        this.toastr.error('Invalid email or password');
      }

    } catch (error) {
        
        console.error('Error during demo login process:', error);
        this.toastr.error('Could not verify credentials. Server might be down.');

    } finally {
        this.loading = false;
        this.cdRef.markForCheck();
    }
  }

  
  private fetchAllUsers(): Promise<any[]> {
   
      return new Promise((resolve, reject) => {
          this.http.get<any[]>('http://localhost:3002/users').subscribe({
              next: (data) => resolve(data),
              error: (err) => reject(err)
          });
      });
  }
}