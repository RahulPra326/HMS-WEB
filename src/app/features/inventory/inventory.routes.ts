import { Routes } from '@angular/router';
import { InventoryPage, PurchaseOrderPage, StockMovementsPage } from './inventory.page';

export const INVENTORY_ROUTES: Routes = [
  { path: '', component: InventoryPage, title: 'Inventory' },
  { path: 'purchase-orders/:id', component: PurchaseOrderPage, title: 'Purchase order' },
  { path: 'items/:id/movements', component: StockMovementsPage, title: 'Stock movements' },
];
