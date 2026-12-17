import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Api, ChatMessage, Proposal, errorText } from '../core/api';

const MAX_MESSAGES = 19; // the server accepts 20

@Component({
  imports: [DatePipe, FormsModule],
  template: `
    <h1>Booking assistant</h1>
    <p class="hint">
      Your messages are sent to an AI service (Claude by Anthropic) and are not saved by this app.
      The assistant can make mistakes and gives no medical advice. Nothing is booked until you
      press the button.
    </p>

    <ul class="chat" aria-live="polite">
      @for (m of messages(); track $index) {
        <li [class.mine]="m.role === 'user'">{{ m.text }}</li>
      } @empty {
        <li>Which doctor or specialty do you need, and when do you have time?</li>
      }
      @if (waiting()) { <li>Looking for times…</li> }
    </ul>

    @if (urgent()) {
      <p class="alert" role="alert">
        This could be urgent. In an emergency call <a href="tel:112">112</a> now. Do not wait for an
        appointment.
      </p>
    }
    @if (proposal(); as p) {
      <div class="panel">
        <p><strong>{{ p.doctorName }}</strong>, {{ p.specialty }}<br />
          {{ p.date | date: 'EEEE, d MMMM y' }} at {{ p.time }}</p>
        <button (click)="book(p)" [disabled]="saving()">{{ saving() ? 'Booking…' : 'Book appointment' }}</button>
      </div>
    }
    @if (error()) { <p class="error" role="alert">{{ error() }}</p> }

    @if (messages().length < maxMessages) {
      <form (ngSubmit)="send()">
        <label for="message">Your message</label>
        <textarea id="message" name="message" rows="2" maxlength="500" [(ngModel)]="text"
          placeholder="For example: a skin doctor next week in the afternoon"></textarea>
        <button [disabled]="!text.trim() || waiting()">Send</button>
      </form>
    } @else {
      <button class="quiet" (click)="restart()">Start a new chat</button>
    }
  `,
})
export class Assistant {
  private api = inject(Api);
  private router = inject(Router);

  maxMessages = MAX_MESSAGES;
  messages = signal<ChatMessage[]>([]);
  proposal = signal<Proposal | null>(null);
  urgent = signal(false);
  waiting = signal(false);
  saving = signal(false);
  error = signal('');
  text = '';

  send() {
    const text = this.text.trim();
    if (!text || this.waiting()) return;
    const before = this.messages();
    this.messages.set([...before, { role: 'user', text }]);
    this.text = '';
    this.error.set('');
    this.proposal.set(null);
    this.waiting.set(true);
    this.api.chat(this.messages()).subscribe({
      next: (r) => {
        this.messages.update((m) => [...m, { role: 'assistant', text: r.reply.slice(0, 1000) }]);
        this.proposal.set(r.proposal);
        this.urgent.set(r.urgent);
        this.waiting.set(false);
      },
      error: (e) => {
        this.messages.set(before);
        this.text = text;
        this.error.set(errorText(e));
        this.waiting.set(false);
      },
    });
  }

  book({ doctorId, date, time }: Proposal) {
    this.saving.set(true);
    this.api.book({ doctorId, date, time, reason: '' }).subscribe({
      next: () => this.router.navigateByUrl('/appointments'),
      error: (e) => {
        this.saving.set(false);
        this.proposal.set(null);
        this.error.set(errorText(e));
      },
    });
  }

  restart() {
    this.messages.set([]);
    this.proposal.set(null);
    this.urgent.set(false);
  }
}
