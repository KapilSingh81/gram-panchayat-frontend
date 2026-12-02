import { Routes } from '@angular/router';
import { CreateVillage } from './pages/create-village/create-village';
import { VillageList } from './pages/village-list/village-list';

export const routes: Routes = [
  { path: '', redirectTo: 'list', pathMatch: 'full' },
  { path: 'list', component: VillageList },
  { path: 'create', component: CreateVillage },
  { path: 'edit/:id', component: CreateVillage },
];
