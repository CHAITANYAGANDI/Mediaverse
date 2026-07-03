import {
  Component,
  OnInit,
  OnDestroy,
  inject,
  ChangeDetectionStrategy,
  ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';
import { Subject, forkJoin, combineLatest, Observable, of } from 'rxjs';
import { takeUntil, switchMap, map, catchError, tap } from 'rxjs/operators';

import { FilterService, FilterState } from '../../services/filter.service';

@Component({
  selector: 'app-search-page',
  standalone: true,
  imports: [ CommonModule, RouterModule ],
  templateUrl: './search-page.component.html',
  styleUrls: [
    './search-page.component.css',
    '../../pages/home/home-page.component.css'
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SearchPageComponent implements OnInit, OnDestroy {
  private http      = inject(HttpClient);
  private router    = inject(Router);
  private filters$  = inject(FilterService).filters$;
  private cdRef     = inject(ChangeDetectorRef);

  items: any[]      = [];
  loading = true;
  error: string | null = null;

  // pagination
  currentPage    = 1;
  readonly itemsPerPage = 20;

  private destroy$ = new Subject<void>();

  ngOnInit() {
    // fetch data once...
    const data$ = forkJoin({
      movies: this.http.get<any[]>('http://localhost:3002/movies'),
      tvShows: this.http.get<any[]>('http://localhost:3002/tv_shows')
    }).pipe(
      map(({ movies, tvShows }) => [...movies, ...tvShows]),
      catchError((err: HttpErrorResponse) => {
        console.error('Fetch error', err);
        this.error = 'Failed to load items.';
        return of([]);
      })
    );

    // whenever filter or data changes, re-filter
    combineLatest([ data$, this.filters$ ])
      .pipe(
        tap(() => {
          this.loading = true;
          this.error = null;
          this.currentPage = 1;
          this.cdRef.markForCheck();
        }),
        map(([ allItems, filters ]) => this.applyFilters(allItems, filters)),
        tap(filtered => {
          this.items = filtered;
          this.loading = false;
          this.cdRef.markForCheck();
        }),
        takeUntil(this.destroy$)
      )
      .subscribe();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private applyFilters(data: any[], f: FilterState): any[] {
    return data.filter(item => {
      let ok = true;
      const title    = (item.Title || item.title || '').toLowerCase();
      const genre    = (item.Genre || '').toLowerCase();
      const rated    = (item.Rated || '').toLowerCase();
      const year     = (item.Year || item.year || '').toString();
      const language = (item.Language || '').toLowerCase();

      // search term
      if (f.searchTerm && f.searchTerm.trim()) {
        ok = ok && title.includes(f.searchTerm.trim().toLowerCase());
      }

      // genre
      if (f.selectedGenre !== 'All') {
        ok = ok && genre.includes(f.selectedGenre.toLowerCase());
      }

      // rating
      if (f.selectedRating !== 'All') {
        ok = ok && rated === f.selectedRating.toLowerCase();
      }

      // year
      if (f.selectedYear !== 'All') {
        ok = ok && year === f.selectedYear;
      }

      // language
      if (f.selectedLanguage !== 'All') {
        ok = ok && language.includes(f.selectedLanguage.toLowerCase());
      }

      return ok;
    });
  }

  // pagination getters
  get totalPages(): number {
    return Math.ceil(this.items.length / this.itemsPerPage);
  }

  get currentItems(): any[] {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    return this.items.slice(start, start + this.itemsPerPage);
  }

  // pagination handlers
  handlePrevPage() { if (this.currentPage > 1)             this.currentPage--; }
  handleNextPage() { if (this.currentPage < this.totalPages) this.currentPage++; }
  handleFirstPage() { this.currentPage = 1; }
  handleLastPage()  { this.currentPage = this.totalPages; }

  // navigation
  handleCardClick(item: any): void {
    const slug = this.createSlug(item.Title || item.title || '');
    const type = (item.Type || item.media_type || '').toLowerCase();
    if (type === 'movie')      this.router.navigate(['/movies', slug]);
    else if (type === 'series' || type === 'tvshow')
                                this.router.navigate(['/tvshows', slug]);
    else                        console.warn('Unknown type', item);
  }

  private createSlug(title: string): string {
    return title
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  handleImageError(ev: Event) {
    (ev.target as HTMLImageElement).src = 'assets/default-poster.jpg';
  }
}
