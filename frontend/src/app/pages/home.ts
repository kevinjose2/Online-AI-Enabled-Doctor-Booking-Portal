import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api, Doctor, errorText } from '../core/api';
import { Auth } from '../core/auth';

@Component({
  imports: [FormsModule, RouterLink],
  template: `
    <h1>Find a doctor and book a free time</h1>

    @if (aiEnabled() && auth.user()?.role === 'patient') {
      <form class="panel" (ngSubmit)="suggest()">
        <label for="problem">Not sure which specialty you need?</label>
        <textarea id="problem" name="problem" rows="2" maxlength="500" [(ngModel)]="problem"
          placeholder="Describe the problem in a sentence"></textarea>
        <p class="hint">
          Your text is sent to an AI service (Claude by Anthropic) and is not saved by this app. The
          result is only a suggestion for a specialty, not a diagnosis.
        </p>
        <button [disabled]="problem.trim().length < 5 || asking()">
          {{ asking() ? 'Checking…' : 'Suggest a specialty' }}
        </button>
        @if (urgent()) {
          <p class="alert" role="alert">
            This could be urgent. In an emergency call <a href="tel:112">112</a> now. Do not wait for
            an appointment.
          </p>
        }
        @if (suggested()) {
          <p role="status">Suggested: <strong>{{ suggested() }}</strong>. The list below is filtered.</p>
        }
        @if (suggestError()) { <p class="error" role="alert">{{ suggestError() }}</p> }
      </form>
    }

    <div class="filters">
      <div>
        <label for="specialty">Specialty</label>
        <select id="specialty" [ngModel]="specialty()" (ngModelChange)="specialty.set($event)">
          <option value="">All specialties</option>
          @for (s of specialties(); track s) { <option [value]="s">{{ s }}</option> }
        </select>
      </div>
      <div>
        <label for="name">Doctor's name</label>
        <input id="name" type="search" [ngModel]="name()" (ngModelChange)="name.set($event)" />
      </div>
    </div>

    @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
    <ul class="doctors">
      @for (d of visible(); track d.id) {
        <li>
          <div>
            <h2>{{ d.name }}</h2>
            <p class="specialty">{{ d.specialty }}</p>
            <p>{{ d.bio }}</p>
          </div>
          <a class="button" [routerLink]="['/doctors', d.id]" [attr.aria-label]="'See free times of ' + d.name">
            See free times
          </a>
        </li>
      } @empty {
        @if (loaded()) { <li>No doctor matches. Try another specialty or name.</li> }
      }
    </ul>
  `,
})
export class Home {
  private api = inject(Api);
  auth = inject(Auth);

  doctors = signal<Doctor[]>([]);
  specialties = signal<string[]>([]);
  aiEnabled = signal(false);
  specialty = signal('');
  name = signal('');
  loaded = signal(false);
  error = signal('');

  problem = '';
  asking = signal(false);
  suggested = signal('');
  urgent = signal(false);
  suggestError = signal('');

  visible = computed(() =>
    this.doctors().filter(
      (d) =>
        (!this.specialty() || d.specialty === this.specialty()) &&
        d.name.toLowerCase().includes(this.name().trim().toLowerCase()),
    ),
  );

  constructor() {
    this.api.config().subscribe({
      next: (c) => {
        this.specialties.set(c.specialties);
        this.aiEnabled.set(c.aiEnabled);
      },
      error: () => {},
    });
    this.api.doctors().subscribe({
      next: (list) => {
        this.doctors.set(list);
        this.loaded.set(true);
      },
      error: (e) => this.error.set(errorText(e)),
    });
  }

  suggest() {
    this.asking.set(true);
    this.suggested.set('');
    this.urgent.set(false);
    this.suggestError.set('');
    this.api.suggest(this.problem).subscribe({
      next: (r) => {
        this.suggested.set(r.specialty);
        this.urgent.set(r.urgent);
        this.specialty.set(r.specialty);
        this.name.set('');
        this.asking.set(false);
      },
      error: (e) => {
        this.suggestError.set(errorText(e));
        this.asking.set(false);
      },
    });
  }
}
