import {
    Component,
    OnInit,
    OnDestroy,
    inject,
    ChangeDetectionStrategy,
    ChangeDetectorRef,
  } from '@angular/core';
  import { CommonModule, DatePipe } from '@angular/common';
  import { RouterModule, Router } from '@angular/router';
  import { HttpClientModule, HttpClient } from '@angular/common/http';
  import { forkJoin, Subject, of } from 'rxjs';
  import { catchError, takeUntil, tap } from 'rxjs/operators';
  
  @Component({
    selector: 'app-profile',
    standalone: true,
    imports: [CommonModule, RouterModule, HttpClientModule],
    providers: [DatePipe],
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './profile.component.html',
    styleUrls: ['./profile.component.css'],
  })
  export class ProfileComponent implements OnInit, OnDestroy {
    // --- state ---
    userName = 'Unknown User';
    joinedDate = 'Mar 2025';
    bio = '';
    profileImage = '';
    addedMediaCount = 0;
    watchlistCount = 0;
    preferredListCount = 0;
    watchHistoryCount = 0;
  
    loadingProfile = true;
    profileError: string | null = null;
  
    // Full SVG fallback (no truncation!)
    private readonly avatarFallback =
      `data:image/svg+xml,%3Csvg%20width%3D'512'%20height%3D'512'%20viewBox%3D'0%200%20512%20512'%20` +
      `fill%3D'%23ccc'%20xmlns%3D'http://www.w3.org/2000/svg'%3E` +
      `%3Cpath%20d%3D'M256%20256c70.7%200%20128-57.3%20128-128S326.7%200%20256%200` +
      `%20128%2057.3%20128%20128s57.3%20128%20128%20128zm89.6%2032h-11.2c-22%2010.1-46.5` +
      `%2016-78.4%2016s-56.4-5.9-78.4-16h-11.2C74.98%20288%200%20362.98%200%20456v24c0` +
      `%2017.7%2014.3%2032%2032%2032h448c17.7%200%2032-14.3%2032-32v-24c0-93.02-74.98-168-166.4-168z'%3E` +
      `%3C/path%3E%3C/svg%3E`;
  
    private http = inject(HttpClient);
    private router = inject(Router);
    private datePipe = inject(DatePipe);
    private cd = inject(ChangeDetectorRef);
  
    private destroy$ = new Subject<void>();
    private apiUrl = 'http://localhost:3002';
  
    ngOnInit(): void {
      this.loadProfileData();
    }
  
    ngOnDestroy(): void {
      this.destroy$.next();
      this.destroy$.complete();
    }
  
    private loadProfileData(): void {
      this.loadingProfile = true;
      this.profileError = null;
  
      // 1) Token check
      const token = localStorage.getItem('jwtToken');
      if (!token || this.isTokenExpired(token)) {
        this.logoutAndRedirect();
        return;   // <-- no "return this.…" here
      }
  
      // 2) User ID check
      const stored = localStorage.getItem('loggedInUser');
      if (!stored) {
        this.router.navigate(['/login']);
        return;
      }
  
      let userId: number;
      try {
        const usr = JSON.parse(stored);
        userId = usr.id;
        if (!userId) throw new Error();
      } catch {
        this.logoutAndRedirect();
        return;
      }
  
      // 3) Parallel fetches
      forkJoin({
        user: this.http.get<any>(`${this.apiUrl}/users/${userId}`)
          .pipe(catchError(() => of(null))),
        watchlist: this.http.get<any[]>(`${this.apiUrl}/watch_list?user_id=${userId}`)
          .pipe(catchError(() => of([]))),
        addedMedia: this.http.get<any[]>(`${this.apiUrl}/user_requested_media?user_id=${userId}`)
          .pipe(catchError(() => of([]))),
        preferred: this.http.get<any[]>(`${this.apiUrl}/preferred_list?user_id=${userId}`)
          .pipe(catchError(() => of([]))),
        history: this.http.get<any[]>(`${this.apiUrl}/watch_history?user_id=${userId}`)
          .pipe(catchError(() => of([]))),
      })
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (res) => {
            // User details
            if (res.user) {
              this.userName = res.user.user_name || this.userName;
              this.bio = res.user.bio || '';
              this.profileImage = res.user.profile_image || '';
              if (res.user.joinedDate) {
                const dt = new Date(res.user.joinedDate);
                this.joinedDate = this.datePipe.transform(dt, 'MMM y') || this.joinedDate;
              }
            } else {
              this.profileError = 'Could not load profile details.';
            }
  
            // Counts
            this.watchlistCount = res.watchlist.length;
            this.addedMediaCount = res.addedMedia.length;
            this.preferredListCount = res.preferred.length;
            this.watchHistoryCount = res.history.length;
  
            this.loadingProfile = false;
            this.cd.markForCheck();
          },
          error: (err) => {
            console.error(err);
            this.profileError = 'Failed to load profile data.';
            this.loadingProfile = false;
            this.cd.markForCheck();
          },
        });
    }
  
    private isTokenExpired(token: string): boolean {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        return payload.exp * 1000 < Date.now();
      } catch {
        return true;
      }
    }
  
    private logoutAndRedirect(): void {
      localStorage.removeItem('jwtToken');
      localStorage.removeItem('loggedInUser');
      this.router.navigate(['/login']);
    }
  
    private navigateGuard(path: string): void {
      const token = localStorage.getItem('jwtToken');
      if (!token || this.isTokenExpired(token)) {
        this.logoutAndRedirect();
      } else {
        this.router.navigate([path]);
      }
    }
  
    // Template methods
    handleEditProfile()   { this.navigateGuard('/edit-profile'); }
    goToAddedMedia()      { this.navigateGuard('/requested-media'); }
    goToWatchList()       { this.navigateGuard('/watchlist'); }
    goToPreferredList()   { this.navigateGuard('/preferred'); }
    goToWatchHistory()    { this.navigateGuard('/watch-history'); }
  
    getAvatarStyle(): string {
      // Wrap in url("…") exactly like React inline
      const src = this.profileImage || this.avatarFallback;
      return `url("${src}")`;
    }
  }
  