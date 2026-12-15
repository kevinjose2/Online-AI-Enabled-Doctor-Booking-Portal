import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Auth } from './core/auth';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header>
      <div class="bar">
        <a class="brand" routerLink="/"><img src="favicon.svg" alt="" /> Doctor Booking</a>
        <nav>
          @if (auth.user(); as user) {
            @if (user.role === 'admin') {
              <a routerLink="/admin" routerLinkActive="on">Admin</a>
            } @else {
              <a routerLink="/appointments" routerLinkActive="on">Appointments</a>
            }
            @if (user.role === 'doctor') {
              <a routerLink="/availability" routerLinkActive="on">Opening hours</a>
            }
            <button class="link" (click)="logout()">Log out</button>
          } @else {
            <a routerLink="/login" routerLinkActive="on">Log in</a>
            <a routerLink="/register" routerLinkActive="on">Register</a>
          }
        </nav>
      </div>
    </header>
    <main><router-outlet /></main>
    <footer>
      Demo project with fictional doctors. Please do not enter real health information.
    </footer>
  `,
})
export class App {
  auth = inject(Auth);
  private router = inject(Router);

  logout() {
    this.auth.end();
    this.router.navigateByUrl('/');
  }
}
