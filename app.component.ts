import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header>
      <h1>HR Core: People &amp; Structure</h1>
      <nav aria-label="Sections">
        <a routerLink="/dashboard" routerLinkActive="active">Dashboard</a>
        <a routerLink="/register" routerLinkActive="active">Register employee</a>
        <a routerLink="/employees" routerLinkActive="active">Employees</a>
        <a routerLink="/departments" routerLinkActive="active">Departments</a>
        <a routerLink="/positions" routerLinkActive="active">Job positions</a>
      </nav>
    </header>
    <main><router-outlet /></main>
  `,
})
export class AppComponent {}
