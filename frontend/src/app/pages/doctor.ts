import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Api, Day, Doctor, Slot, errorText } from '../core/api';
import { Auth } from '../core/auth';

const DAYS = 7;
const MAX_WEEK = 4;

@Component({
  imports: [DatePipe, FormsModule, RouterLink],
  template: `
    <p><a routerLink="/">← All doctors</a></p>
    @if (doctor(); as d) {
      <h1>{{ d.name }}</h1>
      <p class="specialty">{{ d.specialty }}</p>
      <p>{{ d.bio }}</p>

      @if (recommended().length) {
        <h2>Suggested for you</h2>
        <div class="suggested">
          @for (s of recommended(); track s.date + s.time) {
            <button class="slot" [attr.aria-pressed]="isChosen(s.date, s.time)" (click)="choose(s.date, s.time)">
              {{ s.date | date: 'EEE, d MMM' }} at {{ s.time }}
            </button>
          }
        </div>
        <p class="hint">These suggestions learn from the times you book.</p>
      }

      <div class="week-nav">
        <button class="quiet" (click)="move(-1)" [disabled]="week() === 0">Earlier</button>
        <h2>Free times</h2>
        <button class="quiet" (click)="move(1)" [disabled]="week() === lastWeek">Later</button>
      </div>
      <div class="week">
        @for (day of days(); track day.date) {
          <section [class.empty]="!day.times.length">
            <h3>{{ day.date | date: 'EEE' }} <span>{{ day.date | date: 'd MMM' }}</span></h3>
            @for (time of day.times; track time) {
              <button class="slot" [attr.aria-pressed]="isChosen(day.date, time)"
                (click)="choose(day.date, time)">{{ time }}</button>
            } @empty { <p class="none">No times</p> }
          </section>
        }
      </div>

      @if (chosen(); as c) {
        <form class="panel" (ngSubmit)="book()">
          <p><strong>{{ c.date | date: 'EEEE, d MMMM y' }} at {{ c.time }}</strong></p>
          @if (!auth.user()) {
            <p>Please log in to book this time.</p>
            <a class="button" routerLink="/login" [queryParams]="{ returnUrl: router.url }">Log in</a>
          } @else if (auth.user()?.role === 'patient') {
            <label for="reason">Reason for the visit (optional)</label>
            <input id="reason" name="reason" maxlength="300" [(ngModel)]="reason" />
            <button [disabled]="saving()">{{ saving() ? 'Booking…' : 'Book appointment' }}</button>
          } @else {
            <p>Only patients can book appointments.</p>
          }
        </form>
      }
    }
    @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
  `,
})
export class DoctorPage implements OnInit {
  id = input.required<string>(); // from the URL
  private api = inject(Api);
  auth = inject(Auth);
  router = inject(Router);

  lastWeek = MAX_WEEK;
  doctor = signal<Doctor | null>(null);
  days = signal<Day[]>([]);
  recommended = signal<Slot[]>([]);
  week = signal(0);
  chosen = signal<{ date: string; time: string } | null>(null);
  reason = '';
  saving = signal(false);
  error = signal('');

  ngOnInit() {
    this.api.doctor(this.id()).subscribe({
      next: (d) => this.doctor.set(d),
      error: (e) => this.error.set(errorText(e)),
    });
    this.loadWeek();
    this.loadRecommended();
  }

  loadRecommended() {
    if (this.auth.user()?.role !== 'patient') return;
    // Only an extra: without it, patients still see all free times.
    this.api.recommendedTimes(this.id()).subscribe({ next: (s) => this.recommended.set(s), error: () => {} });
  }

  loadWeek() {
    const from = new Date();
    from.setDate(from.getDate() + this.week() * DAYS);
    // "sv-SE" formats dates as YYYY-MM-DD.
    this.api.slots(this.id(), from.toLocaleDateString('sv-SE'), DAYS).subscribe({
      next: (days) => this.days.set(days),
      error: (e) => this.error.set(errorText(e)),
    });
  }

  move(step: number) {
    this.week.update((w) => w + step);
    this.chosen.set(null);
    this.loadWeek();
  }

  isChosen(date: string, time: string) {
    return this.chosen()?.date === date && this.chosen()?.time === time;
  }

  choose(date: string, time: string) {
    this.error.set('');
    this.chosen.set({ date, time });
  }

  book() {
    const chosen = this.chosen();
    if (!chosen || this.saving()) return;
    this.saving.set(true);
    this.api.book({ doctorId: this.id(), ...chosen, reason: this.reason }).subscribe({
      next: () => this.router.navigateByUrl('/appointments'),
      error: (e) => {
        this.saving.set(false);
        this.chosen.set(null);
        this.error.set(errorText(e));
        this.loadWeek();
        this.loadRecommended();
      },
    });
  }
}
