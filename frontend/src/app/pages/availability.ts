import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api, OpeningBlock, errorText } from '../core/api';

@Component({
  imports: [FormsModule],
  template: `
    <h1>Opening hours</h1>
    <p>Patients can book 30-minute appointments in these times. Existing appointments stay booked.</p>
    <form (ngSubmit)="save()">
      <ul class="rows">
        @for (block of blocks(); track block; let i = $index) {
          <li>
            <select [name]="'day' + i" aria-label="Weekday" [(ngModel)]="block.weekday">
              @for (day of weekdays; track day; let d = $index) { <option [ngValue]="d + 1">{{ day }}</option> }
            </select>
            <div class="times">
              <input type="time" aria-label="From" required [name]="'start' + i" [(ngModel)]="block.start" />
              to
              <input type="time" aria-label="To" required [name]="'end' + i" [(ngModel)]="block.end" />
            </div>
            <button type="button" class="quiet" (click)="remove(block)">Remove</button>
          </li>
        } @empty { @if (loaded()) { <li>No opening hours yet.</li> } }
      </ul>
      @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
      @if (saved()) { <p role="status">Opening hours saved.</p> }
      <button type="button" class="quiet" (click)="add()">Add time</button>
      <button [disabled]="!loaded()">Save opening hours</button>
    </form>
  `,
})
export class Availability {
  private api = inject(Api);
  weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  blocks = signal<OpeningBlock[]>([]);
  loaded = signal(false);
  saved = signal(false);
  error = signal('');

  constructor() {
    this.api.availability().subscribe({
      next: (r) => {
        this.blocks.set(r.availability);
        this.loaded.set(true);
      },
      error: (e) => this.error.set(errorText(e)),
    });
  }

  add() {
    this.blocks.update((list) => [...list, { weekday: 1, start: '09:00', end: '12:00' }]);
  }

  remove(block: OpeningBlock) {
    this.blocks.update((list) => list.filter((b) => b !== block));
  }

  save() {
    this.saved.set(false);
    this.error.set('');
    if (this.blocks().some((b) => !b.start || !b.end || b.start >= b.end)) {
      this.error.set('Each end time must be later than its start time.');
      return;
    }
    this.api.saveAvailability(this.blocks()).subscribe({
      next: () => this.saved.set(true),
      error: (e) => this.error.set(errorText(e)),
    });
  }
}
