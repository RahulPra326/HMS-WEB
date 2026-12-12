import { Routes } from '@angular/router';
import { LabOrderPage, LaboratoryPage } from './laboratory.page';

export const LAB_ROUTES: Routes = [
  { path: '', component: LaboratoryPage, title: 'Laboratory' },
  { path: 'orders/:id', component: LabOrderPage, title: 'Lab order' },
];
