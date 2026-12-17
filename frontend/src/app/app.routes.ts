import { Routes } from '@angular/router';
import { allow } from './core/auth';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./pages/home').then((m) => m.Home) },
  { path: 'doctors/:id', loadComponent: () => import('./pages/doctor').then((m) => m.DoctorPage) },
  { path: 'login', loadComponent: () => import('./pages/login').then((m) => m.Login) },
  { path: 'register', loadComponent: () => import('./pages/register').then((m) => m.Register) },
  {
    path: 'appointments',
    canActivate: [allow('patient', 'doctor')],
    loadComponent: () => import('./pages/appointments').then((m) => m.Appointments),
  },
  {
    path: 'assistant',
    canActivate: [allow('patient')],
    loadComponent: () => import('./pages/assistant').then((m) => m.Assistant),
  },
  {
    path: 'availability',
    canActivate: [allow('doctor')],
    loadComponent: () => import('./pages/availability').then((m) => m.Availability),
  },
  {
    path: 'admin',
    canActivate: [allow('admin')],
    loadComponent: () => import('./pages/admin').then((m) => m.Admin),
  },
  { path: '**', redirectTo: '' },
];
