import { Routes } from '@angular/router';
import { PatientsPage } from './patients.page';
import { PatientDetailPage } from './patient-detail.page';

export const PATIENT_ROUTES: Routes = [
  { path: '', component: PatientsPage, title: 'Patients' },
  { path: ':id', component: PatientDetailPage, title: 'Patient' },
];
