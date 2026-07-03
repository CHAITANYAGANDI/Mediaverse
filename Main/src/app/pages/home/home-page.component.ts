
import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http'; 
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { CommonModule } from '@angular/common'; 
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-home-page',
  templateUrl: './home-page.component.html',
  styleUrls: ['./home-page.component.css'],
  standalone: true,               
  imports: [ CommonModule,RouterModule]       
})
export class HomePageComponent implements OnInit {
  
  items: any[] = [];
  loading: boolean = true;
  isLoggedIn: boolean = false;
  currentUser: any = null;
  userRatings: any[] = [];
  recommended: any[] = [];
  loadingRecommendations: boolean = false;
  recommendationsError: string | null = null;
  showAllMedia: boolean = false;

  currentPage: number = 1;
  itemsPerPage: number = 20; 

  constructor(private http: HttpClient, private router: Router) {}

   ngOnInit(): void {
    this.checkLoginStatus();
    // Fetch data *after* checking login status to decide initial flow
    if (this.isLoggedIn) {
      // Fetch ratings first, then media, then compute
      this.fetchUserRatingsAndMedia();
    } else {
      // Just fetch media if not logged in
      this.fetchMediaData();
      this.showAllMedia = true; // Explicitly set for non-logged-in
      this.loading = false; // Assume loading finishes after fetchMediaData
    }
  }

  checkLoginStatus(): void {
    const storedUser = localStorage.getItem('loggedInUser');
    if (storedUser) {
      try {
        this.currentUser = JSON.parse(storedUser);
        this.isLoggedIn = true;
      } catch (error) {
        console.error('Error parsing user data:', error);
        localStorage.removeItem('loggedInUser');
        this.isLoggedIn = false; // Ensure state is correct after error
        this.currentUser = null;
      }
    } else {
        this.isLoggedIn = false; // Explicitly set if no stored user
        this.currentUser = null;
    }
  }

  // Combined fetch for logged-in users
  fetchUserRatingsAndMedia(): void {
    this.loading = true;
    this.loadingRecommendations = true;
    forkJoin({
      ratings: this.http.get<any[]>('http://localhost:3002/user_ratings'),
      media: forkJoin({ // Nested forkJoin to get both media types
          movies: this.http.get<any[]>('http://localhost:3002/movies'),
          tvShows: this.http.get<any[]>('http://localhost:3002/tv_shows')
      })
    }).subscribe({
      next: (result) => {
        this.userRatings = result.ratings;
        this.items = [...result.media.movies, ...result.media.tvShows];
        this.computeRecommendations(); // Compute recommendations now that all data is available
        this.loading = false;
        this.loadingRecommendations = false;
      },
      error: (error) => {
        console.error('Error fetching ratings or media data:', error);
        this.recommendationsError = 'Failed to load necessary data.';
        this.loading = false;
        this.loadingRecommendations = false;
        this.showAllMedia = true; // Fallback to showing all media on error
      }
    });
  }

  // Fetch only media data (for non-logged-in or as fallback)
  fetchMediaData(): void {
     if(this.items.length > 0 && !this.isLoggedIn) return; // Avoid refetch if already loaded for non-logged-in

     this.loading = true; // Ensure loading is true when this specific fetch starts
     forkJoin({
      movies: this.http.get<any[]>('http://localhost:3002/movies'),
      tvShows: this.http.get<any[]>('http://localhost:3002/tv_shows')
    }).subscribe({
      next: (result) => {
        this.items = [...result.movies, ...result.tvShows];
        this.showAllMedia = true; // Set here for clarity for non-logged in path
      },
      error: (error) => {
        console.error('Error fetching media data:', error);
        // Handle error appropriately, maybe show an error message
      },
      complete: () => {
        this.loading = false; // Set loading to false when this fetch completes
      }
    });
  }

  // Compute recommendations based on user ratings and media items
  computeRecommendations(): void {
    // Ensure all required data is present
    if (!this.isLoggedIn || !this.currentUser || !this.userRatings || this.userRatings.length === 0 || !this.items || this.items.length === 0) {
        this.recommended = [];
        this.showAllMedia = true; // Show all if no basis for recommendations
        return; // Exit early if data is missing
    }

    const currentUserId = this.currentUser.id?.toString(); // Use optional chaining and ensure string comparison
     if (!currentUserId) {
        console.warn('Current user ID is missing.');
        this.recommended = [];
        this.showAllMedia = true;
        return;
    }

    // Filter for ratings 4 or above *for the current user*
    const highRatings = this.userRatings.filter(record => {
      const recordUserId = record.user_id?.toString();
      const rating = Number(record.rating); // Ensure rating is a number
      return recordUserId === currentUserId && !isNaN(rating) && rating >= 4;
    });

    // Use a Map to store recommendations and avoid duplicates
    const recsMap = new Map<string, any>();
    highRatings.forEach(record => {
      // Consolidate potential ID fields
      const mediaId = record.movieId?.toString() || record.media_id?.toString() || record.movie_id?.toString();
      if (mediaId) {
         // Find the corresponding media item in the combined list
         // Ensure robust ID matching (e.g., converting both to string)
        const found = this.items.find(media => media.id?.toString() === mediaId);
        if (found && !recsMap.has(mediaId)) { // Add only if found and not already added
            recsMap.set(mediaId, found);
        }
      }
    });

    // Limit recommendations (e.g., to the top 10)
    const newRecs = Array.from(recsMap.values()).slice(0, 10);
    this.recommended = newRecs;

    // Decide whether to show the "All Media" section
    this.showAllMedia = this.recommended.length === 0; // Show "All" only if there are no recommendations

    // Update loading state for recommendations specifically
    this.loadingRecommendations = false; // Computation done
  }

  // Pagination: calculate total pages
  get totalPages(): number {
    // Ensure items is an array and itemsPerPage is positive
    if (!Array.isArray(this.items) || this.itemsPerPage <= 0) {
        return 0;
    }
    return Math.ceil(this.items.length / this.itemsPerPage);
  }

  // Pagination: items for the current page
  get currentItems(): any[] {
    if (!Array.isArray(this.items)) {
        return [];
    }
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    return this.items.slice(startIndex, startIndex + this.itemsPerPage);
  }

  handlePrevPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
    }
  }

  handleNextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
    }
  }

  handleFirstPage(): void {
    this.currentPage = 1;
  }

  handleLastPage(): void {
    this.currentPage = this.totalPages;
  }

  // Helper to create a slug from a title
  createSlug(title: string): string {
    return title.replace(/\s+/g, '-').toLowerCase();
  }

  // Navigate to the appropriate detail route based on media type
  handleCardClick(item: any): void {
    const title = item.Title || item.title || '';
    const slug  = this.createSlug(title);
    const type  = (item.Type || item.media_type || '').toLowerCase();

    console.log(`HomeNav → Type=${type}  Slug=${slug}`);

    if (type === 'movie') {
      this.router.navigate(['/movies', slug]);
    } else if (type === 'series' || type === 'tvshow' || type === 'tv') {
      this.router.navigate(['/tvshows', slug]);
    } else {
      console.warn('Unknown type, defaulting to home');
      this.router.navigate(['/']);
    }
  }

  // Navigation helper for login/register buttons
  navigateTo(path: string): void {
    this.router.navigate([path]);
  }
}