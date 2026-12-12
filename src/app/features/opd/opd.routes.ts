import { Routes } from '@angular/router';
import { OpdPage, VisitPage } from './opd.page';

export const OPD_ROUTES: Routes = [
  { path: '', component: OpdPage, title: 'OPD' },
  { path: ':id', component: VisitPage, title: 'Consultation' },
];
