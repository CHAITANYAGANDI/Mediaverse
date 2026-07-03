
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse, HttpClientModule } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { forkJoin } from 'rxjs';

interface MediaItem {
  id: number | string;
  media_type?: string;
  Title?: string;
  Year?: string;
  Rated?: string;
  Released?: string;
  Runtime?: string;
  Genre?: string;
  Director?: string;
  Writer?: string;
  Actors?: string;
  Plot?: string;
  Language?: string;
  Country?: string;
  Poster?: string;
  imdbRating?: string;
}

@Component({
  selector: 'app-delete-movies-tv-shows',
  standalone: true,
  imports: [CommonModule, HttpClientModule, FormsModule, RouterModule],
  templateUrl: './delete-movie-tvshow.component.html',
  styleUrls: ['./delete-movie-tvshow.component.css']
})
export class DeleteMoviesTvShowsComponent implements OnInit {
  mediaList: MediaItem[] = [];
  showConfirmModal = false;
  selectedItem: MediaItem | null = null;

  constructor(
    private http: HttpClient,
    private router: Router,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    if (!this.verifyToken()) return;
    this.fetchMedia();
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
      localStorage.clear();
      this.toastr.error('Session expired. Please log in again.', '', {
        positionClass: 'toast-bottom-center',
        timeOut: 3000
      });
      this.router.navigate(['/login']);
      return false;
    }
    return true;
  }

  private fetchMedia(): void {
    forkJoin({
      movies: this.http.get<MediaItem[]>('http://localhost:3002/movies'),
      shows: this.http.get<MediaItem[]>('http://localhost:3002/tv_shows')
    }).subscribe({
      next: ({ movies, shows }) => {
        this.mediaList = [...movies, ...shows];
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error fetching media:', err);
        this.toastr.error('Failed to fetch media data.', '', {
          positionClass: 'toast-bottom-center',
          timeOut: 3000
        });
      }
    });
  }

  handleDeleteClick(item: MediaItem): void {
    if (!this.verifyToken()) return;
    this.selectedItem = item;
    this.showConfirmModal = true;
  }

  handleCloseModal(): void {
    this.showConfirmModal = false;
    this.selectedItem = null;
  }

  handleConfirmDelete(): void {
    if (!this.verifyToken() || !this.selectedItem) return;

    const endpoint =
      (this.selectedItem.media_type || '').toLowerCase() === 'movie'
        ? 'http://localhost:3002/movies'
        : 'http://localhost:3002/tv_shows';

    this.http.delete(`${endpoint}/${this.selectedItem.id}`).subscribe({
      next: () => {
        this.mediaList = this.mediaList.filter(
          m => m.id !== this.selectedItem!.id
        );
        this.toastr.success('Item deleted successfully!', '', {
          positionClass: 'toast-bottom-center',
          timeOut: 3000
        });
        this.handleCloseModal();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error deleting item:', err);
        this.toastr.error('Failed to delete item. Please try again.', '', {
          positionClass: 'toast-bottom-center',
          timeOut: 3000
        });
      }
    });
  }

  createSlug(title: string = ''): string {
    return title.replace(/\s+/g, '-').toLowerCase();
  }

  navigateToDetail(item: MediaItem): void {
    if (!this.verifyToken()) return;
    const slug = this.createSlug(item.Title || '');
    const path =
      (item.media_type || '').toLowerCase() === 'movie'
        ? `/movies/${slug}`
        : `/tvshows/${slug}`;
    this.router.navigate([path]);
  }
}
