import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/auth/auth.guards';
import { P } from '../../core/auth/permissions';
import { DispensePage, MedicinePage, PharmacyPage } from './pharmacy.page';

export const PHARMACY_ROUTES: Routes = [
  { path: '', component: PharmacyPage, title: 'Pharmacy' },
  { path: 'dispense', component: DispensePage, canMatch: [permissionGuard], data: { permissions: [P.pharmacy.dispense] }, title: 'Dispense' },
  { path: 'medicines/:id', component: MedicinePage, title: 'Medicine' },
];
