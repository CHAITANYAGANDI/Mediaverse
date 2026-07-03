
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse, HttpClientModule } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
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
  selector: 'app-edit-movies-tv-shows',
  standalone: true,
  imports: [CommonModule, HttpClientModule, FormsModule, RouterModule],
  templateUrl: './edit-movie-tvshow.component.html',
  styleUrls: ['./edit-movie-tvshow.component.css']
})
export class EditMoviesTvShowsComponent implements OnInit {
  mediaList: MediaItem[] = [];
  showEditForm = false;
  editingItem: MediaItem | null = null;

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

  handleEditClick(item: MediaItem): void {
    if (!this.verifyToken()) return;
    this.editingItem = { ...item };
    this.showEditForm = true;
  }

  handleCloseModal(): void {
    if (!this.verifyToken()) return;
    this.showEditForm = false;
    this.editingItem = null;
  }

  handleUpdate(): void {
    if (!this.verifyToken() || !this.editingItem) return;
    const endpoint =
      (this.editingItem.media_type || '').toLowerCase() === 'movie'
        ? 'http://localhost:3002/movies'
        : 'http://localhost:3002/tv_shows';

    this.http.patch(
      `${endpoint}/${this.editingItem.id}`,
      this.editingItem
    ).subscribe({
      next: () => {
        this.toastr.success('Updated successfully!', '', {
          positionClass: 'toast-bottom-center',
          timeOut: 3000
        });
        this.mediaList = this.mediaList.map(m =>
          m.id === this.editingItem!.id ? this.editingItem! : m
        );
        this.showEditForm = false;
        this.editingItem = null;
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error updating media:', err);
        this.toastr.error('Failed to update. Please try again.', '', {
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
