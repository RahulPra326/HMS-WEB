import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/auth/auth.guards';
import { P } from '../../core/auth/permissions';
import { RolesPage, UsersPage } from './admin.page';

export const ADMIN_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'users' },
  { path: 'users', component: UsersPage, canMatch: [permissionGuard], data: { permissions: [P.users.read] }, title: 'Users' },
  { path: 'roles', component: RolesPage, canMatch: [permissionGuard], data: { permissions: [P.users.manageRoles] }, title: 'Roles' },
];
