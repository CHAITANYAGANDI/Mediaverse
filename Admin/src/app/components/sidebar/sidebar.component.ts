import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faTachometerAlt,
  faFilm,
  faChevronRight,
  faUsers,
  IconDefinition
} from '@fortawesome/free-solid-svg-icons';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FontAwesomeModule
  ],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css']
})
export class SidebarComponent {
  // FontAwesome icons
  faTachometerAlt: IconDefinition = faTachometerAlt;
  faFilm:           IconDefinition = faFilm;
  faChevronRight:   IconDefinition = faChevronRight;
  faUsers:          IconDefinition = faUsers;

  contentOpen = false;
  userOpen    = false;

  constructor(private router: Router) {}

  toggleContentMenu(): void {
    this.verifyToken();
    this.contentOpen = !this.contentOpen;
  }

  toggleUserMenu(): void {
    this.verifyToken();
    this.userOpen = !this.userOpen;
  }

  private isTokenExpired(token: string | null): boolean {
    if (!token) return true;
    try {
      const payload: any = JSON.parse(atob(token.split('.')[1]));
      return payload.exp * 1000 < Date.now();
    } catch {
      return true;
    }
  }

  verifyToken(): void {
    const token = localStorage.getItem('jwtToken');
    if (!token || this.isTokenExpired(token)) {
      localStorage.removeItem('jwtToken');
      localStorage.removeItem('loggedInUser');
      this.router.navigate(['/login']);
    }
  }
}
