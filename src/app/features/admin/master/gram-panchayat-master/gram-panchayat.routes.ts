import { Routes } from '@angular/router';
import { CreateGramPanchayat } from './pages/create-gram-panchayat/create-gram-panchayat';
import { GramPanchayatList } from './pages/gram-panchayat-list/gram-panchayat-list';

export const routes: Routes = [
  { path: '', redirectTo: 'list', pathMatch: 'full' },
  { path: 'list', component: GramPanchayatList },
  { path: 'create', component: CreateGramPanchayat },
  { path: 'edit/:id', component: CreateGramPanchayat },
];
