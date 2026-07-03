import { Component, OnInit, OnDestroy, inject, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faPlus, faCheck } from '@fortawesome/free-solid-svg-icons';
import { ToastrService } from 'ngx-toastr';
import { Subject, Observable, of } from 'rxjs';
import { switchMap, map, catchError, tap, takeUntil } from 'rxjs/operators';
import { CommentsComponent } from '../../components/comments/comments.component';

interface LoggedInUser {
  id: number | string;
  name?: string;
}

@Component({
  selector: 'app-detail-page',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FontAwesomeModule,
    CommentsComponent,
  ],
  templateUrl: './detail-page.component.html',
  styleUrls: ['./detail-page.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [DatePipe]
})
export class DetailPageComponent implements OnInit, OnDestroy {
  // --- Injected Services ---
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private http = inject(HttpClient);
  private toastr = inject(ToastrService);
  private cdRef = inject(ChangeDetectorRef);
  private datePipe = inject(DatePipe);

  // --- Component State ---
  item: any | null = null;
  loading = true;
  error: string | null = null;
  commentsData: any[] = [];
  isInWatchlist = false;
  uploader: string = 'N/A';
  uploadedDate: string = 'N/A';
  averageRating = 0;

  // --- Icons ---
  faPlus = faPlus;
  faCheck = faCheck;

  // --- Helper State ---
  private historyAdded = false;
  private destroy$ = new Subject<void>();

  // --- Getters ---
  get isLoggedIn(): boolean {
    return !!localStorage.getItem('loggedInUser');
  }

  get loggedInUser(): LoggedInUser | null {
    const storedUser = localStorage.getItem('loggedInUser');
    if (!storedUser) return null;
    try {
      return JSON.parse(storedUser) as LoggedInUser;
    } catch (e) {
      console.error("Error parsing loggedInUser", e);
      localStorage.removeItem('loggedInUser');
      return null;
    }
  }

  // --- Lifecycle Hooks ---
  ngOnInit(): void {
    this.subscribeToRouteParams();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // -------------------------------------------
  // 1. Unified Slug Generation
  // -------------------------------------------
  private createSlug(title: string): string {
    return title.replace(/\s+/g, '-').toLowerCase();
  }
  

  // -------------------------------------------
  // 2. Subscribe to Route Params + Fetch Logic
  // -------------------------------------------
  private subscribeToRouteParams(): void {
    this.route.paramMap.pipe(
      tap(() => {
        this.loading = true;
        this.error = null;
        this.item = null;
        this.historyAdded = false;
        this.cdRef.markForCheck();
      }),
      switchMap(params => {
        const slug = params.get('slug');
        if (!slug) {
          this.error = 'Item slug not found in URL.';
          return of(null);
        }
        return this.fetchItemDetails(slug);
      }),
      tap(fetchedItem => {
        this.item = fetchedItem;
        if (this.item) {
          if (!this.historyAdded) {
            this.handleItemLoadedSideEffects(this.item);
            this.historyAdded = true;
          }
        } else {
          if (!this.error) {
            this.error = 'Item not found.';
          }
        }
        this.loading = false;
        this.cdRef.markForCheck();
      }),
      takeUntil(this.destroy$)
    ).subscribe({
      error: (err) => {
        console.error("Error in route param subscription:", err);
        this.error = "Failed to load item details due to a routing error.";
        this.loading = false;
        this.cdRef.markForCheck();
      }
    });
  }

  // -------------------------------------------
  // 3. Fetching + Matching by Slug
  // -------------------------------------------
  private fetchItemDetails(slug: string): Observable<any | null> {
    // Fetch movies and tv_shows and merge them into one array.
    return this.http.get<any[]>('http://localhost:3002/movies').pipe(
      switchMap(movies => {
        return this.http.get<any[]>('http://localhost:3002/tv_shows').pipe(
          map(tvShows => [...movies, ...tvShows])
        );
      }),
      tap(allItems => {
        console.log("All items returned:", allItems);
        console.log("Target slug from URL:", slug);
      }),
      map(allItems => {
        // Check for Title, title, Name, or name in the item.
        let foundItem = allItems.find(item => {
          const rawTitle = item.Title || item.title || item.Name || item.name || '';
          const generatedSlug = this.createSlug(rawTitle);
          console.log(`Comparing item title: "${rawTitle}" -> generated slug: "${generatedSlug}" with target: "${slug}"`);
          return generatedSlug === slug;
        });
        return foundItem || null;
      }),
      catchError(err => {
        console.error(`Error fetching details for slug (${slug}):`, err);
        this.error = 'Failed to load item details. Please try again later.';
        return of(null);
      })
    );
  }


  // -------------------------------------------
  // 4. Item Loaded: Watchlist, History, Uploader
  // -------------------------------------------
  private handleItemLoadedSideEffects(loadedItem: any): void {
    if (!loadedItem || !loadedItem.id) {
      console.error("Cannot run side effects: item missing or no ID:", loadedItem);
      return;
    }
    if (this.isLoggedIn) {
      this.addToWatchHistory(loadedItem);
      this.checkWatchlistStatus(loadedItem);
    }
    if (!loadedItem.addedBy || loadedItem.addedBy.toLowerCase() !== 'admin') {
      this.fetchUploaderInfo(loadedItem);
    } else {
      this.uploader = 'Admin';
      this.uploadedDate = this.formatDate(loadedItem.createdAt) || 'N/A';
    }
  }

  private checkWatchlistStatus(currentItem: any): void {
    const user = this.loggedInUser;
    if (!user || !currentItem || !currentItem.id) return;
    this.http.get<any[]>(`http://localhost:3002/watch_list?user_id=${user.id}&media_id=${currentItem.id}`)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.isInWatchlist = data?.length > 0;
          this.cdRef.markForCheck();
        },
        error: (err) => console.error("Error checking watchlist status:", err)
      });
  }

  private addToWatchHistory(detailItem: any): void {
    const user = this.loggedInUser;
    if (!user || !detailItem || !detailItem.id) return;
    const now = new Date();
    const dateString = this.datePipe.transform(now, 'MMM d');
    if (!dateString) {
      console.error("Could not format date string for watch history");
      return;
    }
    this.http.get<any[]>(`http://localhost:3002/watch_history?user_id=${user.id}&movie_id=${detailItem.id}&date=${dateString}`)
      .pipe(
        switchMap(existingEntries => {
          if (existingEntries?.length > 0) {
            return of(null); // Already exists
          } else {
            const newHistory = {
              user_id: user.id,
              movie_id: detailItem.id,
              actors: detailItem.Actors,
              director: detailItem.Director,
              plot: detailItem.Plot,
              poster: detailItem.Poster,
              title: detailItem.Title,
              type: detailItem.Type || detailItem.media_type,
              year: detailItem.Year,
              imdbRating: detailItem.imdbRating,
              date: dateString
            };
            return this.http.post('http://localhost:3002/watch_history', newHistory);
          }
        }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: (result) => {
          if (result) {
            console.log("Added to watch history:", result);
          }
        },
        error: (err) => console.error("Error adding/checking watch history:", err)
      });
  }

  private fetchUploaderInfo(detailItem: any): void {
    if (!detailItem || !detailItem.Title) return;
    this.http.get<any[]>(`http://localhost:3002/user_requested_media?title=${encodeURIComponent(detailItem.Title)}`)
      .pipe(
        switchMap(requests => {
          if (requests?.length > 0) {
            const mediaRequest = requests[0];
            if (!mediaRequest.user_id) {
              return of({ userName: 'Admin', requestDate: mediaRequest.createdAt });
            }
            return this.http.get<any>(`http://localhost:3002/users/${mediaRequest.user_id}`).pipe(
              map(userData => ({
                userName: userData.user_name || 'User',
                requestDate: mediaRequest.createdAt
              })),
              catchError(userErr => {
                console.error(`Error fetching user ${mediaRequest.user_id}:`, userErr);
                return of({ userName: 'Admin', requestDate: mediaRequest.createdAt });
              })
            );
          } else {
            return of({ userName: 'Admin', requestDate: null });
          }
        }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: (uploaderInfo) => {
          this.uploader = uploaderInfo.userName;
          this.uploadedDate = this.formatDate(uploaderInfo.requestDate) || 'N/A';
          this.cdRef.markForCheck();
        },
        error: (err) => {
          console.error("Error fetching uploader info:", err);
          this.uploader = 'Admin'; 
          this.uploadedDate = 'N/A';
          this.cdRef.markForCheck();
        }
      });
  }

  // -------------------------------------------
  // 5. Watchlist Toggle + Comments
  // -------------------------------------------
  public handleToggleWatchlist(): void {
    const user = this.loggedInUser;
    if (!user) {
      this.toastr.info('Please log in to manage your watchlist.');
      this.router.navigate(['/login']);
      return;
    }
    if (!this.item || !this.item.id) {
      console.error("Cannot toggle watchlist: item or item ID is missing.");
      return;
    }
    const url = `http://localhost:3002/watch_list?user_id=${user.id}&media_id=${this.item.id}`;
    this.http.get<any[]>(url).pipe(
      switchMap(existingItems => {
        if (existingItems?.length > 0) {
          const watchListEntryId = existingItems[0].id;
          return this.http.delete(`http://localhost:3002/watch_list/${watchListEntryId}`).pipe(
            tap(() => {
              this.isInWatchlist = false;
              this.toastr.success('Removed from watchlist!');
            })
          );
        } else {
          const newItem = {
            user_id: user.id, media_id: this.item.id,
            Poster: this.item.Poster,
            Title: this.item.Title, Year: this.item.Year,
            Type: this.item.Type || this.item.media_type,
            createdAt: new Date().toISOString()
          };
          return this.http.post('http://localhost:3002/watch_list', newItem).pipe(
            tap(() => {
              this.isInWatchlist = true;
              this.toastr.success('Added to watchlist!');
            })
          );
        }
      }),
      takeUntil(this.destroy$)
    ).subscribe({
      next: () => { this.cdRef.markForCheck(); },
      error: (err) => {
        console.error('Error toggling watchlist:', err);
        this.toastr.error('Error updating watchlist.');
      }
    });
  }

  public handleCommentsChange(updatedComments: any[]): void {
    this.commentsData = updatedComments;
    this.averageRating = this.calculateAverageRating(updatedComments);
    this.cdRef.markForCheck();
  }

  private calculateAverageRating(comments: any[]): number {
    if (!comments?.length) return 0;
    const sum = comments.reduce((acc, comment) => acc + (comment.rating || 0), 0);
    return sum / comments.length;
  }

  public formatDate(dateInput: string | Date | null | undefined): string | null {
    if (!dateInput) return null;
    try {
      return this.datePipe.transform(dateInput, 'longDate');
    } catch (e) {
      console.error("Error formatting date:", e);
      return dateInput.toString();
    }
  }

  public splitString(input: string | undefined | null): string[] {
    if (!input) return [];
    return input.split(',').map(s => s.trim()).filter(s => !!s);
  }

  public handleImageError(event: Event): void {
    console.warn('Image failed to load, setting default:', (event.target as HTMLImageElement).src);
    (event.target as HTMLImageElement).src = 'assets/default-poster.jpg';
  }

  public navigateToLogin(): void {
    this.router.navigate(['/login']);
  }
}
