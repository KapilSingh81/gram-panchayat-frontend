import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { authGuard } from '../shared/services/auth/auth-guard';
import { getSessionUserRoleName } from '../shared/services/auth-service/auth-service';
import { StorageService } from '../shared/services/storage-service/storage.service';

const roleHomeRedirectGuard: CanActivateFn = async () => {
  const storage = inject(StorageService);
  const router = inject(Router);
  const user: any = await storage.getItem('gram-connect-user');
  const role = getSessionUserRoleName(user).toLowerCase();
  return router.createUrlTree([
    role === 'spoc' ? '/user/spoc/dashboard' : '/user/dashboard/home',
  ]);
};

const blockSpocFromAdminGuard: CanActivateFn = async () => {
  const storage = inject(StorageService);
  const router = inject(Router);
  const user: any = await storage.getItem('gram-connect-user');
  const role = getSessionUserRoleName(user).toLowerCase();
  if (role === 'spoc') {
    return router.createUrlTree(['/user/spoc/dashboard']);
  }
  return true;
};

export const routes: Routes = [
  {
    path: '',
    canActivate: [roleHomeRedirectGuard],
    children: [],
  },
  {
    path: 'dashboard',
    canActivate: [blockSpocFromAdminGuard],
    loadChildren: () => import('./dashboard/dashboard.routes').then((m) => m.routes),
  },
  {
    path: 'master',
    canActivate: [blockSpocFromAdminGuard],
    loadChildren: () => import('./master/master.routes').then((m) => m.routes),
  },
  {
    path: 'spoc',
    canActivate: [authGuard],
    data: { role: ['SPOC', 'Admin'] },
    loadChildren: () => import('../spoc/spoc.routes').then((m) => m.routes),
  },
];
