import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/auth/auth.guards';
import { P } from '../../core/auth/permissions';
import { AppointmentsPage, BookAppointmentPage, DoctorQueuePage } from './appointments.page';

export const APPOINTMENT_ROUTES: Routes = [
  { path: '', component: AppointmentsPage, title: 'Appointments' },
  { path: 'book', component: BookAppointmentPage, canMatch: [permissionGuard], data: { permissions: [P.appointments.write] }, title: 'Book appointment' },
  { path: 'queue', component: DoctorQueuePage, title: 'Doctor queue' },
];
