import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'list',
    pathMatch: 'full',
  },
  {
    path: 'list',
    loadComponent: () =>
      import('./pages/stakeholder-list/stakeholder-list').then((c) => c.StakeholderList),
  },
  {
    path: 'create',
    loadComponent: () =>
      import('./pages/create-stakeholder/create-stakeholder').then((c) => c.CreateStakeholder),
  },
  {
    path: 'edit/:id',
    loadComponent: () =>
      import('./pages/create-stakeholder/create-stakeholder').then((c) => c.CreateStakeholder),
  },
];
