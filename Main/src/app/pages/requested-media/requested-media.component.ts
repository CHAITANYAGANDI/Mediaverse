import { Component, OnInit, OnDestroy, inject, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { Subject, of } from 'rxjs';
import { takeUntil, catchError } from 'rxjs/operators'; 

// Interface for User object stored in localStorage
interface LoggedInUser {
  id: number | string;

}

@Component({
  selector: 'app-requested-media',
  standalone: true,
  imports: [ CommonModule, RouterModule, DatePipe ],
  templateUrl: './requested-media.component.html',
  styleUrls: ['./requested-media.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RequestedMediaComponent implements OnInit, OnDestroy {
  requestedMediaList: any[] = [];
  loading = true;
  error: string | null = null;
  isLoggedIn = false; 

  private http = inject(HttpClient);
  private router = inject(Router);
  private toastr = inject(ToastrService);
  private cdRef = inject(ChangeDetectorRef);

  private destroy$ = new Subject<void>();

  
  get loggedInUser(): LoggedInUser | null {
    const storedUser = localStorage.getItem('loggedInUser');
    if (!storedUser) return null;
    try {
      // Basic check if it's valid JSON before parsing
      JSON.parse(storedUser);
      return JSON.parse(storedUser) as LoggedInUser;
    } catch (e) {
      console.error("Error parsing loggedInUser from localStorage", e);
      localStorage.removeItem('loggedInUser');
      return null;
    }
  }


  ngOnInit() {
    this.checkLoginAndFetch();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private checkLoginAndFetch() {
    const currentUser = this.loggedInUser; // Get user info
    this.isLoggedIn = !!currentUser; // Update login status

    if (this.isLoggedIn && currentUser?.id) {
        this.fetchRequestedMedia(currentUser.id); // Pass user ID to fetch method
    } else {
        console.log("User not logged in, cannot fetch requested media.");
        this.error = "Please log in to view your requested media.";
        this.loading = false;
        this.requestedMediaList = []; // Ensure list is empty
        this.cdRef.markForCheck(); // Update view to show error/empty state
    }
  }


  // --- Modify fetchRequestedMedia to accept and use userId ---
  private fetchRequestedMedia(userId: number | string) {
    this.loading = true;
    this.error = null;
    // Add user_id filter to the API request URL
    const apiUrl = `http://localhost:3002/user_requested_media?user_id=${userId}`;
    console.log(`Workspaceing requested media from: ${apiUrl}`); // Log the URL

    this.http.get<any[]>(apiUrl) // Use the filtered URL
      .pipe(
          takeUntil(this.destroy$),
          catchError(err => { // Catch HTTP errors specifically
              console.error('HTTP Error fetching requested media', err);
              this.error = 'Failed to load requested media due to a server error.';
              this.toastr.error(this.error);
              this.loading = false;
              this.requestedMediaList = []; // Ensure list is empty on error
              this.cdRef.markForCheck();
              return of([]); // Return empty array observable to prevent breaking the stream
          })
      )
      .subscribe({
        next: data => {
          console.log("Fetched Requested Media for user:", userId, data);
          this.requestedMediaList = data;
          this.loading = false;

          this.cdRef.markForCheck();
        }

      });
  }


  // createSlug remains the same
  createSlug(title: string): string {
    return (title || '')
      .toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/[\s_-]+/g, '-').replace(/^-+|-+$/g, '');
  }

  // navigateToDetails remains the same
  navigateToDetails(media: any) {
    const slug = this.createSlug(media.Title || media.title);
    const type = (media.media_type || media.Type || '').toLowerCase();
    if (!slug) { console.warn("Cannot navigate, empty slug:", media); return; }
    if (type === 'movie') { this.router.navigate(['/movies', slug]); }
    else if (type === 'tvshow' || type === 'series' || type === 'tv') { this.router.navigate(['/tvshows', slug]); }
    else { console.warn(`Unknown media type "${type}" for navigation:`, media ) }
  }

  // handleWithdraw remains the same
  handleWithdraw(mediaId: number|string) {
    this.http.delete(`http://localhost:3002/user_requested_media/${mediaId}`)
       .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.requestedMediaList = this.requestedMediaList.filter(m => m.id !== mediaId);
          this.toastr.success('Media request withdrawn successfully!');
          this.cdRef.markForCheck();
        },
        error: err => {
          console.error('Error withdrawing media request', err);
          this.toastr.error('Failed to withdraw media request.');
        }
      });
  }

  // getStatusDisplay remains the same
  getStatusDisplay(status: string) {
    // ... (implementation is correct) ...
    switch ((status || '').toLowerCase()) {
        case 'pending': return { text: 'Waiting for Admin Approval', class: 'waiting-approval' };
        case 'approved': return { text: 'Approved', class: 'approved' };
        case 'declined': return { text: 'Declined', class: 'declined' };
        default: return { text: status, class: '' };
    }
  }

  // handleImageError remains the same
  handleImageError(event: Event) {
      (event.target as HTMLImageElement).src = 'assets/default-poster.jpg';
  }
}