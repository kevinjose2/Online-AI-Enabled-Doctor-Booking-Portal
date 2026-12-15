import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api, Appointment, errorText } from '../core/api';
import { Auth } from '../core/auth';

@Component({
  imports: [DatePipe, RouterLink],
  template: `
    <h1>{{ isDoctor ? 'Your schedule' : 'Your appointments' }}</h1>
    @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
    <h2>Upcoming</h2>
    <ul class="rows">
      @for (a of upcoming(); track a.id) {
        <li>
          <time>{{ a.date | date: 'EEE d MMM' }} <strong>{{ a.time }}</strong></time>
          <div>
            <strong>{{ isDoctor ? a.patientName : a.doctorName }}</strong>
            @if (!isDoctor) { <span class="specialty">{{ a.specialty }}</span> }
            @if (a.reason) { <p>{{ a.reason }}</p> }
          </div>
          <button class="quiet" (click)="cancel(a)">Cancel appointment</button>
        </li>
      } @empty {
        @if (loaded()) {
          <li>
            <span>Nothing booked.</span>
            @if (!isDoctor) { <a routerLink="/">Find a doctor</a> }
          </li>
        }
      }
    </ul>
    @if (earlier().length) {
      <h2>Past and cancelled</h2>
      <ul class="rows faded">
        @for (a of earlier(); track a.id) {
          <li>
            <time>{{ a.date | date: 'EEE d MMM' }} <strong>{{ a.time }}</strong></time>
            <div>{{ isDoctor ? a.patientName : a.doctorName }}</div>
            <span>{{ a.status === 'cancelled' ? 'Cancelled' : 'Past' }}</span>
          </li>
        }
      </ul>
    }
  `,
})
export class Appointments {
  private api = inject(Api);
  isDoctor = inject(Auth).user()?.role === 'doctor';
  list = signal<Appointment[]>([]);
  loaded = signal(false);
  error = signal('');
  upcoming = computed(() => this.list().filter((a) => a.status === 'booked' && !a.past));
  earlier = computed(() => this.list().filter((a) => a.status === 'cancelled' || a.past));

  constructor() {
    this.api.appointments().subscribe({
      next: (list) => {
        this.list.set(list);
        this.loaded.set(true);
      },
      error: (e) => this.error.set(errorText(e)),
    });
  }

  cancel(appointment: Appointment) {
    if (!confirm('Cancel this appointment?')) return;
    this.api.cancel(appointment.id).subscribe({
      next: (changed) =>
        this.list.update((list) => list.map((a) => (a.id === changed.id ? changed : a))),
      error: (e) => this.error.set(errorText(e)),
    });
  }
}
