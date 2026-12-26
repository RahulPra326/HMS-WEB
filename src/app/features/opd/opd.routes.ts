import { Routes } from '@angular/router';
import { FollowUpsPage } from './follow-ups.page';
import { OpdPage, VisitPage } from './opd.page';

export const OPD_ROUTES: Routes = [
  { path: '', component: OpdPage, title: 'OPD' },
  { path: 'follow-ups', component: FollowUpsPage, title: 'Follow-ups' },
  { path: ':id', component: VisitPage, title: 'Consultation' },
];
