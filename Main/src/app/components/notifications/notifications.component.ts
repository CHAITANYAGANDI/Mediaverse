import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { HttpClient, HttpClientModule } from '@angular/common/http';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [CommonModule, RouterModule, HttpClientModule],
  templateUrl: './notifications.component.html',
  styleUrls: ['./notifications.component.css'],
})
export class NotificationsComponent implements OnInit {
  notifications: any[] = [];
  private apiUrl = 'http://localhost:3002';
  private http = inject(HttpClient);
  private router = inject(Router);

  ngOnInit() {
    const stored = localStorage.getItem('loggedInUser');
    if (!stored) {
      this.router.navigate(['/login']);
      return;
    }
    let user: any;
    try {
      user = JSON.parse(stored);
    } catch {
      this.router.navigate(['/login']);
      return;
    }
    if (!user.id) {
      this.router.navigate(['/login']);
      return;
    }

    this.http
      .get<any[]>(`${this.apiUrl}/user_requested_media?user_id=${user.id}`)
      .subscribe({
        next: (data) => {
          this.notifications = data.filter((item) => {
            const s = item.request_status?.toLowerCase();
            return s === 'approved' || s === 'declined';
          });
        },
        error: (err) => {
          console.error('Error fetching notifications:', err);
        },
      });
  }

  createSlug(title: string): string {
    return title?.replace(/\s+/g, '-').toLowerCase() || '';
  }

  timeAgo(dateString: string): string {
    const now = new Date();
    const created = new Date(dateString);
    const diffMs = now.getTime() - created.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays === 0) {
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      if (diffHours === 0) {
        const diffMinutes = Math.floor(diffMs / (1000 * 60));
        return diffMinutes <= 1 ? 'Just now' : `${diffMinutes} min ago`;
      }
      return diffHours === 1 ? '1 hour ago' : `${diffHours} hours ago`;
    }
    return diffDays === 1 ? '1 day ago' : `${diffDays} days ago`;
  }

  handleClick(item: any) {
    const slug = this.createSlug(item.title || item.Title || '');
    if (item.media_type?.toLowerCase() === 'movie') {
      this.router.navigate(['/movies', slug]);
    } else {
      this.router.navigate(['/tvshows', slug]);
    }
  }
}
