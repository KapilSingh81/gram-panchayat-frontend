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
  if (role === 'spoc') return router.createUrlTree(['/user/spoc/dashboard']);
  if (role === 'villager') return router.createUrlTree(['/user/villager/dashboard']);
  return router.createUrlTree(['/user/dashboard/home']);
};

const blockNonAdminFromAdminGuard: CanActivateFn = async () => {
  const storage = inject(StorageService);
  const router = inject(Router);
  const user: any = await storage.getItem('gram-connect-user');
  const role = getSessionUserRoleName(user).toLowerCase();
  if (role === 'spoc') {
    return router.createUrlTree(['/user/spoc/dashboard']);
  }
  if (role === 'villager') {
    return router.createUrlTree(['/user/villager/dashboard']);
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
    canActivate: [blockNonAdminFromAdminGuard],
    loadChildren: () => import('./dashboard/dashboard.routes').then((m) => m.routes),
  },
  {
    path: 'master',
    canActivate: [blockNonAdminFromAdminGuard],
    loadChildren: () => import('./master/master.routes').then((m) => m.routes),
  },
  {
    path: 'spoc',
    canActivate: [authGuard],
    data: { role: ['SPOC', 'Admin'] },
    loadChildren: () => import('../spoc/spoc.routes').then((m) => m.routes),
  },
  {
    path: 'villager',
    canActivate: [authGuard],
    data: { role: ['Villager', 'Admin'] },
    loadChildren: () => import('../villager/villager.routes').then((m) => m.routes),
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    loadComponent: () =>
      import('../shared/components/profile/profile').then((c) => c.UserProfile),
  },
];
