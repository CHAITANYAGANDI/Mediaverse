import { Component, Input, OnInit, OnChanges, SimpleChanges, Output, EventEmitter } from '@angular/core';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { Router } from '@angular/router';
import { jwtVerify} from 'jose';
import { FaIconLibrary, FontAwesomeModule } from '@fortawesome/angular-fontawesome'; 
import { faStar as faStarSolid } from '@fortawesome/free-solid-svg-icons';
import { faStar as faStarRegular } from '@fortawesome/free-regular-svg-icons';
import { CommonModule } from '@angular/common'; 
import { FormsModule } from '@angular/forms';


interface Reply {
  id: string;
  text: string;
  author: string;
  date: string;
}

interface Comment {
  id: number;
  movieId: number | string;
  user_id: number | null;
  text: string;
  author: string;
  date: string;
  rating: number;
  replies: Reply[];
}

interface User {
    id: number;
    user_name: string;
}

const SECRET_KEY_STRING = "your-secret-key";
const SECRET_KEY = new TextEncoder().encode(SECRET_KEY_STRING);

@Component({
  selector: 'app-comments',
  standalone: true,
  imports: [
    CommonModule, 
    FormsModule,      
    FontAwesomeModule, 

  ],
  templateUrl: './comments.component.html',
  styleUrls: ['./comments.component.css']
})
export class CommentsComponent implements OnInit, OnChanges {

  @Input() movieId: number | string | null = null;
  @Output() commentsChange = new EventEmitter<Comment[]>();

  comments: Comment[] = [];
  newComment: string = '';
  newCommentRating: number = 0;
  activeReply: { commentId: number | null; text: string } = { commentId: null, text: '' };
  isInputFocused: boolean = false;
  currentUser: User | null = null;

  private commentsUrl = 'http://localhost:3002/user_ratings';

  constructor(
    private http: HttpClient,
    private router: Router,
    private library: FaIconLibrary
  ) {
    library.addIcons(faStarSolid, faStarRegular);
  }

  ngOnInit(): void {
    this.loadCurrentUser();
    if (this.movieId) {
      this.fetchComments();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['movieId'] && !changes['movieId'].firstChange && changes['movieId'].currentValue) {
      this.fetchComments();
    }
  }

  loadCurrentUser(): void {
    const storedUserStr = localStorage.getItem('loggedInUser');
    if (storedUserStr) {
      try {
        this.currentUser = JSON.parse(storedUserStr);
      } catch (error) {
        console.error("Error parsing stored user:", error);
        localStorage.removeItem('loggedInUser');
      }
    }
  }

  fetchComments(): void {
    if (!this.movieId) return;

    this.http.get<Comment[]>(`${this.commentsUrl}?movieId=${this.movieId}`).subscribe({
      next: (data) => {
        this.comments = data;
        this.commentsChange.emit(this.comments);
        console.log('Comments fetched:', data);
      },
      error: (error) => {
        console.error('Error fetching comments:', error);
      }
    });
  }

  async handleAddComment(): Promise<void> {
    if (!this.newComment.trim()) return;

    const token = localStorage.getItem('jwtToken');
    if (!token) {
      alert("You are not authorized. Please log in.");
      this.router.navigate(['/login']);
      return;
    }

    try {
      await jwtVerify(token, SECRET_KEY);

      const commentObj: Omit<Comment, 'id'> = {
        movieId: this.movieId!,
        user_id: this.currentUser ? this.currentUser.id : null,
        text: this.newComment,
        author: this.currentUser ? this.currentUser.user_name : "Anonymous",
        date: new Date().toLocaleString(),
        rating: this.newCommentRating,
        replies: []
      };

      this.http.post<Comment>(this.commentsUrl, commentObj).subscribe({
        next: (newCommentData) => {
          console.log('Comment added:', newCommentData);
          this.fetchComments();
          this.resetNewCommentState();
        },
        error: (error) => {
          console.error('Error adding comment:', error);
          alert('Failed to add comment. Please try again.');
        }
      });

    } catch (error) {
        console.error("Token verification failed:", error);
        alert("Session expired or invalid. You are not authorized to submit a review. Redirecting to login.");
        localStorage.removeItem('jwtToken');
        localStorage.removeItem('loggedInUser');
        this.currentUser = null;
        this.router.navigate(['/login']);
    }
  }

  resetNewCommentState(): void {
      this.newComment = '';
      this.newCommentRating = 0;
      this.isInputFocused = false;
  }

  handleOpenReply(commentId: number): void {
    this.activeReply = { commentId, text: '' };
  }

  handleCancelReply(): void {
    this.activeReply = { commentId: null, text: '' };
  }

  handleSubmitReply(commentId: number): void {
    if (!this.activeReply.text.trim()) return;

    const commentToUpdate = this.comments.find((c) => c.id === commentId);
    if (!commentToUpdate) return;

    const newReply: Reply = {
      id: `reply-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      text: this.activeReply.text,
      author: this.currentUser ? this.currentUser.user_name : "Anonymous",
      date: new Date().toLocaleString()
    };

    const updatedReplies = [...(commentToUpdate.replies || []), newReply];

    this.http.patch<Comment>(`${this.commentsUrl}/${commentId}`, { replies: updatedReplies }).subscribe({
      next: (updatedComment) => {
        console.log('Reply added:', updatedComment);
        this.fetchComments();
        this.handleCancelReply();
      },
      error: (error) => {
        console.error('Error adding reply:', error);
        alert('Failed to add reply. Please try again.');
      }
    });
  }

  setNewCommentRating(rating: number): void {
    this.newCommentRating = rating;
  }

  getStarsArray(count: number): number[] {
    return Array(count).fill(0).map((x, i) => i);
  }
}