import { Routes } from '@angular/router';
import { EquipmentPage, EquipmentDetailPage } from './equipment.page';
import { InventoryPage, PurchaseOrderPage, StockMovementsPage } from './inventory.page';

export const INVENTORY_ROUTES: Routes = [
  { path: '', component: InventoryPage, title: 'Inventory' },
  { path: 'equipment', component: EquipmentPage, title: 'Equipment' },
  { path: 'equipment/:id', component: EquipmentDetailPage, title: 'Equipment' },
  { path: 'purchase-orders/:id', component: PurchaseOrderPage, title: 'Purchase order' },
  { path: 'items/:id/movements', component: StockMovementsPage, title: 'Stock movements' },
];
