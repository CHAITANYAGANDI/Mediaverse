
import { Routes } from '@angular/router';
import { HomePageComponent } from './pages/home/home-page.component';
import { MoviesPageComponent } from './pages/movies/movies-page.component';
import { SeriesPageComponent  } from './pages/series/tv-shows-page.component';
import { SearchPageComponent } from './components/search/search-page.component';
import { LoginComponent } from './components/login/login.component';
import { DetailPageComponent } from './pages/detail/detail-page.component';
import { WatchHistoryComponent } from './pages/watch-history/watch-history.component';
import { WatchlistPageComponent } from './pages/watch-list/watch-list.component';
import { RegistrationComponent } from './pages/registration/registration.component';
import { AddMediaComponent } from './pages/add-media/add-media.component';
import { RequestedMediaComponent } from './pages/requested-media/requested-media.component';
import { ProfileComponent } from './pages/profile/profile.component';
import { PreferredListComponent } from './pages/preferred-list/preferred-list.component'; 
import { AccountSettingsComponent } from './pages/account-settings/account-settings.component';
import { EditProfileComponent } from './components/edit-profile/edit-profile.component';
import { ChangeNameComponent } from './components/login-security/change-name/change-name.component'; 
import { LoginSecurityComponent } from './components/login-security/login-security.component'; 
import { ChangeEmailComponent } from './components/login-security/change-email/change-email.component';
import { ChangePasswordComponent } from './components/login-security/change-password/change-password.component';
import { PersonalInfoComponent } from './components/personal-info/personal-info.component'; 
import { NotificationsComponent } from './components/notifications/notifications.component';


export const routes: Routes = [
  { path: '', component: HomePageComponent },
  { path: 'movies', component: MoviesPageComponent },
  { path: 'tvshows', component: SeriesPageComponent  },
  { path: 'search', component: SearchPageComponent }, 
  { path: 'search/:searchTerm', component: SearchPageComponent },
  { path: 'search/:searchTerm/:filters', component: SearchPageComponent }, 
  { path: 'movies/:slug', component: DetailPageComponent }, 
  { path: 'tvshows/:slug', component: DetailPageComponent },

  { path: 'watch-history', component: WatchHistoryComponent },
  { path: 'watchlist', component: WatchlistPageComponent },
  { path: 'add-media', component: AddMediaComponent },
  {path: 'requested-media', component: RequestedMediaComponent },
  {path: 'profile', component: ProfileComponent },
  { path: 'preferred', component: PreferredListComponent },
  { path: 'account-settings',component: AccountSettingsComponent},
  { path: 'edit-profile',component: EditProfileComponent},
  { path: 'login-security',component: LoginSecurityComponent},
  { path: 'change-name',component: ChangeNameComponent},
  { path: 'change-email',component: ChangeEmailComponent},
  { path: 'change-password',component: ChangePasswordComponent},
  { path: 'personal-info',component: PersonalInfoComponent},  
  { path: 'notifications', component: NotificationsComponent },


  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegistrationComponent },
  { path: '**', redirectTo: '', pathMatch: 'full' }
];