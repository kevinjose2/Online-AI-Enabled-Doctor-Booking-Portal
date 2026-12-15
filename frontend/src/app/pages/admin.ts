import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api, Doctor, Patient, errorText } from '../core/api';

const emptyDoctor = () => ({ name: '', email: '', password: '', specialty: '', bio: '' });

@Component({
  imports: [FormsModule],
  template: `
    <h1>Admin</h1>
    @if (error()) { <p class="error" role="alert">{{ error() }}</p> }

    <h2>Doctors</h2>
    <ul class="rows">
      @for (d of doctors(); track d.id) {
        <li>
          <strong>{{ d.name }}</strong><span class="specialty">{{ d.specialty }}</span>
          <button class="quiet" (click)="removeDoctor(d)">Remove</button>
        </li>
      } @empty { <li>No doctors yet.</li> }
    </ul>

    <form class="panel" #form="ngForm" (ngSubmit)="addDoctor()">
      <h3>Add a doctor</h3>
      <div class="grid">
        <div><label for="name">Name</label>
          <input id="name" name="name" required minlength="2" [(ngModel)]="draft.name" /></div>
        <div><label for="specialty">Specialty</label>
          <select id="specialty" name="specialty" required [(ngModel)]="draft.specialty">
            @for (s of specialties(); track s) { <option [value]="s">{{ s }}</option> }
          </select></div>
        <div><label for="email">E-mail</label>
          <input id="email" name="email" type="email" email required autocomplete="off" [(ngModel)]="draft.email" /></div>
        <div><label for="password">First password (at least 10 characters)</label>
          <input id="password" name="password" type="password" required minlength="10"
            autocomplete="new-password" [(ngModel)]="draft.password" /></div>
      </div>
      <label for="bio">Short description</label>
      <input id="bio" name="bio" maxlength="500" [(ngModel)]="draft.bio" />
      <button [disabled]="form.invalid">Add doctor</button>
    </form>

    <h2>Patients</h2>
    <ul class="rows">
      @for (p of patients(); track p.id) {
        <li>
          <strong>{{ p.name }}</strong><span>{{ p.email }}</span>
          <button class="quiet" (click)="removePatient(p)">Delete</button>
        </li>
      } @empty { <li>No patients yet.</li> }
    </ul>
  `,
})
export class Admin {
  private api = inject(Api);
  doctors = signal<Doctor[]>([]);
  patients = signal<Patient[]>([]);
  specialties = signal<string[]>([]);
  error = signal('');
  draft = emptyDoctor();

  private fail = (e: unknown) => this.error.set(errorText(e));

  constructor() {
    this.api.config().subscribe({ next: (c) => this.specialties.set(c.specialties), error: this.fail });
    this.load();
  }

  load() {
    this.error.set('');
    this.api.doctors().subscribe({ next: (d) => this.doctors.set(d), error: this.fail });
    this.api.patients().subscribe({ next: (p) => this.patients.set(p), error: this.fail });
  }

  addDoctor() {
    this.api.addDoctor(this.draft).subscribe({
      next: () => {
        this.draft = emptyDoctor();
        this.load();
      },
      error: this.fail,
    });
  }

  removeDoctor(d: Doctor) {
    if (!confirm(`Remove ${d.name}? Open appointments will be cancelled.`)) return;
    this.api.removeDoctor(d.id).subscribe({ next: () => this.load(), error: this.fail });
  }

  removePatient(p: Patient) {
    if (!confirm(`Delete ${p.name} and all their appointments? This cannot be undone.`)) return;
    this.api.removePatient(p.id).subscribe({ next: () => this.load(), error: this.fail });
  }
}
