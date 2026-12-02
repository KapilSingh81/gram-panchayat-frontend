import { Routes } from '@angular/router';
import { CreateDistrict } from './pages/create-district/create-district';
import { DistrictList } from './pages/district-list/district-list';

export const routes: Routes = [
  { path: '', redirectTo: 'list', pathMatch: 'full' },
  { path: 'list', component: DistrictList },
  { path: 'create', component: CreateDistrict },
  { path: 'edit/:id', component: CreateDistrict },
];
