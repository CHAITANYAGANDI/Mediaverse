import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface FilterState {
  searchTerm: string;
  selectedGenre: string;
  selectedRating: string;
  selectedYear: string;
  selectedLanguage: string;
}

@Injectable({
  providedIn: 'root'
})
export class FilterService {
  // Initialize filters with default values
  private initialFilters: FilterState = {
    searchTerm: '',
    selectedGenre: 'All',
    selectedRating: 'All',
    selectedYear: 'All',
    selectedLanguage: 'All'
  };

  // BehaviorSubject to hold the current filter state
  private filtersSubject: BehaviorSubject<FilterState> = new BehaviorSubject<FilterState>(this.initialFilters);

  // Observable to allow components to subscribe to filter changes
  filters$: Observable<FilterState> = this.filtersSubject.asObservable();

  // Get the current filters
  getFilters(): FilterState {
    return this.filtersSubject.value;
  }

  // Update filters by merging new values with the current state
  updateFilters(newFilters: Partial<FilterState>): void {
    const currentFilters = this.filtersSubject.value;
    const updatedFilters = { ...currentFilters, ...newFilters };
    this.filtersSubject.next(updatedFilters);
  }

  // Alternatively, replace the filters entirely
  setFilters(newFilters: FilterState): void {
    this.filtersSubject.next(newFilters);
  }
}
