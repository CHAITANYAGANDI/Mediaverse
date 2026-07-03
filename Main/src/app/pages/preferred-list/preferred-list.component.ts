import { Component, OnInit, OnDestroy, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { ToastrService } from 'ngx-toastr';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faPlus, faTimes } from '@fortawesome/free-solid-svg-icons';
import { Subject, of } from 'rxjs';
import {
  debounceTime,
  distinctUntilChanged,
  switchMap,
  catchError,
  tap,
  takeUntil,
} from 'rxjs/operators';

interface MediaItem {
  id?: number;
  Title: string;
  Year?: string;
  imdbRating?: string;
  Rated?: string;
  Poster?: string;
  Type: 'movie' | 'series' | 'episode' | 'unknown';
  [key: string]: any;
}

interface PreferredListItem extends MediaItem {
  id: number;
  user_id: number;
  addedAt: string;
}

interface LoggedInUser {
  id: number;
  username: string;
}

@Component({
  selector: 'app-preferred-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    FontAwesomeModule,
    RouterModule,
    HttpClientModule,
  ],
  templateUrl: './preferred-list.component.html',
  styleUrls: ['./preferred-list.component.css'],
})
export class PreferredListComponent implements OnInit, OnDestroy {
  listData: PreferredListItem[] = [];
  allMedia: MediaItem[] = [];
  searchTerm = '';
  searchResults: MediaItem[] = [];
  showDropdown = false;
  loggedInUser: LoggedInUser | null = null;
  isLoadingList = true;
  isLoadingMedia = true;

  faPlus = faPlus;
  faTimes = faTimes;

  public searchSubject = new Subject<string>();
  private componentDestroyed$ = new Subject<void>();

  private apiUrl = 'http://localhost:3002';

  constructor(
    private http: HttpClient,
    private router: Router,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.loadUser();
    if (this.loggedInUser) this.fetchListData();
    else {
      this.toastr.error('Please log in to view your preferred list.', 'Not Logged In');
      this.router.navigate(['/login']);
      this.isLoadingList = false;
    }
    this.fetchMedia();
    this.setupSearchDebounce();
  }

  ngOnDestroy(): void {
    this.componentDestroyed$.next();
    this.componentDestroyed$.complete();
  }

  private loadUser(): void {
    const stored = localStorage.getItem('loggedInUser');
    this.loggedInUser = stored ? JSON.parse(stored) : null;
  }

  private isTokenExpired(token: string | null): boolean {
    if (!token) return true;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.exp * 1000 < Date.now();
    } catch {
      return true;
    }
  }

  public  verifyToken(): boolean {
    const token = localStorage.getItem('jwtToken');
    if (!token || this.isTokenExpired(token)) {
      localStorage.removeItem('jwtToken');
      localStorage.removeItem('loggedInUser');
      this.toastr.error('Session expired. Please log in again.', 'Session Expired', {
        positionClass: 'toast-bottom-center',
        timeOut: 3000,
      });
      this.router.navigate(['/login']);
      return false;
    }
    return true;
  }

  fetchListData(): void {
    if (!this.loggedInUser) return;
    this.isLoadingList = true;
    this.http
      .get<PreferredListItem[]>(
        `${this.apiUrl}/preferred_list?user_id=${this.loggedInUser.id}`
      )
      .pipe(
        tap((data) => {
          this.listData = data;
          this.isLoadingList = false;
        }),
        catchError((err) => {
          console.error(err);
          this.toastr.error('Could not load your preferred list.', 'Fetch Error', {
            positionClass: 'toast-bottom-center',
          });
          this.isLoadingList = false;
          return of([]);
        }),
        takeUntil(this.componentDestroyed$)
      )
      .subscribe();
  }

  fetchMedia(): void {
    this.isLoadingMedia = true;
    this.http
      .get<MediaItem[]>(`${this.apiUrl}/movies`)
      .pipe(
        switchMap((movies) =>
          this.http.get<MediaItem[]>(`${this.apiUrl}/tv_shows`).pipe(
            tap((shows) => {
              this.allMedia = [
                ...movies.map((m) => ({ ...m, Type: m.Type || 'movie' })),
                ...shows.map((s) => ({ ...s, Type: s.Type || 'series' })),
              ];
              this.isLoadingMedia = false;
              if (this.searchTerm) this.updateSearchResults(this.searchTerm);
            })
          )
        ),
        catchError((err) => {
          console.error(err);
          this.toastr.error('Could not load media.', 'Fetch Error', {
            positionClass: 'toast-bottom-center',
          });
          this.isLoadingMedia = false;
          return of(null);
        }),
        takeUntil(this.componentDestroyed$)
      )
      .subscribe();
  }

  setupSearchDebounce(): void {
    this.searchSubject
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        tap((term) => this.updateSearchResults(term)),
        takeUntil(this.componentDestroyed$)
      )
      .subscribe();
  }

  updateSearchResults(term: string): void {
    if (!term || this.isLoadingMedia) {
      this.searchResults = [];
      this.showDropdown = false;
      return;
    }
    const lc = term.toLowerCase();
    this.searchResults = this.allMedia.filter(
      (i) => i.Title?.toLowerCase().includes(lc)
    );
    this.showDropdown = this.searchResults.length > 0;
  }

  clearSearch(): void {
    this.searchTerm = '';
    this.searchResults = [];
    this.showDropdown = false;
  }

  @HostListener('document:click', ['$event'])
  onDocClick(e: MouseEvent): void {
    const tgt = e.target as HTMLElement;
    if (!tgt.closest('.add-title-input') && !tgt.closest('.search-dropdown')) {
      this.showDropdown = false;
    }
  }

  onSearchFocus(): void {
    if (this.searchResults.length && this.searchTerm) {
      this.showDropdown = true;
    }
  }

  handleAddItem(media: MediaItem): void {
    if (!this.verifyToken()) return;
    if (!this.loggedInUser) {
      this.toastr.warning('Login required.', 'Not Logged In', {
        positionClass: 'toast-bottom-center',
      });
      return;
    }
    if (this.listData.some((i) => i.Title === media.Title)) {
      this.toastr.info('Already in your list.', 'Duplicate', {
        positionClass: 'toast-bottom-center',
      });
      this.clearSearch();
      return;
    }
    const newItem: Omit<PreferredListItem, 'id'> = {
      user_id: this.loggedInUser.id,
      Title: media.Title,
      Year: media.Year,
      imdbRating: media.imdbRating,
      Rated: media.Rated,
      Poster: media.Poster,
      Type: media.Type || 'unknown',
      addedAt: new Date().toISOString(),
    };
    this.http
      .post<PreferredListItem>(`${this.apiUrl}/preferred_list`, newItem)
      .pipe(
        tap((added) => {
          this.listData = [...this.listData, added];
          this.toastr.success('Added to list!', 'Success', {
            positionClass: 'toast-bottom-center',
            timeOut: 3000,
          });
          this.clearSearch();
        }),
        catchError((err) => {
          console.error(err);
          this.toastr.error('Failed to add.', 'Error', {
            positionClass: 'toast-bottom-center',
            timeOut: 3000,
          });
          this.clearSearch();
          return of(null);
        }),
        takeUntil(this.componentDestroyed$)
      )
      .subscribe();
  }

  handleRemoveItem(id: number): void {
    if (!this.verifyToken()) return;
    this.http
      .delete(`${this.apiUrl}/preferred_list/${id}`)
      .pipe(
        tap(() => {
          this.listData = this.listData.filter((i) => i.id !== id);
          this.toastr.success('Removed from list!', 'Success', {
            positionClass: 'toast-bottom-center',
            timeOut: 3000,
          });
        }),
        catchError((err) => {
          console.error(err);
          this.toastr.error('Failed to remove.', 'Error', {
            positionClass: 'toast-bottom-center',
            timeOut: 3000,
          });
          return of(null);
        }),
        takeUntil(this.componentDestroyed$)
      )
      .subscribe();
  }

  /** returns ['/movies', slug] or ['/tvshows', slug] */
  getRoute(item: PreferredListItem): string[] {
    const slug = this.createSlug(item.Title);
    return item.Type.toLowerCase() === 'movie'
      ? ['/movies', slug]
      : ['/tvshows', slug];
  }

  private createSlug(t: string): string {
    return t.replace(/\s+/g, '-').toLowerCase();
  }

  trackById(_i: number, x: PreferredListItem | MediaItem): number | string {
    return x.id || x.Title;
  }
}
