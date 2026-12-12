import { Routes } from '@angular/router';
import { DoctorDetailPage, DoctorsPage } from './doctors.page';

export const DOCTOR_ROUTES: Routes = [
  { path: '', component: DoctorsPage, title: 'Doctors' },
  { path: ':id', component: DoctorDetailPage, title: 'Doctor' },
];
