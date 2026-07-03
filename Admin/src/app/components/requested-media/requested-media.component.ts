
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse, HttpClientModule } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';
import { ToastrService } from 'ngx-toastr';

interface RequestedMedia {
  id: number | string;
  user_id?: number | string;
  media_type?: string;
  title?: string;
  year?: string;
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
  createdAt?: string;
  request_status?: string;
}

@Component({
  selector: 'app-requested-media',
  standalone: true,
  imports: [CommonModule, HttpClientModule, RouterModule],
  templateUrl: './requested-media.component.html',
  styleUrls: ['./requested-media.component.css']
})
export class RequestedMediaComponent implements OnInit {
  requestedMediaList: RequestedMedia[] = [];

  constructor(
    private http: HttpClient,
    private router: Router,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.fetchRequestedMedia();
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

  private fetchRequestedMedia(): void {
    this.http.get<RequestedMedia[]>('http://localhost:3002/user_requested_media')
      .subscribe({
        next: data => this.requestedMediaList = data,
        error: (err: HttpErrorResponse) => {
          console.error('Error fetching requested media:', err);
          this.toastr.error('Failed to load requested media.', '', {
            positionClass: 'toast-bottom-center',
            timeOut: 3000
          });
        }
      });
  }

  createSlug(title: string = ''): string {
    return title.replace(/\s+/g, '-').toLowerCase();
  }

  navigateToDetails(media: RequestedMedia): void {
    const slug = this.createSlug(media.title || '');
    const path = media.media_type === 'movie'
      ? `/movies/${slug}`
      : `/tvshows/${slug}`;
    this.router.navigate([path]);
  }

  handleStatusChange(mediaId: number | string, newStatus: string): void {
    if (!this.verifyToken()) return;

    // PATCH status
    this.http.patch(
      `http://localhost:3002/user_requested_media/${mediaId}`,
      { request_status: newStatus }
    ).subscribe({
      next: () => {
        // Update local list
        this.requestedMediaList = this.requestedMediaList.map(item =>
          item.id === mediaId ? { ...item, request_status: newStatus } : item
        );

        // If approved, POST to movies or tv_shows
        if (newStatus.toLowerCase() === 'approved') {
          const media = this.requestedMediaList.find(m => m.id === mediaId);
          if (media) {
            const approvedMedia = {
              ...media,
              createdAt: new Date().toISOString()
            };
            const endpoint = media.media_type === 'movie'
              ? 'http://localhost:3002/movies'
              : 'http://localhost:3002/tv_shows';
            this.http.post(endpoint, approvedMedia).subscribe();
          }
        }

        this.toastr.success(`Media request ${newStatus}!`, '', {
          positionClass: 'toast-bottom-center',
          timeOut: 3000
        });
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error updating media request:', err);
        this.toastr.error('Failed to update media request.', '', {
          positionClass: 'toast-bottom-center',
          timeOut: 3000
        });
      }
    });
  }
}
