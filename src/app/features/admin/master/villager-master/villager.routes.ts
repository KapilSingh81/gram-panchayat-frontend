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
      import('./pages/villager-list/villager-list').then((c) => c.VillagerList),
  },
  {
    path: 'create',
    loadComponent: () =>
      import('./pages/create-villager/create-villager').then((c) => c.CreateVillager),
  },
  {
    path: 'edit/:id',
    loadComponent: () =>
      import('./pages/create-villager/create-villager').then((c) => c.CreateVillager),
  },
];
