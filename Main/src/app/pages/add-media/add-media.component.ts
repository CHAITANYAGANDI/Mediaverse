
import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';

// Simplified expiration checker
function isTokenExpired(token: string | null): boolean {
  if (!token) return true;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}

@Component({
  selector: 'app-add-media',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule
  ],
  templateUrl: './add-media.component.html',
  styleUrls: ['./add-media.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddMediaComponent {
  private http = inject(HttpClient);
  private router = inject(Router);
  private toastr = inject(ToastrService);


  formData: { [key: string]: string } = {
    type: 'movie',
    title: '',
    year: '',
    rated: '',
    releaseDate: '',
    runtime: '',
    genre: '',
    director: '',
    writer: '',
    actors: '',
    plot: '',
    language: '',
    country: '',
    poster: '',
    imdbRating: ''
  };

  async handleSubmit() {
    const token = localStorage.getItem('jwtToken');
    if (isTokenExpired(token)) {
      this.toastr.error('Session expired. Please log in again.', '', {
        positionClass: 'toast-bottom-center'
      });
      localStorage.removeItem('jwtToken');
      localStorage.removeItem('loggedInUser');
      this.router.navigate(['/login']);
      return;
    }

    const stored = localStorage.getItem('loggedInUser');
    if (!stored) {
      this.toastr.warning('Please log in to request media.', '', {
        positionClass: 'toast-bottom-center'
      });
      this.router.navigate(['/login']);
      return;
    }
    const userId = JSON.parse(stored).id;

    const fd = this.formData;  

    const newMedia = {
      user_id: userId,
      media_type: fd['type'],
      Title:          fd['title'],
      Year:           fd['year'],
      Rated:          fd['rated'],
      'Release Date': fd['releaseDate'],
      Runtime:        fd['runtime'],
      Genre:          fd['genre'],
      Director:       fd['director'],
      Writer:         fd['writer'],
      Actors:         fd['actors'],
      Plot:           fd['plot'],
      Language:       fd['language'],
      Country:        fd['country'],
      Poster:         fd['poster'],
      imdbRating:     fd['imdbRating'],
      request_status: 'pending',
      createdAt:      new Date().toISOString()
    };

    try {
      await this.http
        .post('http://localhost:3002/user_requested_media', newMedia)
        .toPromise();
      this.toastr.success('Your request has been submitted!', '', {
        positionClass: 'toast-bottom-center'
      });
      setTimeout(() => this.router.navigate(['/requested-media']), 1000);
    } catch (err) {
      console.error(err);
      this.toastr.error('Failed to submit your request. Please try again.', '', {
        positionClass: 'toast-bottom-center'
      });
    }
  }
}
