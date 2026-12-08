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
    path: 'sub-district',
    loadChildren: () => import('./sub-district-master/sub-district.routes').then((m) => m.routes),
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
  {
    path: 'spoc',
    loadChildren: () => import('./spoc-master/spoc.routes').then((m) => m.routes),
  },
  {
    path: 'stakeholder',
    loadChildren: () =>
      import('./stakeholder-master/stakeholder.routes').then((m) => m.routes),
  },
  {
    path: 'villager',
    loadChildren: () => import('./villager-master/villager.routes').then((m) => m.routes),
  },
  {
    path: 'user',
    loadChildren: () => import('./user-master/user.routes').then((m) => m.routes),
  },
];
