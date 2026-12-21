import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/home.component').then((module) => module.HomeComponent),
    title: 'DIBS — Accueil',
  },
  {
    path: 'catalogue',
    loadComponent: () =>
      import('./pages/catalogue.component').then((module) => module.CatalogueComponent),
    title: 'Nos services — DIBS',
  },
  {
    path: 'contact',
    loadComponent: () =>
      import('./pages/contact.component').then((module) => module.ContactComponent),
    title: 'Contact — DIBS',
  },
  {
    path: 'connexion',
    loadComponent: () => import('./pages/login.component').then((module) => module.LoginComponent),
    title: 'Connexion — DIBS',
  },
  {
    path: 'admin/connexion',
    data: { admin: true },
    loadComponent: () => import('./pages/login.component').then((module) => module.LoginComponent),
    title: 'Connexion administrateur — DIBS',
  },
  {
    path: 'inscription',
    loadComponent: () =>
      import('./pages/register.component').then((module) => module.RegisterComponent),
    title: 'Créer un compte — DIBS',
  },
  {
    path: 'espace-client',
    canActivate: [authGuard('client')],
    loadComponent: () =>
      import('./pages/client.component').then((module) => module.ClientComponent),
    title: 'Mon espace — DIBS',
  },
  {
    path: 'admin',
    canActivate: [authGuard('admin')],
    loadComponent: () => import('./pages/admin.component').then((module) => module.AdminComponent),
    title: 'Administration — DIBS',
  },
  { path: '**', redirectTo: '' },
];
