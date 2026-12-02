import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full',
  },
  {
    path: 'dashboard',
    loadChildren: () => import('./dashboard/dashboard.routes').then((m) => m.routes),
  },
  {
    path: 'master',
    loadChildren: () => import('./master/master.routes').then((m) => m.routes),
  },
];
