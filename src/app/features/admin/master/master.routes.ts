import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'state',
    pathMatch: 'full',
  },
  {
    path: 'state',
    loadChildren: () => import('./state-master/state.routes').then((m) => m.routes),
  },
  {
    path: 'district',
    loadChildren: () => import('./district-master/district.routes').then((m) => m.routes),
  },
  {
    path: 'block',
    loadChildren: () => import('./block-master/block.routes').then((m) => m.routes),
  },
  {
    path: 'gram-panchayat',
    loadChildren: () =>
      import('./gram-panchayat-master/gram-panchayat.routes').then((m) => m.routes),
  },
  {
    path: 'village',
    loadChildren: () => import('./village-master/village.routes').then((m) => m.routes),
  },
];
