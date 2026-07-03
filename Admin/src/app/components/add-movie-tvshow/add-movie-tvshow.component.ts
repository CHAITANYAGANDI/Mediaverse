import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse, HttpClientModule } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';
import { ToastrService } from 'ngx-toastr';

interface MediaForm {
  type: 'movie' | 'tvshow';
  title: string;
  year: string;
  rated: string;
  releaseDate: string;
  runtime: string;
  genre: string;
  director: string;
  writer: string;
  actors: string;
  plot: string;
  language: string;
  country: string;
  poster: string;
  imdbRating: string;
}

@Component({
  selector: 'app-add-movie-tv-show',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    HttpClientModule,
    RouterModule
  ],
  templateUrl: './add-movie-tvshow.component.html',
  styleUrls: ['./add-movie-tvshow.component.css']
})
export class AddMovieTvShowComponent {
  formData: MediaForm = {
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

  constructor(
    private http: HttpClient,
    private router: Router,
    private toastr: ToastrService
  ) {}

  private isTokenExpired(token: string): boolean {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.exp * 1000 < Date.now();
    } catch {
      return true;
    }
  }

  handleSubmit(): void {
    const token = localStorage.getItem('jwtToken');
    if (!token || this.isTokenExpired(token)) {
      this.toastr.error('Session expired. Please log in again.', '', {
        positionClass: 'toast-bottom-center',
        timeOut: 3000
      });
      localStorage.removeItem('jwtToken');
      localStorage.removeItem('loggedInUser');
      this.router.navigate(['/login']);
      return;
    }

    const newMedia = {
      id: Date.now().toString(),
      media_type: this.formData.type,
      Title: this.formData.title,
      Year: this.formData.year,
      Rated: this.formData.rated,
      Released: this.formData.releaseDate,
      Runtime: this.formData.runtime,
      Genre: this.formData.genre,
      Director: this.formData.director,
      Writer: this.formData.writer,
      Actors: this.formData.actors,
      Plot: this.formData.plot,
      Language: this.formData.language,
      Country: this.formData.country,
      Poster: this.formData.poster,
      imdbRating: this.formData.imdbRating,
      addedBy: 'admin',
      createdAt: new Date().toISOString()
    };

    const endpoint =
      this.formData.type === 'movie'
        ? 'http://localhost:3002/movies'
        : 'http://localhost:3002/tv_shows';

    this.http.post(endpoint, newMedia).subscribe({
      next: () => {
        this.toastr.success('Your request has been submitted successfully!', '', {
          positionClass: 'toast-bottom-center',
          timeOut: 3000
        });
        this.router.navigate(['/dashboard']);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Error adding media:', err);
        this.toastr.error('Failed to submit your request. Please try again.', '', {
          positionClass: 'toast-bottom-center',
          timeOut: 3000
        });
      }
    });
  }
}