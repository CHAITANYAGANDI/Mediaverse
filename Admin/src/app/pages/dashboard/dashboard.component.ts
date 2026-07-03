import {
  Component,
  OnInit,
  AfterViewInit,
  OnDestroy,
  ViewChild,
  ElementRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import * as am5 from "@amcharts/amcharts5";
import * as am5xy from "@amcharts/amcharts5/xy";
import * as am5percent from "@amcharts/amcharts5/percent";
import am5themes_Animated from "@amcharts/amcharts5/themes/Animated";
import am5themes_Dark from "@amcharts/amcharts5/themes/Dark";

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit, AfterViewInit, OnDestroy {
  movies: any[] = [];
  tvShows: any[] = [];
  userRatings: any[] = [];
  watchHistory: any[] = [];
  private roots: am5.Root[] = [];
  private dataLoaded = false;

  @ViewChild('yearChart')    private yearChart!   : ElementRef<HTMLDivElement>;
  @ViewChild('scatterChart') private scatterChart!: ElementRef<HTMLDivElement>;
  @ViewChild('watchChart')   private watchChart!  : ElementRef<HTMLDivElement>;
  @ViewChild('ratingChart')  private ratingChart! : ElementRef<HTMLDivElement>;
  @ViewChild('genreChart')   private genreChart!  : ElementRef<HTMLDivElement>;

  constructor(private router: Router) {}

  ngOnInit(): void {
    const token = localStorage.getItem('jwtToken');
    if (!token || this.isTokenExpired(token)) {
      localStorage.clear();
      this.router.navigate(['/login']);
      return;
    }

    // Fetch all datasets
    Promise.all([
      fetch('http://localhost:3002/movies').then(r => r.json()),
      fetch('http://localhost:3002/tv_shows').then(r => r.json()),
      fetch('http://localhost:3002/user_ratings').then(r => r.json()),
      fetch('http://localhost:3002/watch_history').then(r => r.json()),
    ])
    .then(([moviesData, tvData, ratingsData, historyData]) => {
      this.movies = moviesData;
      this.tvShows = tvData;
      this.userRatings = ratingsData;
      this.watchHistory = historyData;
      this.dataLoaded = true;
      
      // If view is already initialized, build charts now
      if (this.yearChart) {
        this.buildAllCharts();
      }
    })
    .catch(err => console.error('Error fetching dashboard data:', err));
  }

  ngAfterViewInit(): void {
    // Only build charts if data is already loaded
    if (this.dataLoaded) {
      setTimeout(() => {
        this.buildAllCharts();
      }, 100);
    }
  }

  ngOnDestroy(): void {
    this.roots.forEach(root => {
      if (root) {
        root.dispose();
      }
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

  private get allMedia() {
    return [...this.movies, ...this.tvShows];
  }

  private buildAllCharts(): void {
    setTimeout(() => {
      try { this.buildYearChart();    } catch(e){ console.error('Year chart failed', e); }
      try { this.buildScatterChart(); } catch(e){ console.error('Scatter chart failed', e); }
      try { this.buildWatchChart();   } catch(e){ console.error('Watch chart failed', e); }
      try { this.buildRatingChart();  } catch(e){ console.error('Rating chart failed', e); }
      try { this.buildGenreChart();   } catch(e){ console.error('Genre chart failed', e); }
    }, 200);
  }

  private buildYearChart(): void {
    if (!this.yearChart?.nativeElement) {
      console.error('Year chart element not found');
      return;
    }
    
    const counts: Record<string, number> = {};
    this.allMedia.forEach(m => {
      if (m.Year) {
        const year = (m.Year as string).split('–')[0].trim();
        counts[year] = (counts[year] || 0) + 1;
      }
    });
    const data = Object.keys(counts).sort().map(year => ({ year, count: counts[year] }));

    const root = am5.Root.new(this.yearChart.nativeElement);
    this.roots.push(root);
    root.setThemes([am5themes_Animated.new(root), am5themes_Dark.new(root)]);
    const chart = root.container.children.push(am5xy.XYChart.new(root, {
      panX: true,
      panY: true,
      wheelX: "panX",
      wheelY: "zoomX"
    }));

    const xAxis = chart.xAxes.push(
      am5xy.CategoryAxis.new(root, {
        categoryField: 'year',
        renderer: am5xy.AxisRendererX.new(root, { minGridDistance: 30 })
      })
    );
    xAxis.data.setAll(data);

    const yAxis = chart.yAxes.push(
      am5xy.ValueAxis.new(root, { renderer: am5xy.AxisRendererY.new(root, {}) })
    );

    const series = chart.series.push(
      am5xy.ColumnSeries.new(root, {
        name: 'Releases', xAxis, yAxis,
        valueYField: 'count', categoryXField: 'year',
        sequencedInterpolation: true,
        fill: am5.color(0x00c4ff),
        tooltip: am5.Tooltip.new(root, { labelText: '{categoryX}: {valueY}' })
      })
    );
    series.columns.template.setAll({ 
      cornerRadiusTL: 5, 
      cornerRadiusTR: 5,
      strokeOpacity: 0
    });
    series.data.setAll(data);
  }

  private buildScatterChart(): void {
    if (!this.scatterChart?.nativeElement) {
      console.error('Scatter chart element not found');
      return;
    }
    
    const map: Record<number, number[]> = {};
    this.userRatings.forEach(r => {
      const id = (r.movieId || r.media_id) as number;
      (map[id] ||= []).push(+r.rating);
    });
  
    const pts = this.allMedia.map(m => {
      const id = m.id as number;
      const ur = map[id];
      const avg = ur?.reduce((a, b) => a + b, 0) / ur?.length;
      const imdb = +m.imdbRating;
      return (!isNaN(imdb) && avg != null)
        ? { x: imdb, y: avg, label: m.Title }
        : null;
    }).filter((p): p is { x: number; y: number; label: string } => p !== null);
  
    const root = am5.Root.new(this.scatterChart.nativeElement);
    this.roots.push(root);
    root.setThemes([am5themes_Animated.new(root), am5themes_Dark.new(root)]);
    const chart = root.container.children.push(am5xy.XYChart.new(root, {
      panX: true,
      panY: true,
      wheelX: "panX",
      wheelY: "zoomX"
    }));
  
    const xAxis = chart.xAxes.push(
      am5xy.ValueAxis.new(root, { 
        min: 0,
        max: 10,
        renderer: am5xy.AxisRendererX.new(root, { minGridDistance: 50 }) 
      })
    );
    const xTitle = am5.Label.new(root, {
      text: 'IMDb Rating', x: am5.percent(50), centerX: am5.percent(50), paddingTop: 10,
      fill: am5.color(0xffffff)
    });
    xAxis.children.push(xTitle);
  
    const yAxis = chart.yAxes.push(
      am5xy.ValueAxis.new(root, { 
        min: 0,
        max: 10,
        renderer: am5xy.AxisRendererY.new(root, {}) 
      })
    );
    const yTitle = am5.Label.new(root, {
      text: 'User Rating', rotation: -90,
      y: am5.percent(50), centerY: am5.percent(50), paddingRight: 10,
      fill: am5.color(0xffffff)
    });
    yAxis.children.push(yTitle);
  
    // Create series for scatter plot points
    const series = chart.series.push(
      am5xy.LineSeries.new(root, {
        xAxis,
        yAxis,
        valueXField: "x",
        valueYField: "y",
        tooltip: am5.Tooltip.new(root, { 
          labelText: '{label}: [bold]{x}[/] vs [bold]{y}[/]' 
        })
      })
    );
  
    // Configure bullets
    series.bullets.push(function() {
      return am5.Bullet.new(root, {
        sprite: am5.Circle.new(root, {
          radius: 5,
          fill: am5.color(0xff9f40),
          fillOpacity: 0.8
        })
      });
    });
  
    // Add the data to the series
    series.data.setAll(pts);
  }

  private buildWatchChart(): void {
    if (!this.watchChart?.nativeElement) {
      console.error('Watch chart element not found');
      return;
    }
    
    const counts: Record<string, number> = {};
    this.watchHistory.forEach(h => { if (h.date) counts[h.date] = (counts[h.date] || 0) + 1; });
    const data = Object.keys(counts).sort().map(date => ({ date, count: counts[date] }));

    const root = am5.Root.new(this.watchChart.nativeElement);
    this.roots.push(root);
    root.setThemes([am5themes_Animated.new(root), am5themes_Dark.new(root)]);
    const chart = root.container.children.push(am5xy.XYChart.new(root, {
      panX: true,
      panY: true,
      wheelX: "panX",
      wheelY: "zoomX"
    }));

    const xAxis = chart.xAxes.push(
      am5xy.CategoryAxis.new(root, { 
        categoryField: 'date', 
        renderer: am5xy.AxisRendererX.new(root, { minGridDistance: 30 }) 
      })
    );
    xAxis.data.setAll(data);

    const yAxis = chart.yAxes.push(
      am5xy.ValueAxis.new(root, { renderer: am5xy.AxisRendererY.new(root, {}) })
    );

    const series = chart.series.push(
      am5xy.ColumnSeries.new(root, { 
        name: 'Watch Count', 
        xAxis, 
        yAxis, 
        valueYField: 'count', 
        categoryXField: 'date', 
        sequencedInterpolation: true, 
        fill: am5.color(0x6af79e),
        tooltip: am5.Tooltip.new(root, { labelText: '{categoryX}: {valueY}' }) 
      })
    );
    series.columns.template.setAll({ cornerRadiusTL: 5, cornerRadiusTR: 5, fillOpacity: 0.8, strokeOpacity: 0 });
    series.data.setAll(data);
  }

  private buildRatingChart(): void {
    if (!this.ratingChart?.nativeElement) {
      console.error('Rating chart element not found');
      return;
    }
    
    const counts: Record<string, number> = {};
    this.userRatings.forEach(r => { 
      const key = String(r.rating); 
      counts[key] = (counts[key] || 0) + 1; 
    });
    const data = Object.keys(counts).map(key => ({ rating: key, count: counts[key] }));

    const root = am5.Root.new(this.ratingChart.nativeElement);
    this.roots.push(root);
    root.setThemes([am5themes_Animated.new(root), am5themes_Dark.new(root)]);
    const chart = root.container.children.push(
      am5percent.PieChart.new(root, { 
        layout: root.verticalLayout, 
        innerRadius: am5.percent(50) 
      })
    );

    const series = chart.series.push(
      am5percent.PieSeries.new(root, { 
        valueField: 'count', 
        categoryField: 'rating',
        alignLabels: false,
        tooltip: am5.Tooltip.new(root, { labelText: 'Rating {category}: {value}' }) 
      })
    );
    
    series.labels.template.setAll({
      textType: "circular",
      fill: am5.color(0xffffff)
    });
    
    series.data.setAll(data);
  }

  private buildGenreChart(): void {
    if (!this.genreChart?.nativeElement) {
      console.error('Genre chart element not found');
      return;
    }
    
    const counts: Record<string, number> = {};
    this.allMedia.forEach(m => {
      if (m.Genre) {
        (m.Genre as string).split(',').map((g: string) => g.trim())
          .forEach((g: string) => { if (g) counts[g] = (counts[g] || 0) + 1; });
      }
    });
    const data = Object.keys(counts)
      .map(genre => ({ genre, count: counts[genre] }))
      // Sort by count for better visualization
      .sort((a, b) => b.count - a.count);

    const root = am5.Root.new(this.genreChart.nativeElement);
    this.roots.push(root);
    root.setThemes([am5themes_Animated.new(root), am5themes_Dark.new(root)]);
    const chart = root.container.children.push(
      am5percent.PieChart.new(root, { 
        layout: root.verticalLayout, 
        innerRadius: am5.percent(40) 
      })
    );

    const series = chart.series.push(
      am5percent.PieSeries.new(root, { 
        valueField: 'count', 
        categoryField: 'genre',
        tooltip: am5.Tooltip.new(root, { labelText: '{category}: {value}' })
      })
    );
    
    // Add a legend
    const legend = chart.children.push(
      am5.Legend.new(root, {
        centerX: am5.percent(50),
        x: am5.percent(50),
        layout: root.horizontalLayout,
        height: am5.percent(20)
      })
    );
    legend.data.setAll(series.dataItems);
    
    series.labels.template.setAll({
      text: "{category}",
      textType: "radial",
      centerX: am5.percent(50),
      centerY: am5.percent(50),
      radius: 0
    });
    
    series.data.setAll(data);
  }
}