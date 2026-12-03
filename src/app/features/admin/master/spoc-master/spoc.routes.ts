import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'list',
    pathMatch: 'full',
  },
  {
    path: 'list',
    loadComponent: () => import('./pages/spoc-list/spoc-list').then((c) => c.SpocList),
  },
  {
    path: 'create',
    loadComponent: () => import('./pages/create-spoc/create-spoc').then((c) => c.CreateSpoc),
  },
  {
    path: 'edit/:id',
    loadComponent: () => import('./pages/create-spoc/create-spoc').then((c) => c.CreateSpoc),
  },
];
