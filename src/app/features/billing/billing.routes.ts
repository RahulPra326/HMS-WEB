import { Routes } from '@angular/router';
import { BillingPage, InvoicePage } from './billing.page';

export const BILLING_ROUTES: Routes = [
  { path: '', component: BillingPage, title: 'Billing' },
  { path: 'invoices/:id', component: InvoicePage, title: 'Invoice' },
];
