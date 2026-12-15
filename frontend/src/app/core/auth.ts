import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { Role, Session } from './api';

const KEY = 'session';

/** Keeps the login. sessionStorage is cleared when the browser tab is closed. */
@Injectable({ providedIn: 'root' })
export class Auth {
  private session = signal<Session | null>(JSON.parse(sessionStorage.getItem(KEY) ?? 'null'));
  user = computed(() => this.session()?.user ?? null);
  token = computed(() => this.session()?.token ?? null);

  start(session: Session) {
    sessionStorage.setItem(KEY, JSON.stringify(session));
    this.session.set(session);
  }

  end() {
    sessionStorage.removeItem(KEY);
    this.session.set(null);
  }

  homePage() {
    const role = this.user()?.role;
    return role === 'admin' ? '/admin' : role === 'doctor' ? '/appointments' : '/';
  }
}

/** Adds the token to each request and logs out when the server no longer accepts it. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(Auth);
  const router = inject(Router);
  const token = auth.token();
  const request = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && token) {
        auth.end();
        router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
      }
      return throwError(() => error);
    }),
  );
};

/** Only hides pages. The real access check happens in the backend. */
export const allow =
  (...roles: Role[]): CanActivateFn =>
  (_route, state) => {
    const user = inject(Auth).user();
    const router = inject(Router);
    if (!user) return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
    return roles.includes(user.role) || router.createUrlTree(['/']);
  };
