import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common'; 

@Component({
  selector: 'app-user-icon', 
  standalone: true,
  imports: [CommonModule], 
  templateUrl: './user-icon.component.html',
  styleUrls: ['./user-icon.component.css'] 
})
export class UserIconComponent {
 
  @Input() width: number = 64;
  @Input() height: number = 64;
}