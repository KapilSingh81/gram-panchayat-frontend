import { Routes } from '@angular/router';
import { CreateSubDistrict } from './pages/create-sub-district/create-sub-district';
import { SubDistrictList } from './pages/sub-district-list/sub-district-list';

export const routes: Routes = [
  { path: '', redirectTo: 'list', pathMatch: 'full' },
  { path: 'list', component: SubDistrictList },
  { path: 'create', component: CreateSubDistrict },
  { path: 'edit/:id', component: CreateSubDistrict },
];
