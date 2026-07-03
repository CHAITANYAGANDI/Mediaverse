import { Component, OnInit, OnDestroy, HostListener, ElementRef, inject, ViewChild, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, NavigationEnd, Event as RouterEvent } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faFilm, faSearch, faBookmark, faBell } from '@fortawesome/free-solid-svg-icons';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';

import { FilterService, FilterState } from '../../services/filter.service';


import { UserIconComponent } from '../user-icon/user-icon.component';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    FontAwesomeModule,
    UserIconComponent 
  ],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavbarComponent implements OnInit, OnDestroy {
  // Injected services
  private router = inject(Router);
  private filterService = inject(FilterService);
  private elementRef = inject(ElementRef);
  private cdRef = inject(ChangeDetectorRef);

  // Font Awesome Icons
  faFilm = faFilm;
  faSearch = faSearch;
  faBookmark = faBookmark;
  faBell = faBell;

  // Component State
  isScrolled = false;
  showSearchPanel = false;
  searchTerm = '';
  selectedGenre = 'All';
  selectedRating = 'All';
  selectedYear = 'All';
  selectedLanguage = 'All';
  loggedInUser: any = null;

  // Template References
  @ViewChild('searchPanel') searchPanelRef!: ElementRef;
  @ViewChild('searchIcon') searchIconRef!: ElementRef;

  private routerSubscription: Subscription | null = null;

  ngOnInit(): void {
    this.checkLoginStatus();
    this.subscribeToRouterEvents();
  }

  ngOnDestroy(): void {
    this.routerSubscription?.unsubscribe();
  }

  // Scroll handling
  @HostListener('window:scroll', [])
  onWindowScroll() {
    const scrolled = window.scrollY > 0;
    if (scrolled !== this.isScrolled) {
      this.isScrolled = scrolled;
      this.cdRef.markForCheck();
    }
  }

  // Click outside handling
  @HostListener('document:mousedown', ['$event'])
  onGlobalClick(event: MouseEvent): void {
    if (!this.showSearchPanel) {
      return;
    }
    const clickedInsideSearchIcon = this.searchIconRef?.nativeElement?.contains(event.target as Node);
    const clickedInsideSearchPanel = this.searchPanelRef?.nativeElement?.contains(event.target as Node);

    if (!clickedInsideSearchIcon && !clickedInsideSearchPanel) {
      this.showSearchPanel = false;
      this.cdRef.markForCheck();
    }
  }

  // Check login status
  private checkLoginStatus(): void {
    const storedUser = localStorage.getItem('loggedInUser');
    try {
        this.loggedInUser = storedUser ? JSON.parse(storedUser) : null;
    } catch (e) {
        console.error("Error parsing loggedInUser from localStorage", e);
        this.loggedInUser = null;
        localStorage.removeItem('loggedInUser'); // Clear invalid data
    }
    this.cdRef.markForCheck();
  }


  // Subscribe to router events
  private subscribeToRouterEvents(): void {
    this.routerSubscription = this.router.events.pipe(
      filter((event: RouterEvent): event is NavigationEnd => event instanceof NavigationEnd)
    ).subscribe(() => {
      this.checkLoginStatus();
    });
  }

  // Toggle search panel
  toggleSearchPanel(event: MouseEvent): void {
    event.preventDefault();
    this.showSearchPanel = !this.showSearchPanel;
    this.cdRef.markForCheck(); 
  }

  // Handle search submission
  handleSearchSubmit(): void {
    
    const currentFilters: FilterState = { 
      searchTerm: this.searchTerm,
      selectedGenre: this.selectedGenre,
      selectedRating: this.selectedRating,
      selectedYear: this.selectedYear,
      selectedLanguage: this.selectedLanguage,
    };
    this.filterService.updateFilters(currentFilters); 
    this.showSearchPanel = false; 

    
    const filtersArray: string[] = [];
    // Only add filters if they are not 'All'
    if (this.selectedGenre !== 'All') filtersArray.push(`genre=${encodeURIComponent(this.selectedGenre)}`);
    if (this.selectedRating !== 'All') filtersArray.push(`rating=${encodeURIComponent(this.selectedRating)}`);
    if (this.selectedYear !== 'All') filtersArray.push(`year=${encodeURIComponent(this.selectedYear)}`);
    if (this.selectedLanguage !== 'All') filtersArray.push(`language=${encodeURIComponent(this.selectedLanguage)}`);
    const filtersString = filtersArray.join('_'); 

    // Determine search term; use 'all' if empty, matching parsing logic
    const term = this.searchTerm.trim() !== '' ? this.searchTerm.trim() : 'all';

    // Construct the route array for router.navigate
    const routeParams: any[] = ['/search', term]; // Start with base and term

    // Only add the filters string if it's not empty
    if (filtersString) {
      routeParams.push(filtersString);
    }


    this.router.navigate(routeParams);

    
    this.searchTerm = '';
    this.selectedGenre = 'All';
    this.selectedRating = 'All';
    this.selectedYear = 'All';
    this.selectedLanguage = 'All';
  }

  // Verify JWT token
  verifyToken(event?: MouseEvent): boolean { 
    const token = localStorage.getItem('jwtToken');
    let isTokenValid = false;

    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        if (payload.exp * 1000 >= Date.now()) {
           isTokenValid = true;
        } else {
            console.log("Token expired.");
        }
      } catch (err) {
        console.error("Error parsing token:", err);
      }
    }

    if (!isTokenValid) {
      event?.preventDefault(); // Prevent navigation only if triggered by an event
      localStorage.removeItem('jwtToken');
      localStorage.removeItem('loggedInUser');
      // Check if already null to prevent unnecessary CD cycles
      if (this.loggedInUser !== null) {
          this.loggedInUser = null;
          this.cdRef.markForCheck();
      }
      // Only navigate if triggered by event, otherwise could cause loops
      if (event) {
          this.router.navigate(['/login']);
      }
      return false;
    }
    return true;
  }

  // Handle logout
  logout(): void {
    localStorage.removeItem('loggedInUser');
    localStorage.removeItem('jwtToken');
    this.loggedInUser = null;
    this.cdRef.markForCheck();
    this.router.navigate(['/login']);
  }
}