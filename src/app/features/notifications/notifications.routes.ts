import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/auth/auth.guards';
import { P } from '../../core/auth/permissions';
import { DeliveryLogPage, InboxPage, TemplatesPage } from './notifications.page';

export const NOTIFICATION_ROUTES: Routes = [
  { path: '', component: InboxPage, title: 'Notifications' },
  { path: 'templates', component: TemplatesPage, canMatch: [permissionGuard], data: { permissions: [P.notifications.write] }, title: 'Message templates' },
  { path: 'log', component: DeliveryLogPage, canMatch: [permissionGuard], data: { permissions: [P.notifications.read] }, title: 'Delivery log' },
];
