import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full',
  },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./dashboard/villager-dashboard').then((c) => c.VillagerDashboard),
  },
  {
    path: 'products',
    loadComponent: () =>
      import('./products/villager-products').then((c) => c.VillagerProducts),
  },
  {
    path: 'orders',
    loadComponent: () =>
      import('./orders/villager-orders').then((c) => c.VillagerOrders),
  },
  {
    path: 'fields',
    loadComponent: () =>
      import('./fields/villager-fields').then((c) => c.VillagerFields),
  },
  {
    path: 'service-issue',
    loadComponent: () =>
      import('./service-issues/villager-service-issues').then((c) => c.VillagerServiceIssues),
  },
];
