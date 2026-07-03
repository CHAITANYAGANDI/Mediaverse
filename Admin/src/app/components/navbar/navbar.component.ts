import { Component } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ToastrService } from 'ngx-toastr';
import { FontAwesomeModule, FaIconLibrary } from '@fortawesome/angular-fontawesome';
import { faFilm, faUserCircle } from '@fortawesome/free-solid-svg-icons';

@Component({
  selector: 'app-admin-navbar',
  standalone: true,
  imports: [
    CommonModule, 
    RouterModule,    
    FontAwesomeModule  
  ],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class AdminNavbarComponent {
  faFilm = faFilm;
  faUserCircle = faUserCircle;
  showDropdown = false;

  constructor(
    private router: Router,
    private toastr: ToastrService,
    library: FaIconLibrary
  ) {
    library.addIcons(faFilm, faUserCircle);
  }
  get isAdmin(): boolean {
    const stored = localStorage.getItem('loggedInUser');
    if (!stored) return false;
    try {
      return JSON.parse(stored).isAdmin === true;
    } catch {
      return false;
    }
  }

  toggleDropdown() {
    this.showDropdown = !this.showDropdown;
  }

  handleLogout() {
    this.toastr.success('You have been logged out successfully!', '', {
      positionClass: 'toast-bottom-center',
      timeOut: 3000
    });
    localStorage.removeItem('loggedInUser');
    localStorage.removeItem('jwtToken');
    this.showDropdown = false;
    setTimeout(() => this.router.navigate(['/login']), 1000);
  }
}
