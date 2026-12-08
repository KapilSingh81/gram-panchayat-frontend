import { Routes } from '@angular/router';
import { Login } from './features/shared/components/login/login';
import { MainLayout } from './features/shared/layout/main-layout/main-layout';
import { authGuard } from './features/shared/services/auth/auth-guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },
  {
    path: 'login',
    component: Login,
  },
  {
    path: 'marketplace',
    loadChildren: () => import('./features/marketplace/marketplace.routes').then((m) => m.routes),
  },
  {
    path: 'user',
    component: MainLayout,
    loadChildren: () => import('./features/admin/admin.routes').then((m) => m.routes),
    canActivate: [authGuard],
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];
