import { Routes } from '@angular/router';
import { authGuard, guestGuard, homeRedirect, permissionGuard } from './core/auth/auth.guards';
import { P } from './core/auth/permissions';
import { Shell } from './layout/shell';
import { ConfirmEmailPage, ForgotPasswordPage, LoginPage, RegisterPage, ResendConfirmationPage, ResetPasswordPage } from './features/auth/auth-pages';
import { ForbiddenPage, NotFoundPage } from './features/misc';

const needs = (...permissions: string[]) => ({ canMatch: [permissionGuard], data: { permissions } });

export const routes: Routes = [
  { path: 'login', component: LoginPage, canActivate: [guestGuard], title: 'Sign in' },
  { path: 'register', component: RegisterPage, canActivate: [guestGuard], title: 'Create account' },
  { path: 'forgot-password', component: ForgotPasswordPage, canActivate: [guestGuard], title: 'Forgot password' },
  { path: 'reset-password', component: ResetPasswordPage, title: 'Reset password' },
  { path: 'resend-confirmation', component: ResendConfirmationPage, title: 'Resend confirmation' },
  { path: 'confirm-email', component: ConfirmEmailPage, title: 'Confirm email' },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: () => homeRedirect() },
      { path: 'dashboard', loadComponent: () => import('./features/dashboard/dashboard.page').then((m) => m.DashboardPage), title: 'Dashboard' },
      { path: 'portal', loadChildren: () => import('./features/portal/portal.routes').then((m) => m.PORTAL_ROUTES) },
      { path: 'account', loadComponent: () => import('./features/account/account.page').then((m) => m.AccountPage), title: 'Account' },
      { path: 'notifications', loadChildren: () => import('./features/notifications/notifications.routes').then((m) => m.NOTIFICATION_ROUTES) },
      { path: 'patients', ...needs(P.patients.read), loadChildren: () => import('./features/patients/patients.routes').then((m) => m.PATIENT_ROUTES) },
      { path: 'doctors', ...needs(P.doctors.read), loadChildren: () => import('./features/doctors/doctors.routes').then((m) => m.DOCTOR_ROUTES) },
      { path: 'appointments', ...needs(P.appointments.read), loadChildren: () => import('./features/appointments/appointments.routes').then((m) => m.APPOINTMENT_ROUTES) },
      { path: 'opd', ...needs(P.opd.read), loadChildren: () => import('./features/opd/opd.routes').then((m) => m.OPD_ROUTES) },
      { path: 'ipd', ...needs(P.ipd.read), loadChildren: () => import('./features/ipd/ipd.routes').then((m) => m.IPD_ROUTES) },
      { path: 'pharmacy', ...needs(P.pharmacy.read), loadChildren: () => import('./features/pharmacy/pharmacy.routes').then((m) => m.PHARMACY_ROUTES) },
      { path: 'laboratory', ...needs(P.lab.read), loadChildren: () => import('./features/laboratory/laboratory.routes').then((m) => m.LAB_ROUTES) },
      { path: 'billing', ...needs(P.billing.read), loadChildren: () => import('./features/billing/billing.routes').then((m) => m.BILLING_ROUTES) },
      { path: 'inventory', ...needs(P.inventory.read), loadChildren: () => import('./features/inventory/inventory.routes').then((m) => m.INVENTORY_ROUTES) },
      { path: 'reports', ...needs(P.reports.read), loadChildren: () => import('./features/reports/reports.routes').then((m) => m.REPORT_ROUTES) },
      { path: 'admin', ...needs(P.users.read, P.users.manageRoles, P.audit.read), loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES) },
      { path: 'settings', ...needs(P.settings.manage), loadChildren: () => import('./features/settings/settings.routes').then((m) => m.SETTINGS_ROUTES) },
      { path: 'forbidden', component: ForbiddenPage, title: 'Not allowed' },
      { path: '**', component: NotFoundPage, title: 'Not found' },
    ],
  },
];
