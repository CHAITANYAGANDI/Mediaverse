import { Component } from '@angular/core';
import { RouterOutlet }       from '@angular/router';
import { CommonModule }  from '@angular/common';
import { AdminNavbarComponent } from './components/navbar/navbar.component';
import { SidebarComponent }     from './components/sidebar/sidebar.component';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    AdminNavbarComponent,
    SidebarComponent
  ],
  templateUrl: './app.component.html',
  styleUrls:   ['./app.component.css']
})
export class AppComponent {
  showLayout = true; 
  constructor(private router: Router) {
    this.router.events
      .pipe(filter(e => e instanceof NavigationEnd))
      .subscribe((e: NavigationEnd) => {
        this.showLayout = e.urlAfterRedirects !== '/login';
      });
  }
}
