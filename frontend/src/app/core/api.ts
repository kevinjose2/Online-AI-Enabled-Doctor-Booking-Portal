import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

export type Role = 'patient' | 'doctor' | 'admin';
export interface User { id: string; name: string; email: string; role: Role }
export interface Session { token: string; user: User }
export interface Doctor { id: string; name: string; specialty: string; bio: string }
export interface Day { date: string; times: string[] }
export interface OpeningBlock { weekday: number; start: string; end: string }
export interface Patient { id: string; name: string; email: string }
export interface Appointment {
  id: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  patientName: string;
  date: string;
  time: string;
  reason: string;
  status: 'booked' | 'cancelled';
  past: boolean;
}

/** One method for every backend endpoint. */
@Injectable({ providedIn: 'root' })
export class Api {
  private http = inject(HttpClient);

  config = () => this.http.get<{ specialties: string[]; aiEnabled: boolean }>('/api/config');
  register = (body: { name: string; email: string; password: string }) =>
    this.http.post<Session>('/api/auth/register', body);
  login = (body: { email: string; password: string }) =>
    this.http.post<Session>('/api/auth/login', body);

  doctors = (specialty = '') =>
    this.http.get<Doctor[]>('/api/doctors', { params: specialty ? { specialty } : {} });
  doctor = (id: string) => this.http.get<Doctor>(`/api/doctors/${id}`);
  slots = (id: string, from: string, days: number) =>
    this.http.get<Day[]>(`/api/doctors/${id}/slots`, { params: { from, days } });
  suggest = (text: string) =>
    this.http.post<{ specialty: string; urgent: boolean }>('/api/suggest-specialty', { text });

  appointments = () => this.http.get<Appointment[]>('/api/appointments');
  book = (body: { doctorId: string; date: string; time: string; reason: string }) =>
    this.http.post<Appointment>('/api/appointments', body);
  cancel = (id: string) => this.http.post<Appointment>(`/api/appointments/${id}/cancel`, {});

  availability = () =>
    this.http.get<{ availability: OpeningBlock[] }>('/api/doctors/me/availability');
  saveAvailability = (availability: OpeningBlock[]) =>
    this.http.put('/api/doctors/me/availability', { availability });

  addDoctor = (body: Omit<Doctor, 'id'> & { email: string; password: string }) =>
    this.http.post('/api/admin/doctors', body);
  removeDoctor = (id: string) => this.http.delete(`/api/admin/doctors/${id}`);
  patients = () => this.http.get<Patient[]>('/api/admin/patients');
  removePatient = (id: string) => this.http.delete(`/api/admin/patients/${id}`);
}

/** Turns a failed request into a message that can be shown to the user. */
export function errorText(error: unknown): string {
  const message = error instanceof HttpErrorResponse ? error.error?.error : null;
  return typeof message === 'string' ? message : 'The server cannot be reached. Please try again.';
}
