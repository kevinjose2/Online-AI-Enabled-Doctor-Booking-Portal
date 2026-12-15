import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Api, errorText } from '../core/api';
import { Auth } from '../core/auth';

@Component({
  imports: [FormsModule, RouterLink],
  template: `
    <form class="panel narrow" (ngSubmit)="submit()">
      <h1>Log in</h1>
      <label for="email">E-mail</label>
      <input id="email" name="email" type="email" autocomplete="email" required [(ngModel)]="email" />
      <label for="password">Password</label>
      <input id="password" name="password" type="password" autocomplete="current-password" required
        [(ngModel)]="password" />
      @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
      <button [disabled]="!email || !password || busy()">Log in</button>
      <p>New here? <a routerLink="/register" [queryParams]="{ returnUrl: returnUrl() }">Create an account</a></p>
    </form>
  `,
})
export class Login {
  returnUrl = input<string>(); // from ?returnUrl=
  private api = inject(Api);
  private auth = inject(Auth);
  private router = inject(Router);
  email = '';
  password = '';
  busy = signal(false);
  error = signal('');

  submit() {
    this.busy.set(true);
    this.error.set('');
    this.api.login({ email: this.email, password: this.password }).subscribe({
      next: (session) => {
        this.auth.start(session);
        this.router.navigateByUrl(this.returnUrl() || this.auth.homePage());
      },
      error: (e) => {
        this.busy.set(false);
        this.error.set(errorText(e));
      },
    });
  }
}
