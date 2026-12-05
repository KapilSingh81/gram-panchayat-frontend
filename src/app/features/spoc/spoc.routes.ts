import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full',
  },
  {
    path: 'dashboard',
    loadComponent: () => import('./dashboard/spoc-dashboard').then((c) => c.SpocDashboard),
  },
  {
    path: 'service-issue',
    loadComponent: () =>
      import('./service-issues/spoc-service-issues').then((c) => c.SpocServiceIssues),
  },
  {
    path: 'villagers',
    loadComponent: () =>
      import('./villagers/spoc-villager-list/spoc-villager-list').then((c) => c.SpocVillagerList),
  },
];
