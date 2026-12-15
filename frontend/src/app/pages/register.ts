import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Api, errorText } from '../core/api';
import { Auth } from '../core/auth';

@Component({
  imports: [FormsModule, RouterLink],
  template: `
    <form class="panel narrow" #form="ngForm" (ngSubmit)="submit()">
      <h1>Create a patient account</h1>
      <label for="name">Name</label>
      <input id="name" name="name" autocomplete="name" required minlength="2" maxlength="80"
        [(ngModel)]="data.name" />
      <label for="email">E-mail</label>
      <input id="email" name="email" type="email" email autocomplete="email" required
        [(ngModel)]="data.email" />
      <label for="password">Password</label>
      <input id="password" name="password" type="password" autocomplete="new-password" required
        minlength="10" aria-describedby="rule" [(ngModel)]="data.password" />
      <p class="hint" id="rule">At least 10 characters</p>
      @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
      <button [disabled]="form.invalid || busy()">Create account</button>
      <p>Already registered? <a routerLink="/login" [queryParams]="{ returnUrl: returnUrl() }">Log in</a></p>
    </form>
  `,
})
export class Register {
  returnUrl = input<string>();
  private api = inject(Api);
  private auth = inject(Auth);
  private router = inject(Router);
  data = { name: '', email: '', password: '' };
  busy = signal(false);
  error = signal('');

  submit() {
    this.busy.set(true);
    this.error.set('');
    this.api.register(this.data).subscribe({
      next: (session) => {
        this.auth.start(session);
        this.router.navigateByUrl(this.returnUrl() || '/');
      },
      error: (e) => {
        this.busy.set(false);
        this.error.set(errorText(e));
      },
    });
  }
}
