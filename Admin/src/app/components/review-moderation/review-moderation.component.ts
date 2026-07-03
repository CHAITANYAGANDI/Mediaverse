
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse, HttpClientModule } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import {Filter} from 'bad-words';
import { forkJoin } from 'rxjs';

interface UserRating {
  id: number | string;
  movieId: number | string;
  text?: string;
  date?: string;
}

interface MediaItem {
  id: number | string;
  Title?: string;
  Year?: string;
  Rated?: string;
  imdbRating?: string;
  Poster?: string;
  media_type?: string;
  Type?: string;
}

interface MergedReview extends UserRating {
  isProfane: boolean;
  Title: string;
  Year?: string;
  Rated?: string;
  imdbRating?: string;
  Poster?: string;
  Type?: string;
}

@Component({
  selector: 'app-review-moderation',
  standalone: true,
  imports: [CommonModule, HttpClientModule, RouterModule],
  templateUrl: './review-moderation.component.html',
  styleUrls: ['./review-moderation.component.css']
})
export class ReviewModerationComponent implements OnInit {
  reviews: UserRating[] = [];
  moviesMap: Record<string, MediaItem> = {};
  mergedReviews: MergedReview[] = [];
  profaneReviews: MergedReview[] = [];
  loading = true;

  private filter = new Filter();

  constructor(
    private http: HttpClient,
    private router: Router,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    if (!this.verifyToken()) return;
    this.fetchData();
  }

  private isTokenExpired(token: string): boolean {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.exp * 1000 < Date.now();
    } catch {
      return true;
    }
  }

  private verifyToken(): boolean {
    const token = localStorage.getItem('jwtToken');
    if (!token || this.isTokenExpired(token)) {
      this.toastr.error('Session expired. Please log in again.', '', {
        positionClass: 'toast-bottom-center',
        timeOut: 3000
      });
      localStorage.clear();
      this.router.navigate(['/login']);
      return false;
    }
    return true;
  }

  private fetchData(): void {
    this.http.get<UserRating[]>('http://localhost:3002/user_ratings')
      .subscribe({
        next: ratingsData => {
          this.reviews = ratingsData;
          forkJoin({
            movies: this.http.get<MediaItem[]>('http://localhost:3002/movies'),
            shows: this.http.get<MediaItem[]>('http://localhost:3002/tv_shows')
          }).subscribe({
            next: ({ movies, shows }) => {
              [...movies, ...shows].forEach(item => {
                this.moviesMap[item.id] = item;
              });
              this.buildMergedReviews();
              this.loading = false;
            },
            error: (err: HttpErrorResponse) => {
              console.error('Error fetching media:', err);
              this.toastr.error('Failed to fetch media data.', '', { positionClass: 'toast-bottom-center', timeOut: 3000 });
              this.loading = false;
            }
          });
        },
        error: (err: HttpErrorResponse) => {
          console.error('Error fetching reviews:', err);
          this.toastr.error('Failed to fetch reviews.', '', { positionClass: 'toast-bottom-center', timeOut: 3000 });
          this.loading = false;
        }
      });
  }

  private buildMergedReviews(): void {
    this.mergedReviews = this.reviews.map(rev => {
      const item = this.moviesMap[rev.movieId] || {} as MediaItem;
      const text = rev.text || '';
      const isProfane = this.filter.isProfane(text);
      return {
        ...rev,
        isProfane,
        Title: item.Title || 'Unknown',
        Year: item.Year,
        Rated: item.Rated,
        imdbRating: item.imdbRating,
        Poster: item.Poster,
        Type: item.media_type || item.Type
      };
    });
    this.profaneReviews = this.mergedReviews.filter(r => r.isProfane);
  }

  handleDeleteReview(id: number | string): void {
    if (!this.verifyToken()) return;
    this.http.delete(`http://localhost:3002/user_ratings/${id}`)
      .subscribe({
        next: () => {
          this.mergedReviews = this.mergedReviews.filter(r => r.id !== id);
          this.profaneReviews = this.profaneReviews.filter(r => r.id !== id);
          this.toastr.success('Review deleted.', '', { positionClass: 'toast-bottom-center', timeOut: 3000 });
        },
        error: (err: HttpErrorResponse) => {
          console.error('Error deleting review:', err);
          this.toastr.error('Failed to delete review.', '', { positionClass: 'toast-bottom-center', timeOut: 3000 });
        }
      });
  }

  createSlug(title: string = ''): string {
    return title.replace(/\s+/g, '-').toLowerCase();
  }

  navigateToDetail(item: MergedReview): void {
    if (!this.verifyToken()) return;
    const slug = this.createSlug(item.Title);
    const path = (item.Type || '').toLowerCase() === 'movie'
      ? `/movies/${slug}`
      : `/tvshows/${slug}`;
    this.router.navigate([path]);
  }
}
