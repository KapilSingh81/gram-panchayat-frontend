import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/storefront/marketplace-storefront').then(
        (c) => c.MarketplaceStorefront,
      ),
  },
];
