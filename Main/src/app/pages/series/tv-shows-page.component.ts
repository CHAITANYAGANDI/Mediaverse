import { Component, OnInit, OnDestroy, inject, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-series-page',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule
  ],
  templateUrl: './tv-shows-page.component.html',
  styleUrls: ['../home/home-page.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SeriesPageComponent implements OnInit, OnDestroy {
  // --- Injected Services ---
  private http = inject(HttpClient);
  private router = inject(Router);
  private cdRef = inject(ChangeDetectorRef);

  // --- Component State ---
  tvShows: any[] = [];
  loading = true;
  error: string | null = null;
  currentPage = 1;
  readonly tvShowsPerPage = 20;

  // --- Subscriptions ---
  private tvShowsSubscription: Subscription | null = null;

  ngOnInit(): void {
    this.fetchTvShows();
  }

  ngOnDestroy(): void {
    this.tvShowsSubscription?.unsubscribe();
  }

  // --- Data Fetching ---
  fetchTvShows(): void {
    this.loading = true;
    this.error = null;
    this.tvShowsSubscription = this.http.get<any[]>('http://localhost:3002/tv_shows')
      .subscribe({
        next: (data) => {
          this.tvShows = data;
          this.loading = false;
          this.cdRef.markForCheck();
        },
        error: (err: HttpErrorResponse) => {
          console.error("Error fetching TV shows:", err);
          this.error = "Failed to load TV shows. Please try again later.";
          this.loading = false;
          this.cdRef.markForCheck();
        }
      });
  }

  // --- Pagination Logic ---
  get totalPages(): number {
    return Math.ceil(this.tvShows.length / this.tvShowsPerPage);
  }

  get currentTvShows(): any[] {
    const startIndex = (this.currentPage - 1) * this.tvShowsPerPage;
    return this.tvShows.slice(startIndex, startIndex + this.tvShowsPerPage);
  }

  // --- Pagination Handlers ---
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

  // --- Navigation ---
  handleCardClick(tvShow: any): void {
    // Always generate and use a slug from the TV show title.
    const title = tvShow.Title || tvShow.title || '';
    const slug = this.createSlug(title);
    if (!slug) {
      console.error("Cannot navigate: Missing title to generate slug for TV show:", tvShow);
      return;
    }
    console.log(`Navigating TV Show: Title=${title}, Slug=${slug}`);
    // Navigate using the slug
    this.router.navigate(['/tvshows', slug]);
  }

  // --- Helpers ---
  private createSlug(title: string): string {
    return title.replace(/\s+/g, '-').toLowerCase();
  }
  

  // --- Image Error Handler ---
  handleImageError(event: Event): void {
    const element = event.target as HTMLImageElement;
    if (element) {
      element.src = 'assets/default-poster.jpg';
    }
  }
}
