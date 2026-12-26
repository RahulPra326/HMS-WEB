import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatTabsModule } from '@angular/material/tabs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatMenuModule } from '@angular/material/menu';
import { forkJoin, Observable } from 'rxjs';
import { InventoryClient } from '../../api/clients/inventory.client';
import { GoodsReceiptDto, ItemDto, PurchaseOrderDto, PurchaseOrderLineDto, StockMovementDto, VendorDto } from '../../api/models/inventory';
import { Column, DataTable, ListQuery } from '../../shared/data-table';
import { Field, FormDialogService } from '../../shared/form-dialog';
import { CanDirective, PageHeader, StatusChip, formatValue, today } from '../../shared/ui';
import { DialogService } from '../../shared/dialogs';
import { NotifyService } from '../../shared/notify.service';
import { DetailsDialogService } from '../../shared/details-dialog';
import { LISTS, Lookups } from '../../shared/lookups';
import { P } from '../../core/auth/permissions';
import { ApiProblem } from '../../api/api-types';

const VENDOR_FIELDS: Field[] = [
  { key: 'code', label: 'Code', required: true, maxLength: 20 },
  { key: 'name', label: 'Name', required: true, maxLength: 150 },
  { key: 'contactPerson', label: 'Contact person', maxLength: 100 },
  { key: 'phone', label: 'Phone', type: 'tel', maxLength: 20 },
  { key: 'email', label: 'Email', type: 'email', maxLength: 256 },
  { key: 'taxNumber', label: 'GSTIN', maxLength: 30 },
  { key: 'paymentTermsDays', label: 'Payment terms (days)', type: 'number', min: 0, max: 365 },
  { key: 'address', label: 'Address', type: 'textarea', maxLength: 500 },
];

const ITEM_FIELDS: Field[] = [
  { key: 'code', label: 'Code', required: true, maxLength: 30 },
  { key: 'name', label: 'Name', required: true, maxLength: 150 },
  { key: 'category', label: 'Category', type: 'select', options: LISTS.itemCategory, required: true },
  { key: 'unit', label: 'Unit', required: true, maxLength: 20 },
  { key: 'reorderLevel', label: 'Reorder level', type: 'number', required: true, min: 0 },
  { key: 'unitCost', label: 'Unit cost', type: 'money', min: 0 },
  { key: 'location', label: 'Store location', maxLength: 50 },
  { key: 'isMedicine', label: 'Medicine (received stock goes to the pharmacy)', type: 'checkbox' },
];

@Component({
  selector: 'app-inventory',
  imports: [MatTabsModule, MatButtonModule, MatIconModule, MatMenuModule, DataTable, PageHeader, CanDirective, RouterLink],
  template: `
    <app-page-header title="Inventory & purchasing">
      <a mat-stroked-button routerLink="/inventory/equipment"><mat-icon>precision_manufacturing</mat-icon>Equipment</a>
      <button mat-flat-button *appCan="P.inventory.write" (click)="newOrder()"><mat-icon>add_shopping_cart</mat-icon>New purchase order</button>
    </app-page-header>
    <mat-tab-group animationDuration="0">
      <mat-tab label="Purchase orders">
        <app-data-table [columns]="poColumns" [load]="loadOrders" [refresh]="refresh()" [rowClick]="openOrder" searchPlaceholder="Search orders" />
      </mat-tab>
      <mat-tab label="Items">
        <div class="tab-actions"><button mat-stroked-button *appCan="P.inventory.write" (click)="editItem()"><mat-icon>add</mat-icon>Add item</button></div>
        <app-data-table [columns]="itemColumns" [load]="loadItems" [refresh]="refresh()" searchPlaceholder="Search items">
          <ng-template #rowActions let-row>
            <button mat-icon-button [matMenuTriggerFor]="menu" aria-label="Actions"><mat-icon>more_vert</mat-icon></button>
            <mat-menu #menu="matMenu">
              <button mat-menu-item *appCan="P.inventory.write" (click)="issue(row)"><mat-icon>outbox</mat-icon>Issue to department</button>
              <button mat-menu-item *appCan="P.inventory.write" (click)="adjust(row)"><mat-icon>tune</mat-icon>Adjust stock</button>
              <button mat-menu-item (click)="movements(row)"><mat-icon>history</mat-icon>Stock movements</button>
              <button mat-menu-item (click)="viewItem(row)"><mat-icon>visibility</mat-icon>Details</button>
              <button mat-menu-item *appCan="P.inventory.write" (click)="editItem(row)"><mat-icon>edit</mat-icon>Edit</button>
              <button mat-menu-item class="danger" *appCan="P.inventory.write" (click)="deleteItem(row)"><mat-icon class="danger">delete</mat-icon>Delete</button>
            </mat-menu>
          </ng-template>
        </app-data-table>
      </mat-tab>
      <mat-tab label="Low stock">
        <app-data-table [columns]="itemColumns" [load]="loadLow" [refresh]="refresh()" [searchable]="false" emptyText="Every item is above its reorder level." />
      </mat-tab>
      <mat-tab label="Vendors">
        <div class="tab-actions"><button mat-stroked-button *appCan="P.inventory.write" (click)="editVendor()"><mat-icon>add</mat-icon>Add vendor</button></div>
        <app-data-table [columns]="vendorColumns" [load]="loadVendors" [refresh]="refresh()" searchPlaceholder="Search vendors">
          <ng-template #rowActions let-row>
            <button mat-icon-button *appCan="P.inventory.write" (click)="editVendor(row)" aria-label="Edit"><mat-icon>edit</mat-icon></button>
            <button mat-icon-button *appCan="P.inventory.write" (click)="deleteVendor(row)" aria-label="Delete"><mat-icon>delete</mat-icon></button>
          </ng-template>
        </app-data-table>
      </mat-tab>
      <mat-tab label="Goods receipts">
        <app-data-table [columns]="grnColumns" [load]="loadReceipts" [refresh]="refresh()" [rowClick]="viewReceipt" searchPlaceholder="Search receipts" />
      </mat-tab>
    </mat-tab-group>
  `,
})
export class InventoryPage {
  private readonly client = inject(InventoryClient);
  private readonly forms = inject(FormDialogService);
  private readonly notify = inject(NotifyService);
  private readonly lookups = inject(Lookups);
  private readonly router = inject(Router);
  private readonly dialogs = inject(DialogService);
  private readonly details = inject(DetailsDialogService);
  protected readonly P = P;
  protected readonly refresh = signal(0);
  protected readonly bump = () => this.refresh.update((n) => n + 1);

  protected readonly poColumns: Column<PurchaseOrderDto>[] = [
    { key: 'orderNumber', label: 'PO' }, { key: 'orderDate', label: 'Date', type: 'date' }, { key: 'vendorName', label: 'Vendor', sortable: false },
    { key: 'lineCount', label: 'Lines', sortable: false }, { key: 'totalAmount', label: 'Total', type: 'money', sortable: false }, { key: 'status', label: 'Status', type: 'status' },
  ];
  protected readonly itemColumns: Column<ItemDto>[] = [
    { key: 'code', label: 'Code' }, { key: 'name', label: 'Name' }, { key: 'category', label: 'Category' }, { key: 'unit', label: 'Unit' },
    { key: 'quantityOnHand', label: 'On hand', sortable: false }, { key: 'reorderLevel', label: 'Reorder at' }, { key: 'location', label: 'Location' },
  ];
  protected readonly vendorColumns: Column<VendorDto>[] = [
    { key: 'code', label: 'Code' }, { key: 'name', label: 'Name' }, { key: 'contactPerson', label: 'Contact' }, { key: 'phone', label: 'Phone' },
    { key: 'isActive', label: 'Status', type: 'status', value: (v) => (v.isActive ? 'Active' : 'Inactive'), sortable: false },
  ];
  protected readonly grnColumns: Column<GoodsReceiptDto>[] = [
    { key: 'receiptNumber', label: 'GRN' }, { key: 'receivedAt', label: 'Received', type: 'datetime' }, { key: 'orderNumber', label: 'PO', sortable: false },
    { key: 'vendorInvoiceNumber', label: 'Vendor invoice' }, { key: 'totalValue', label: 'Value', type: 'money' },
  ];

  protected readonly loadOrders = (q: ListQuery) => this.client.listPurchaseOrders(q);
  protected readonly loadItems = (q: ListQuery) => this.client.listItems(q);
  protected readonly loadLow = () => this.client.getLowStockItems();
  protected readonly loadVendors = (q: ListQuery) => this.client.listVendors(q);
  protected readonly loadReceipts = (q: ListQuery) => this.client.listGoodsReceipts(q);
  protected readonly openOrder = (o: PurchaseOrderDto) => void this.router.navigate(['/inventory/purchase-orders', o.id]);

  protected newOrder(): void {
    this.forms.open({
      title: 'New purchase order',
      fields: [
        { key: 'vendorId', label: 'Vendor', type: 'lookup', lookup: this.lookups.vendor, required: true, wide: true },
        { key: 'orderDate', label: 'Order date', type: 'date', required: true },
        { key: 'expectedDate', label: 'Expected delivery', type: 'date' },
        { key: 'notes', label: 'Notes', type: 'textarea', maxLength: 500 },
      ],
      value: { orderDate: today() },
      submit: (v) => this.client.createPurchaseOrder(v as never),
    }).subscribe((o) => { this.notify.success(`${o.orderNumber} created as a draft. Add lines, then submit.`); this.openOrder(o); });
  }

  protected readonly viewReceipt = (g: GoodsReceiptDto) => this.details.open<GoodsReceiptDto>({
    title: `Goods receipt ${g.receiptNumber}`,
    load: () => this.client.getGoodsReceiptById(g.id),
    fields: [
      { label: 'GRN', key: 'receiptNumber' }, { label: 'Purchase order', key: 'orderNumber' },
      { label: 'Received', key: 'receivedAt', type: 'datetime' }, { label: 'Vendor invoice', key: 'vendorInvoiceNumber' },
      { label: 'Value', key: 'totalValue', type: 'money' }, { label: 'Notes', key: 'notes' },
    ],
    table: {
      title: 'Purchase order lines',
      columns: [{ label: 'Item', key: 'itemName' }, { label: 'Ordered', key: 'quantity', type: 'number' }, { label: 'Received', key: 'quantityReceived', type: 'number' }, { label: 'Unit cost', key: 'unitCost', type: 'money' }],
      load: (r) => this.client.listPurchaseOrderLines(r.purchaseOrderId),
    },
  });

  protected viewItem(row: ItemDto): void {
    this.details.open<ItemDto>({
      title: row.name,
      load: () => this.client.getItemById(row.id),
      fields: [
        { label: 'Code', key: 'code' }, { label: 'Category', key: 'category' }, { label: 'Unit', key: 'unit' }, { label: 'On hand', key: 'quantityOnHand', type: 'number' },
        { label: 'Reorder at', key: 'reorderLevel', type: 'number' }, { label: 'Unit cost', key: 'unitCost', type: 'money' }, { label: 'Location', key: 'location' },
        { label: 'Medicine', key: 'isMedicine', type: 'bool' }, { label: 'Status', type: 'status', value: (i) => (i.isActive ? 'Active' : 'Inactive') },
      ],
      table: {
        title: 'Recent stock movements',
        columns: [{ label: 'When', key: 'createdAt', type: 'datetime' }, { label: 'Type', key: 'movementType' }, { label: 'Qty', key: 'quantity', type: 'number' }, { label: 'Balance', key: 'balanceAfter', type: 'number' }, { label: 'Reference', key: 'reference' }],
        load: (i) => this.client.listStockMovements(i.id),
      },
    });
  }

  protected deleteItem(row: ItemDto): void {
    this.dialogs.delete(`item ${row.name}`, () => this.client.deleteItem(row.id), 'Items with stock history may be refused; mark them inactive instead.').subscribe(() => this.bump());
  }

  protected deleteVendor(row: VendorDto): void {
    this.dialogs.delete(`vendor ${row.name}`, () => this.client.deleteVendor(row.id), 'Vendors with purchase orders may be refused; mark them inactive instead.').subscribe(() => this.bump());
  }

  protected editItem(row?: ItemDto): void {
    if (row) { this.client.getItemById(row.id).subscribe((fresh) => this.openItem(fresh)); return; }
    this.openItem();
  }

  protected editVendor(row?: VendorDto): void {
    if (row) { this.client.getVendorById(row.id).subscribe((fresh) => this.openVendor(fresh)); return; }
    this.openVendor();
  }

  private openItem(row?: ItemDto): void {
    this.forms.open({
      title: row ? 'Edit item' : 'Add item',
      fields: row ? [...ITEM_FIELDS, { key: 'isActive', label: 'Active', type: 'checkbox' }] : ITEM_FIELDS,
      value: row ? { ...row } : { category: 'Consumable', reorderLevel: 10 },
      submit: (v) => (row ? this.client.updateItem(row.id, v as never) : this.client.createItem(v as never)),
    }).subscribe(() => { this.notify.success('Item saved.'); this.bump(); });
  }

  private openVendor(row?: VendorDto): void {
    this.forms.open({
      title: row ? 'Edit vendor' : 'Add vendor',
      fields: row ? [...VENDOR_FIELDS, { key: 'isActive', label: 'Active', type: 'checkbox' }] : VENDOR_FIELDS,
      value: row ? { ...row } : { paymentTermsDays: 30 },
      submit: (v) => (row ? this.client.updateVendor(row.id, v as never) : this.client.createVendor(v as never)),
    }).subscribe(() => { this.notify.success('Vendor saved.'); this.bump(); });
  }

  protected issue(row: ItemDto): void {
    this.forms.open({
      title: `Issue ${row.name}`,
      fields: [
        { key: 'quantity', label: `Quantity (${row.unit})`, type: 'number', required: true, min: 0.01, max: row.quantityOnHand },
        { key: 'department', label: 'To department / ward', required: true, maxLength: 100 },
        { key: 'reference', label: 'Indent / reference', maxLength: 100 },
        { key: 'notes', label: 'Notes', type: 'textarea', maxLength: 500 },
      ],
      submit: (v) => this.client.issueStock(row.id, v as never),
    }).subscribe(() => { this.notify.success('Stock issued.'); this.bump(); });
  }

  protected adjust(row: ItemDto): void {
    this.forms.open({
      title: `Adjust ${row.name}`,
      fields: [
        { key: 'quantityChange', label: 'Change (negative to remove)', type: 'number', required: true },
        { key: 'reason', label: 'Reason', type: 'select', options: LISTS.adjustmentReason, required: true },
        { key: 'notes', label: 'Notes', type: 'textarea', maxLength: 500 },
      ],
      submit: (v) => this.client.adjustStock(row.id, v as never),
    }).subscribe(() => { this.notify.success('Stock adjusted.'); this.bump(); });
  }

  protected movements(row: ItemDto): void {
    void this.router.navigate(['/inventory/items', row.id, 'movements'], { queryParams: { name: row.name } });
  }
}

@Component({
  selector: 'app-purchase-order',
  imports: [MatButtonModule, MatIconModule, MatCardModule, FormsModule, RouterLink, PageHeader, StatusChip, CanDirective],
  template: `
    @if (order(); as o) {
      <app-page-header [title]="o.orderNumber" [subtitle]="o.vendorName + ' · ' + fmt(o.orderDate, 'date') + (o.expectedDate ? ' · expected ' + fmt(o.expectedDate, 'date') : '')">
        <app-status [value]="o.status" />
        @if (o.status === 'Draft') {
          <button mat-stroked-button *appCan="P.inventory.write" (click)="editOrder(o)"><mat-icon>edit</mat-icon>Edit details</button>
          <button mat-stroked-button *appCan="P.inventory.write" (click)="addLine(o)"><mat-icon>add</mat-icon>Add line</button>
          <button mat-flat-button *appCan="P.inventory.write" [disabled]="!lines().length" (click)="act(client.submitPurchaseOrder(o.id), 'Submitted for approval.')">Submit</button>
        }
        @if (o.status === 'Submitted') {
          <button mat-flat-button *appCan="P.inventory.approvePurchase" (click)="act(client.approvePurchaseOrder(o.id), 'Purchase order approved.')">Approve</button>
        }
        @if (o.status === 'Approved' || o.status === 'PartiallyReceived') {
          <button mat-flat-button *appCan="P.inventory.write" (click)="receiving.set(!receiving())"><mat-icon>local_shipping</mat-icon>Receive goods</button>
        }
        @if (o.status === 'Draft' || o.status === 'Submitted' || o.status === 'Approved') {
          <button mat-button class="danger" *appCan="P.inventory.write" (click)="cancel(o)">Cancel</button>
        }
        @if (o.status === 'Draft') {
          <button mat-button class="danger" *appCan="P.inventory.write" (click)="deleteOrder(o)"><mat-icon>delete</mat-icon>Delete draft</button>
        }
      </app-page-header>
      <table class="simple-table">
        <thead><tr><th>Item</th><th class="num">Ordered</th><th class="num">Received</th><th class="num">Unit cost</th><th class="num">GST %</th><th class="num">Line total</th>
          @if (receiving()) { <th class="num">Receive now</th><th>Batch</th><th>Expiry</th> } <th></th></tr></thead>
        <tbody>
          @for (l of lines(); track l.id) {
            <tr>
              <td>{{ l.itemName }} <small class="muted">{{ l.itemCode }}</small></td><td class="num">{{ l.quantity }}</td><td class="num">{{ l.quantityReceived }}</td>
              <td class="num">{{ fmt(l.unitCost, 'money') }}</td><td class="num">{{ l.taxPercent }}</td><td class="num">{{ fmt(l.lineTotal, 'money') }}</td>
              @if (receiving()) {
                <td class="num"><input class="qty" type="number" min="0" [max]="l.quantity - l.quantityReceived" [(ngModel)]="receive[l.id].quantity" [attr.aria-label]="'Receive ' + l.itemName" /></td>
                <td><input class="cell-input" [(ngModel)]="receive[l.id].batchNumber" placeholder="Batch" aria-label="Batch number" /></td>
                <td><input class="cell-input" type="date" [(ngModel)]="receive[l.id].expiryDate" aria-label="Expiry date" /></td>
              }
              <td class="row-actions">@if (o.status === 'Draft') {
                <button mat-icon-button *appCan="P.inventory.write" (click)="editLine(o, l)" aria-label="Edit line"><mat-icon>edit</mat-icon></button>
                <button mat-icon-button *appCan="P.inventory.write" (click)="removeLine(o, l)" aria-label="Remove line"><mat-icon>delete</mat-icon></button>
              }</td>
            </tr>
          } @empty { <tr><td colspan="7" class="empty">No lines yet.</td></tr> }
        </tbody>
        <tfoot><tr><th colspan="5">Total</th><th class="num">{{ fmt(o.totalAmount, 'money') }}</th></tr></tfoot>
      </table>
      @if (receiving()) {
        <div class="filter-row">
          <input class="cell-input" [(ngModel)]="vendorInvoice" placeholder="Vendor invoice number" aria-label="Vendor invoice number" />
          <button mat-flat-button (click)="receiveGoods(o)"><mat-icon>done</mat-icon>Record goods receipt</button>
        </div>
        <p class="muted">Medicines need a batch number and expiry date; they are added to pharmacy stock automatically.</p>
      }
      <p><a routerLink="/inventory">Back to inventory</a></p>
    }
  `,
})
export class PurchaseOrderPage implements OnInit {
  protected readonly client = inject(InventoryClient);
  private readonly forms = inject(FormDialogService);
  private readonly dialogs = inject(DialogService);
  private readonly notify = inject(NotifyService);
  private readonly lookups = inject(Lookups);
  private readonly router = inject(Router);
  readonly id = input.required<string>();
  protected readonly P = P;
  protected readonly fmt = formatValue;
  protected readonly order = signal<PurchaseOrderDto | null>(null);
  protected readonly lines = signal<PurchaseOrderLineDto[]>([]);
  protected readonly receiving = signal(false);
  protected receive: Record<string, { quantity: number; batchNumber: string; expiryDate: string }> = {};
  protected vendorInvoice = '';

  ngOnInit(): void {
    this.reload();
  }

  private reload(): void {
    forkJoin([this.client.getPurchaseOrderById(this.id()), this.client.listPurchaseOrderLines(this.id())]).subscribe(([o, lines]) => {
      this.order.set(o);
      this.lines.set(lines);
      this.receive = Object.fromEntries(lines.map((l) => [l.id, { quantity: Math.max(0, l.quantity - l.quantityReceived), batchNumber: '', expiryDate: '' }]));
    });
  }

  protected act(call: Observable<unknown>, message: string): void {
    call.subscribe({ next: () => { this.notify.success(message); this.reload(); }, error: (e: ApiProblem) => this.notify.error(e.message) });
  }

  protected addLine(o: PurchaseOrderDto): void {
    this.forms.open({
      title: 'Add line',
      fields: [
        { key: 'itemId', label: 'Item', type: 'lookup', lookup: this.lookups.item, required: true, wide: true },
        { key: 'quantity', label: 'Quantity', type: 'number', required: true, min: 0.01 },
        { key: 'unitCost', label: 'Unit cost', type: 'money', required: true, min: 0 },
        { key: 'taxPercent', label: 'GST %', type: 'number', required: true, min: 0, max: 100 },
      ],
      value: { taxPercent: 12 },
      submit: (v) => this.client.createPurchaseOrderLine(o.id, v as never),
    }).subscribe(() => this.reload());
  }

  protected editOrder(o: PurchaseOrderDto): void {
    this.client.getPurchaseOrderById(o.id).subscribe((fresh) => this.forms.open({
      title: `Edit ${fresh.orderNumber}`,
      fields: [
        { key: 'vendorId', label: 'Vendor', type: 'lookup', lookup: this.lookups.vendor, lookupLabel: fresh.vendorName, required: true, wide: true },
        { key: 'orderDate', label: 'Order date', type: 'date', required: true },
        { key: 'expectedDate', label: 'Expected delivery', type: 'date' },
        { key: 'notes', label: 'Notes', type: 'textarea', maxLength: 500 },
      ],
      value: { ...fresh },
      submit: (v) => this.client.updatePurchaseOrder(o.id, v as never),
    }).subscribe(() => { this.notify.success('Purchase order updated.'); this.reload(); }));
  }

  protected deleteOrder(o: PurchaseOrderDto): void {
    this.dialogs.delete(`draft ${o.orderNumber}`, () => this.client.deletePurchaseOrder(o.id)).subscribe(() => void this.router.navigate(['/inventory']));
  }

  protected editLine(o: PurchaseOrderDto, l: PurchaseOrderLineDto): void {
    this.client.getPurchaseOrderLineById(o.id, l.id).subscribe((fresh) => this.forms.open({
      title: `Edit line: ${fresh.itemName}`,
      fields: [
        { key: 'itemId', label: 'Item', type: 'lookup', lookup: this.lookups.item, lookupLabel: fresh.itemName, required: true, wide: true },
        { key: 'quantity', label: 'Quantity', type: 'number', required: true, min: 0.01 },
        { key: 'unitCost', label: 'Unit cost', type: 'money', required: true, min: 0 },
        { key: 'taxPercent', label: 'GST %', type: 'number', required: true, min: 0, max: 100 },
      ],
      value: { ...fresh },
      submit: (v) => this.client.updatePurchaseOrderLine(o.id, l.id, v as never),
    }).subscribe(() => { this.notify.success('Line updated.'); this.reload(); }));
  }

  protected removeLine(o: PurchaseOrderDto, l: PurchaseOrderLineDto): void {
    this.act(this.client.deletePurchaseOrderLine(o.id, l.id), 'Line removed.');
  }

  protected cancel(o: PurchaseOrderDto): void {
    this.dialogs.confirm({ title: 'Cancel purchase order?', message: o.orderNumber, confirmText: 'Cancel order', danger: true })
      .subscribe((ok) => ok && this.act(this.client.cancelPurchaseOrder(o.id), 'Purchase order cancelled.'));
  }

  protected receiveGoods(o: PurchaseOrderDto): void {
    const lines = Object.entries(this.receive)
      .filter(([, r]) => Number(r.quantity) > 0)
      .map(([lineId, r]) => ({ lineId, quantity: Number(r.quantity), batchNumber: r.batchNumber.trim() || null, expiryDate: r.expiryDate || null }));
    if (!lines.length) { this.notify.error('Enter a quantity for at least one line.'); return; }
    this.client.receiveGoods(o.id, { vendorInvoiceNumber: this.vendorInvoice.trim() || null, notes: null, lines }).subscribe({
      next: (g) => { this.notify.success(`Goods receipt ${g.receiptNumber} recorded.`); this.receiving.set(false); this.reload(); },
      error: (e: ApiProblem) => this.notify.error(e.errors.map((x) => x.message).join(' ') || e.message),
    });
  }
}

@Component({
  selector: 'app-stock-movements',
  imports: [DataTable, PageHeader, RouterLink],
  template: `
    <app-page-header [title]="'Stock movements: ' + (name() ?? '')" />
    <app-data-table [columns]="columns" [load]="load" [rowClick]="view" [searchable]="false" emptyText="No movements yet." />
    <p><a routerLink="/inventory">Back to inventory</a></p>
  `,
})
export class StockMovementsPage {
  private readonly client = inject(InventoryClient);
  readonly id = input.required<string>();
  readonly name = input<string>();
  protected readonly columns: Column<StockMovementDto>[] = [
    { key: 'createdAt', label: 'When', type: 'datetime', value: (m) => (m as unknown as { createdAt: string }).createdAt },
    { key: 'movementType', label: 'Type' }, { key: 'quantity', label: 'Qty' }, { key: 'balanceAfter', label: 'Balance' },
    { key: 'department', label: 'Department' }, { key: 'reference', label: 'Reference' }, { key: 'notes', label: 'Notes' },
  ];
  protected readonly load = () => this.client.listStockMovements(this.id());
  private readonly details = inject(DetailsDialogService);
  protected readonly view = (m: StockMovementDto) => this.details.open<StockMovementDto>({
    title: 'Stock movement',
    load: () => this.client.getStockMovementById(this.id(), m.id),
    fields: [
      { label: 'When', key: 'createdAt', type: 'datetime' }, { label: 'Type', key: 'movementType' }, { label: 'Quantity', key: 'quantity', type: 'number' },
      { label: 'Balance after', key: 'balanceAfter', type: 'number' }, { label: 'Department', key: 'department' }, { label: 'Reference', key: 'reference' }, { label: 'Notes', key: 'notes' },
    ],
  }, '560px');
}
