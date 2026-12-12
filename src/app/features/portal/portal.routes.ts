import { Routes } from '@angular/router';
import { PortalPage } from './portal.page';
import { BookAppointmentPage } from '../appointments/appointments.page';

export const PORTAL_ROUTES: Routes = [
  { path: '', component: PortalPage, title: 'My health' },
  { path: 'book', component: BookAppointmentPage, title: 'Book an appointment' },
];
