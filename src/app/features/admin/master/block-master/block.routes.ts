import { Routes } from '@angular/router';
import { BlockList } from './pages/block-list/block-list';
import { CreateBlock } from './pages/create-block/create-block';

export const routes: Routes = [
  { path: '', redirectTo: 'list', pathMatch: 'full' },
  { path: 'list', component: BlockList },
  { path: 'create', component: CreateBlock },
  { path: 'edit/:id', component: CreateBlock },
];
