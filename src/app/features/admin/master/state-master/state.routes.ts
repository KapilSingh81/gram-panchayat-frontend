import { Routes } from '@angular/router';
import { CreateState } from './pages/create-state/create-state';
import { StateList } from './pages/state-list/state-list';

export const routes: Routes = [
  { path: 'list', component: StateList }
];
