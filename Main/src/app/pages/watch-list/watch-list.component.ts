import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';
import { ChangeDetectorRef } from '@angular/core';

@Component({
  selector: 'app-watchlist-page',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './watch-list.component.html',
  styleUrls: ['./watch-list.component.css']
})
export class WatchlistPageComponent implements OnInit {
  // injected services
  private http = inject(HttpClient);
  private router = inject(Router);
  private cd = inject(ChangeDetectorRef);

  // component state
  watchlist: any[] = [];
  loading = true;

  // pagination
  currentPage = 1;
  readonly itemsPerPage = 20;

  get totalPages(): number {
    return Math.ceil(this.watchlist.length / this.itemsPerPage);
  }
  get currentItems(): any[] {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    return this.watchlist.slice(start, start + this.itemsPerPage);
  }

  ngOnInit() {
    this.loadWatchlist();
  }

  private loadWatchlist() {
    const stored = localStorage.getItem('loggedInUser');
    if (!stored) {
      this.router.navigate(['/login']);
      return;
    }
    const { id: userId } = JSON.parse(stored);

    this.http
      .get<any[]>(`http://localhost:3002/watch_list?user_id=${userId}`)
      .subscribe({
        next: data => {
          this.watchlist = data;
          this.loading = false;
          this.cd.markForCheck();
        },
        error: err => {
          console.error('Error fetching watchlist', err);
          this.loading = false;
          this.cd.markForCheck();
        }
      });
  }

  // slug helper
  private createSlug(title: string): string {
    return title.replace(/\s+/g, '-').toLowerCase();
  }

  // check token expiry
  private isExpired(token: string | null): boolean {
    if (!token) return true;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.exp * 1000 < Date.now();
    } catch {
      return true;
    }
  }

  handleCardClick(item: any) {
    const token = localStorage.getItem('jwtToken');
    if (this.isExpired(token)) {
      localStorage.removeItem('jwtToken');
      localStorage.removeItem('loggedInUser');
      this.router.navigate(['/login']);
      return;
    }
    const slug = this.createSlug(item.Title || item.title || '');
    if ((item.Type || item.type)?.toLowerCase() === 'movie') {
      this.router.navigate(['/movies', slug]);
    } else {
      this.router.navigate(['/tvshows', slug]);
    }
  }

  // pagination controls
  firstPage() { this.currentPage = 1; }
  prevPage()  { if (this.currentPage>1) this.currentPage--; }
  nextPage()  { if (this.currentPage < this.totalPages) this.currentPage++; }
  lastPage()  { this.currentPage = this.totalPages; }
}
