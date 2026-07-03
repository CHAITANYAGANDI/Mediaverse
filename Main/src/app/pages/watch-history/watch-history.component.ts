
import { Component, OnInit, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { RouterModule, Router } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faTimes } from '@fortawesome/free-solid-svg-icons';
import { ToastrService } from 'ngx-toastr';
import { ChangeDetectorRef } from '@angular/core';

@Component({
  selector: 'app-watch-history',
  standalone: true,
  imports: [
    CommonModule,      
    RouterModule,      
    FontAwesomeModule  
  ],
  templateUrl: './watch-history.component.html',
  styleUrls: ['./watch-history.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WatchHistoryComponent implements OnInit {
  faTimes = faTimes;
  groupedHistory: { date: string; items: any[] }[] = [];
  loading = true;

  private http = inject(HttpClient);
  private toastr = inject(ToastrService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  ngOnInit() {
    this.loadHistory();
  }

  private async loadHistory() {
    const stored = localStorage.getItem('loggedInUser');
    let userId: number|string|null = null;
    try { userId = stored && JSON.parse(stored).id; } catch {}
    if (!userId) { this.loading = false; return; }

    try {
      const data = await this.http
        .get<any[]>(`http://localhost:3002/watch_history?user_id=${userId}`)
        .toPromise();
      console.log('Watch history data:', data);
      this.groupedHistory = this.groupByDate(data || []);
      console.log('Grouped history:', this.groupedHistory);
    } catch (error) {
      console.error('Error loading watch history:', error); // Enhanced error logging
      this.toastr.error('Failed to load watch history');
    } finally {
      this.loading = false;
      this.cdr.markForCheck(); // Force change detection
    }
  }

  private groupByDate(arr: any[]) {
    const byDate: Record<string, any[]> = {};
    arr.forEach(e => (byDate[e.date] = byDate[e.date] || []).push(e));
    return Object.entries(byDate).map(([date, items]) => ({ date, items }));
  }

  remove(id: number) {
    this.http.delete(`http://localhost:3002/watch_history/${id}`)
      .toPromise()
      .then(() => {
        this.toastr.success('Removed from history');
        this.loadHistory();
      })
      .catch(() => this.toastr.error('Could not remove item'));
  }

  firstSentence(plot: string) {
    const idx = plot.indexOf('.');
    return idx < 0 ? plot : plot.slice(0, idx + 1);
  }

  goTo(item: any) {
    const slug = (item.title||item.Title||'')
                   .toLowerCase().replace(/[^\w\s-]/g,'').trim().replace(/\s+/g,'-');
    const path = (item.type||item.Type||'').toLowerCase() === 'movie'
      ? ['/movies', slug]
      : ['/tvshows', slug];
    this.router.navigate(path);
  }
}
