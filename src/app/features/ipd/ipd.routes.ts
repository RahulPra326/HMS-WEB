import { Routes } from '@angular/router';
import { AdmissionPage, AdmissionsPage, WardsPage } from './ipd.page';

export const IPD_ROUTES: Routes = [
  { path: '', component: AdmissionsPage, title: 'In-patients' },
  { path: 'wards', component: WardsPage, title: 'Wards & beds' },
  { path: 'admissions/:id', component: AdmissionPage, title: 'Admission' },
];
