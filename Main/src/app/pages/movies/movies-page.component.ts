// src/app/pages/movies/movies-page.component.ts
import { Component, OnInit, OnDestroy, inject, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common'; 
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-movies-page',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule
  ],
  templateUrl: './movies-page.component.html',
  
  styleUrls: ['../home/home-page.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MoviesPageComponent implements OnInit, OnDestroy {
  movies: any[] = [];
  loading = true;
  error: string | null = null;
  currentPage = 1;
  readonly moviesPerPage = 20;

  private moviesSubscription: Subscription | null = null;

  private http = inject(HttpClient);
  private router = inject(Router);
  private cdRef = inject(ChangeDetectorRef);

  ngOnInit(): void {
    this.fetchMovies();
  }

  ngOnDestroy(): void {
    this.moviesSubscription?.unsubscribe();
  }

  // Fetch movies data from JSON server
  fetchMovies(): void {
    this.loading = true;
    this.error = null;
    this.moviesSubscription = this.http.get<any[]>('http://localhost:3002/movies')
      .subscribe({
        next: (data) => {
          this.movies = data;
          this.loading = false;
          this.cdRef.markForCheck();
        },
        error: (err: HttpErrorResponse) => {
          console.error("Error fetching movies:", err);
          this.error = "Failed to load movies. Please try again later.";
          this.loading = false;
          this.cdRef.markForCheck();
        }
      });
  }

  // Calculate total pages based on moviesPerPage
  get totalPages(): number {
    return Math.ceil(this.movies.length / this.moviesPerPage);
  }

  // Determine current movies for the current page
  get currentMovies(): any[] {
    const startIndex = (this.currentPage - 1) * this.moviesPerPage;
    return this.movies.slice(startIndex, startIndex + this.moviesPerPage);
  }

  // Pagination handlers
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

  // Fallback image in case the movie poster fails to load
  handleImageError(event: Event): void {
    const element = event.target as HTMLImageElement;
    if (element) {
      element.src = 'assets/default-poster.jpg';
    }
  }

  // Create a slug from the movie title (as in your React code)
  private createSlug(title: string): string {
    return title.replace(/\s+/g, '-').toLowerCase();
  }

  // When a movie card is clicked, navigate using the slug from the title.
  handleCardClick(movie: any): void {
    // Generate a slug from the movie title.
    const slug = this.createSlug(movie.Title || movie.title || '');
    // Determine the type of media (movie or tvshow/series)
    const movieType = (movie.Type || movie.media_type || '').toLowerCase();

    // Navigate based on the type using the slug.
    if (movieType === 'movie') {
      this.router.navigate(['/movies', slug]);
    } else if (movieType === 'series' || movieType === 'tvshow' || movieType === 'tv') {
      this.router.navigate(['/tvshows', slug]);
    } else {
      console.warn(`Unknown media type: ${movieType}`);
      // Fallback navigation, e.g., go to movies list.
      this.router.navigate(['/movies']);
    }
  }
}
