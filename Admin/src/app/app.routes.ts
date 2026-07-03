import { Routes } from '@angular/router';
import { AdminLoginComponent } from './pages/login/login.component';
import { DashboardComponent }  from './pages/dashboard/dashboard.component';
import { ViewUsersComponent }  from './components/view-users/view-users.component';
import { AddAdminComponent }     from './components/add-admin/add-admin.component';
import { AddMovieTvShowComponent } from './components/add-movie-tvshow/add-movie-tvshow.component';
import { EditMoviesTvShowsComponent } from './components/edit-movie-tvshow/edit-movie-tvshow.component';
import { DeleteMoviesTvShowsComponent } from './components/delete-movie-tvshow/delete-movie-tvshow.component';
import { ReviewModerationComponent } from './components/review-moderation/review-moderation.component';
import { RequestedMediaComponent } from './components/requested-media/requested-media.component';
import { EditUsersComponent } from './components/edit-users/edit-users.component';
import { DeleteUsersComponent } from './components/delete-users/delete-users.component';
import { ChangeUserRoleComponent } from './components/change-user-role/change-user-role.component';
import { AuthGuard }           from './guards/auth.guard';


export const routes: Routes = [

  { path: 'login', component: AdminLoginComponent },


  {
    path: 'dashboard',
    component: DashboardComponent,
    canActivate: [AuthGuard]
  },

  {
    path: 'user-management/view',
    component: ViewUsersComponent,
    canActivate: [AuthGuard]
  },

  {
    path: 'user-management/add-admin',
    component: AddAdminComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'content-management/add',
    component: AddMovieTvShowComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'content-management/edit',
    component: EditMoviesTvShowsComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'content-management/delete',
    component: DeleteMoviesTvShowsComponent,
    canActivate: [AuthGuard]
  },

  {
    path: 'content-management/review',
    component: ReviewModerationComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'content-management/user-requested',
    component: RequestedMediaComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'user-management/edit',
    component: EditUsersComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'user-management/delete',
    component: DeleteUsersComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'user-management/roles',
    component: ChangeUserRoleComponent, 
    canActivate: [AuthGuard]
  },

  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },


  { path: '**', redirectTo: 'dashboard' }
];
