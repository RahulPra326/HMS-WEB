import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatTabsModule } from '@angular/material/tabs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { forkJoin, switchMap } from 'rxjs';
import { PharmacyClient } from '../../api/clients/pharmacy.client';
import { DispenseDto, DispenseItemDto, MedicineBatchDto, MedicineDto, PendingPrescriptionDto } from '../../api/models/pharmacy';
import { Column, DataTable, ListQuery } from '../../shared/data-table';
import { Field, FormDialogService, Option } from '../../shared/form-dialog';
import { CanDirective, PageHeader, StatusChip, formatValue } from '../../shared/ui';
import { NotifyService } from '../../shared/notify.service';
import { DialogService } from '../../shared/dialogs';
import { DetailsDialogService } from '../../shared/details-dialog';
import { LISTS, Lookups } from '../../shared/lookups';
import { MasterList, medicineCategorySource } from '../../shared/master-list';
import { P } from '../../core/auth/permissions';
import { ApiProblem } from '../../api/api-types';

const medicineFields = (categories: Option[]): Field[] => [
  { key: 'code', label: 'Code', required: true, maxLength: 30 },
  { key: 'name', label: 'Brand name', required: true, maxLength: 150 },
  { key: 'genericName', label: 'Generic name', maxLength: 150 },
  { key: 'manufacturer', label: 'Manufacturer', maxLength: 150 },
  { key: 'form', label: 'Form', type: 'select', options: LISTS.medicineForm, required: true },
  { key: 'strength', label: 'Strength (e.g. 500 mg)', maxLength: 50 },
  { key: 'unit', label: 'Unit (e.g. strip, bottle)', required: true, maxLength: 20 },
  { key: 'category', label: 'Category', type: 'select', options: categories },
  { key: 'unitPrice', label: 'Selling price per unit', type: 'money', required: true, min: 0 },
  { key: 'taxPercent', label: 'GST %', type: 'number', required: true, min: 0, max: 100 },
  { key: 'reorderLevel', label: 'Reorder level', type: 'number', required: true, min: 0 },
  { key: 'requiresPrescription', label: 'Prescription only', type: 'checkbox' },
];

@Component({
  selector: 'app-pharmacy',
  imports: [MatTabsModule, MatButtonModule, MatIconModule, RouterLink, DataTable, PageHeader, CanDirective, MasterList],
  template: `
    <app-page-header title="Pharmacy">
      <a mat-flat-button *appCan="P.pharmacy.dispense" routerLink="/pharmacy/dispense"><mat-icon>point_of_sale</mat-icon>Counter sale</a>
      <button mat-stroked-button *appCan="P.pharmacy.write" (click)="editMedicine()"><mat-icon>add</mat-icon>Add medicine</button>
    </app-page-header>
    <mat-tab-group animationDuration="0">
      <mat-tab label="Prescriptions to dispense">
        <app-data-table [columns]="rxColumns" [load]="loadRx" [refresh]="refresh()" [rowClick]="dispenseRx" searchPlaceholder="Search by patient" emptyText="Nothing waiting." />
      </mat-tab>
      <mat-tab label="Medicines">
        <app-data-table [columns]="medicineColumns" [load]="loadMedicines" [refresh]="refresh()" [rowClick]="openMedicine" searchPlaceholder="Search medicines" />
      </mat-tab>
      <mat-tab label="Low stock">
        <app-data-table [columns]="medicineColumns" [load]="loadLow" [refresh]="refresh()" [rowClick]="openMedicine" [searchable]="false" emptyText="Every medicine is above its reorder level." />
      </mat-tab>
      <mat-tab label="Expiring in 90 days">
        <app-data-table [columns]="batchColumns" [load]="loadExpiring" [refresh]="refresh()" [searchable]="false" emptyText="No batches expiring soon." />
      </mat-tab>
      <mat-tab label="Dispense history">
        <app-data-table [columns]="dispenseColumns" [load]="loadDispenses" [refresh]="refresh()" [rowClick]="viewDispense" searchPlaceholder="Search by number or patient" />
      </mat-tab>
      <mat-tab label="Categories"><ng-template matTabContent><app-master-list [source]="categories" /></ng-template></mat-tab>
    </mat-tab-group>
  `,
})
export class PharmacyPage {
  private readonly client = inject(PharmacyClient);
  private readonly lookups = inject(Lookups);
  protected readonly categories = medicineCategorySource(this.client);
  private readonly forms = inject(FormDialogService);
  private readonly notify = inject(NotifyService);
  private readonly router = inject(Router);
  protected readonly P = P;
  protected readonly refresh = signal(0);

  protected readonly rxColumns: Column<PendingPrescriptionDto>[] = [
    { key: 'createdAt', label: 'Received', type: 'datetime', value: (r) => (r as unknown as { createdAt: string }).createdAt },
    { key: 'patientName', label: 'Patient' }, { key: 'itemCount', label: 'Items' }, { key: 'status', label: 'Status', type: 'status' },
  ];
  protected readonly medicineColumns: Column<MedicineDto>[] = [
    { key: 'code', label: 'Code' }, { key: 'name', label: 'Name' }, { key: 'strength', label: 'Strength' }, { key: 'form', label: 'Form' },
    { key: 'quantityOnHand', label: 'In stock', sortable: false }, { key: 'reorderLevel', label: 'Reorder at' },
    { key: 'unitPrice', label: 'Price', type: 'money' }, { key: 'nearestExpiry', label: 'Nearest expiry', type: 'date', sortable: false },
  ];
  protected readonly batchColumns: Column<MedicineBatchDto>[] = [
    { key: 'batchNumber', label: 'Batch' }, { key: 'expiryDate', label: 'Expiry', type: 'date' }, { key: 'quantityAvailable', label: 'Available' },
    { key: 'source', label: 'Source' }, { key: 'isExpired', label: 'Status', type: 'status', value: (b) => (b.isExpired ? 'Expired' : 'Active') },
  ];
  protected readonly dispenseColumns: Column<DispenseDto>[] = [
    { key: 'dispenseNumber', label: 'No.' }, { key: 'dispensedAt', label: 'Date', type: 'datetime' }, { key: 'saleType', label: 'Type' },
    { key: 'patientName', label: 'Patient' }, { key: 'totalAmount', label: 'Total', type: 'money' },
  ];

  protected readonly loadRx = (q: ListQuery) => this.client.listPendingPrescriptions({ ...q, status: 'Pending' });
  protected readonly loadMedicines = (q: ListQuery) => this.client.listMedicines(q);
  protected readonly loadLow = () => this.client.getLowStockMedicines();
  protected readonly loadExpiring = () => this.client.getExpiringBatches({ withinDays: 90 });
  protected readonly loadDispenses = (q: ListQuery) => this.client.listDispenses(q);
  private readonly details = inject(DetailsDialogService);
  protected readonly viewDispense = (d: DispenseDto) => this.details.open<DispenseDto>({
    title: `Dispense ${d.dispenseNumber}`,
    load: () => this.client.getDispenseById(d.id),
    fields: [
      { label: 'Number', key: 'dispenseNumber' }, { label: 'Type', key: 'saleType' }, { label: 'Patient', key: 'patientName' }, { label: 'When', key: 'dispensedAt', type: 'datetime' },
      { label: 'Sub-total', key: 'subTotal', type: 'money' }, { label: 'GST', key: 'taxAmount', type: 'money' }, { label: 'Total', key: 'totalAmount', type: 'money' }, { label: 'Notes', key: 'notes' },
    ],
    table: {
      title: 'Items',
      columns: [{ label: 'Medicine', key: 'medicineName' }, { label: 'Batch', key: 'batchNumber' }, { label: 'Qty', key: 'quantity', type: 'number' }, { label: 'Rate', key: 'unitPrice', type: 'money' }, { label: 'GST %', key: 'taxPercent', type: 'number' }, { label: 'Total', key: 'lineTotal', type: 'money' }],
      load: (r) => this.client.listDispenseItems(r.id),
      open: (i: DispenseItemDto) => this.details.open<DispenseItemDto>({
        title: i.medicineName,
        load: () => this.client.getDispenseItemById(d.id, i.id),
        fields: [
          { label: 'Medicine', key: 'medicineName' }, { label: 'Batch', key: 'batchNumber' }, { label: 'Quantity', key: 'quantity', type: 'number' },
          { label: 'Rate', key: 'unitPrice', type: 'money' }, { label: 'GST %', key: 'taxPercent', type: 'number' }, { label: 'Total', key: 'lineTotal', type: 'money' },
        ],
      }, '520px'),
    },
  });
  protected readonly openMedicine = (m: MedicineDto) => void this.router.navigate(['/pharmacy/medicines', m.id]);
  protected readonly dispenseRx = (r: PendingPrescriptionDto) => void this.router.navigate(['/pharmacy/dispense'], { queryParams: { prescription: r.id } });

  protected editMedicine(): void {
    this.lookups.medicineCategories().pipe(switchMap((categories) =>
      this.forms.open({ title: 'Add medicine', fields: medicineFields(categories), value: { taxPercent: 12, reorderLevel: 20, requiresPrescription: true, form: 'Tablet' },
        submit: (v) => this.client.createMedicine(v as never) }, '820px')))
      .subscribe((m) => { this.notify.success(`${m.name} added. Add a batch to put it in stock.`); this.openMedicine(m); });
  }
}

@Component({
  selector: 'app-medicine',
  imports: [MatButtonModule, MatIconModule, MatCardModule, DataTable, PageHeader, CanDirective],
  template: `
    @if (medicine(); as m) {
      <app-page-header [title]="m.name + (m.strength ? ' ' + m.strength : '')" [subtitle]="m.code + ' · ' + m.form + ' · ' + (m.genericName ?? '')">
        <button mat-stroked-button *appCan="P.pharmacy.write" (click)="edit(m)"><mat-icon>edit</mat-icon>Edit</button>
        <button mat-stroked-button *appCan="P.pharmacy.write" (click)="adjust(m)"><mat-icon>tune</mat-icon>Adjust stock</button>
        <button mat-flat-button *appCan="P.pharmacy.write" (click)="addBatch(m)"><mat-icon>add</mat-icon>Receive batch</button>
        <button mat-button class="danger" *appCan="P.pharmacy.write" (click)="remove(m)"><mat-icon>delete</mat-icon>Delete</button>
      </app-page-header>
      <mat-card class="detail-card">
        <dl class="details compact">
          <dt>In stock</dt><dd>{{ m.quantityOnHand }} {{ m.unit }}</dd><dt>Reorder level</dt><dd>{{ m.reorderLevel }}</dd>
          <dt>Price</dt><dd>{{ fmt(m.unitPrice, 'money') }} + {{ m.taxPercent }}% GST</dd><dt>Prescription only</dt><dd>{{ m.requiresPrescription ? 'Yes' : 'No' }}</dd>
        </dl>
      </mat-card>
      <h2 class="section-title">Batches (dispensed first-expiry-first-out)</h2>
      <app-data-table [columns]="batchColumns" [load]="loadBatches" [refresh]="refresh()" [rowClick]="viewBatch" [searchable]="false" />
    }
  `,
})
export class MedicinePage implements OnInit {
  private readonly client = inject(PharmacyClient);
  private readonly lookups = inject(Lookups);
  private readonly forms = inject(FormDialogService);
  private readonly notify = inject(NotifyService);
  readonly id = input.required<string>();
  protected readonly P = P;
  protected readonly fmt = formatValue;
  protected readonly medicine = signal<MedicineDto | null>(null);
  protected readonly refresh = signal(0);
  private batches: MedicineBatchDto[] = [];
  protected readonly batchColumns: Column<MedicineBatchDto>[] = [
    { key: 'batchNumber', label: 'Batch' }, { key: 'expiryDate', label: 'Expiry', type: 'date' }, { key: 'quantityReceived', label: 'Received' },
    { key: 'quantityAvailable', label: 'Available' }, { key: 'unitCost', label: 'Cost', type: 'money' }, { key: 'source', label: 'Source' },
    { key: 'isExpired', label: 'Status', type: 'status', value: (b) => (b.isExpired ? 'Expired' : 'Active') },
  ];
  protected readonly loadBatches = () => this.client.listMedicineBatches(this.id());
  private readonly details = inject(DetailsDialogService);
  private readonly dialogs = inject(DialogService);
  private readonly router = inject(Router);
  protected readonly viewBatch = (b: MedicineBatchDto) => this.details.open<MedicineBatchDto>({
    title: `Batch ${b.batchNumber}`,
    load: () => this.client.getMedicineBatchById(this.id(), b.id),
    fields: [
      { label: 'Batch', key: 'batchNumber' }, { label: 'Expiry', key: 'expiryDate', type: 'date' }, { label: 'Received', key: 'receivedDate', type: 'date' },
      { label: 'Source', key: 'source' }, { label: 'Qty received', key: 'quantityReceived', type: 'number' }, { label: 'Qty available', key: 'quantityAvailable', type: 'number' },
      { label: 'Unit cost', key: 'unitCost', type: 'money' }, { label: 'Status', type: 'status', value: (x) => (x.isExpired ? 'Expired' : 'Active') },
    ],
  }, '560px');

  protected remove(m: MedicineDto): void {
    this.dialogs.delete(`${m.name}`, () => this.client.deleteMedicine(m.id), 'Medicines with stock or dispensing history may be refused; mark them inactive instead.')
      .subscribe(() => void this.router.navigate(['/pharmacy']));
  }

  ngOnInit(): void {
    this.reload();
  }

  private reload(): void {
    this.client.getMedicineById(this.id()).subscribe((m) => this.medicine.set(m));
    this.client.listMedicineBatches(this.id()).subscribe((b) => (this.batches = b));
    this.refresh.update((n) => n + 1);
  }

  protected edit(current: MedicineDto): void {
    forkJoin([this.client.getMedicineById(current.id), this.lookups.medicineCategories(current.category)]).subscribe(([m, categories]) => this.forms.open({ title: 'Edit medicine', fields: [...medicineFields(categories), { key: 'isActive', label: 'Active', type: 'checkbox' }], value: { ...m },
      submit: (v) => this.client.updateMedicine(m.id, v as never) }, '820px').subscribe(() => { this.notify.success('Saved.'); this.reload(); }));
  }

  protected addBatch(m: MedicineDto): void {
    this.forms.open({
      title: `Receive batch of ${m.name}`,
      fields: [
        { key: 'batchNumber', label: 'Batch number', required: true, maxLength: 50 },
        { key: 'expiryDate', label: 'Expiry date', type: 'date', required: true },
        { key: 'quantityReceived', label: 'Quantity', type: 'number', required: true, min: 1 },
        { key: 'unitCost', label: 'Cost per unit', type: 'money', min: 0 },
      ],
      submit: (v) => this.client.createMedicineBatch(m.id, v as never),
    }).subscribe(() => { this.notify.success('Batch added to stock.'); this.reload(); });
  }

  protected adjust(m: MedicineDto): void {
    const options: Option[] = this.batches.map((b) => ({ value: b.id, label: `${b.batchNumber} · exp ${formatValue(b.expiryDate, 'date')} · ${b.quantityAvailable} left` }));
    this.forms.open({
      title: `Adjust stock of ${m.name}`,
      fields: [
        { key: 'batchId', label: 'Batch', type: 'select', options, required: true, wide: true },
        { key: 'quantityChange', label: 'Change (negative to remove)', type: 'number', required: true },
        { key: 'reason', label: 'Reason', type: 'select', options: LISTS.adjustmentReason, required: true },
        { key: 'notes', label: 'Notes', type: 'textarea', maxLength: 500 },
      ],
      submit: (v) => this.client.adjustMedicineStock(m.id, v as never),
    }).subscribe(() => { this.notify.success('Stock adjusted.'); this.reload(); });
  }
}

interface CartLine { medicineId: string; name: string; quantity: number; price: number; tax: number }

/** Dispense a prescription from OPD, or sell over the counter. Batches are picked by the server (FEFO). */
@Component({
  selector: 'app-dispense',
  imports: [FormsModule, MatButtonModule, MatIconModule, MatCardModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatAutocompleteModule, PageHeader],
  template: `
    <app-page-header [title]="prescription() ? 'Dispense prescription' : 'Counter sale'" [subtitle]="prescription()?.patientName" />
    <mat-card class="detail-card">
      @if (!prescription()) {
        <div class="form-grid">
          <mat-form-field><mat-label>Sale type</mat-label>
            <mat-select [(ngModel)]="saleType">@for (s of saleTypes; track s) { <mat-option [value]="s">{{ s }}</mat-option> }</mat-select>
          </mat-form-field>
          <mat-form-field><mat-label>Customer name (optional)</mat-label><input matInput [(ngModel)]="patientName" maxlength="150" /></mat-form-field>
        </div>
      }
      <div class="filter-row">
        <mat-form-field class="grow">
          <mat-label>Add medicine</mat-label>
          <input matInput [matAutocomplete]="auto" [ngModel]="term()" (ngModelChange)="search($event)" autocomplete="off" />
          <mat-autocomplete #auto="matAutocomplete" (optionSelected)="add($event.option.value)">
            @for (m of results(); track m.id) { <mat-option [value]="m">{{ m.name }} {{ m.strength }} · {{ m.form }} · stock {{ m.quantityOnHand }}</mat-option> }
          </mat-autocomplete>
        </mat-form-field>
      </div>
      <table class="simple-table">
        <thead><tr><th>Medicine</th><th class="num">Qty</th><th class="num">Price</th><th class="num">GST %</th><th class="num">Line total</th><th></th></tr></thead>
        <tbody>
          @for (l of lines(); track l.medicineId; let i = $index) {
            <tr>
              <td>{{ l.name }}</td>
              <td class="num"><input class="qty" type="number" min="1" [ngModel]="l.quantity" (ngModelChange)="setQty(i, $event)" [attr.aria-label]="'Quantity of ' + l.name" /></td>
              <td class="num">{{ fmt(l.price, 'money') }}</td><td class="num">{{ l.tax }}</td>
              <td class="num">{{ fmt(l.quantity * l.price * (1 + l.tax / 100), 'money') }}</td>
              <td><button mat-icon-button (click)="remove(i)" aria-label="Remove"><mat-icon>close</mat-icon></button></td>
            </tr>
          } @empty { <tr><td colspan="6" class="empty">No medicines added.</td></tr> }
        </tbody>
        <tfoot><tr><th colspan="4">Estimated total (final amount is calculated by the server)</th><th class="num">{{ fmt(total(), 'money') }}</th><th></th></tr></tfoot>
      </table>
      @if (error()) { <p class="form-error" role="alert">{{ error() }}</p> }
      <div class="form-actions"><button mat-flat-button [disabled]="!lines().length || busy()" (click)="dispense()"><mat-icon>done_all</mat-icon>Dispense</button></div>
    </mat-card>
  `,
})
export class DispensePage implements OnInit {
  private readonly client = inject(PharmacyClient);
  private readonly notify = inject(NotifyService);
  private readonly router = inject(Router);
  readonly prescriptionId = input<string>(undefined, { alias: 'prescription' });
  protected readonly fmt = formatValue;
  protected readonly saleTypes = LISTS.saleType.filter((s) => s !== 'Prescription');
  protected readonly prescription = signal<PendingPrescriptionDto | null>(null);
  protected readonly lines = signal<CartLine[]>([]);
  protected readonly term = signal('');
  protected readonly results = signal<MedicineDto[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected saleType = 'CounterSale';
  protected patientName = '';
  protected readonly total = computed(() => this.lines().reduce((s, l) => s + l.quantity * l.price * (1 + l.tax / 100), 0));

  ngOnInit(): void {
    const id = this.prescriptionId();
    if (!id) return;
    this.client.getPendingPrescriptionById(id).subscribe((rx) => {
      this.prescription.set(rx);
      const items = parseItems(rx.itemsJson);
      for (const item of items) {
        this.client.getMedicineById(item.medicineId).subscribe((m) =>
          this.lines.update((l) => [...l, { medicineId: m.id, name: `${m.name} ${m.strength ?? ''}`.trim(), quantity: Math.max(1, Math.ceil(item.quantity)), price: m.unitPrice, tax: m.taxPercent }]));
      }
    });
  }

  protected search(term: string): void {
    this.term.set(term);
    if (term.trim().length >= 2) this.client.listMedicines({ search: term.trim(), pageSize: 10, isActive: true }).subscribe((r) => this.results.set(r.items));
  }

  protected add(m: MedicineDto): void {
    this.term.set('');
    if (this.lines().some((l) => l.medicineId === m.id)) return;
    this.lines.update((l) => [...l, { medicineId: m.id, name: `${m.name} ${m.strength ?? ''}`.trim(), quantity: 1, price: m.unitPrice, tax: m.taxPercent }]);
  }

  protected setQty(i: number, q: number): void {
    this.lines.update((l) => l.map((x, j) => (j === i ? { ...x, quantity: Math.max(1, Number(q) || 1) } : x)));
  }

  protected remove(i: number): void {
    this.lines.update((l) => l.filter((_, j) => j !== i));
  }

  protected dispense(): void {
    const rx = this.prescription();
    this.busy.set(true);
    this.error.set(null);
    this.client.dispenseMedicines({
      saleType: rx ? 'Prescription' : this.saleType,
      prescriptionId: rx?.id ?? null,
      admissionId: null,
      patientId: rx?.patientId ?? null,
      patientName: rx?.patientName ?? (this.patientName.trim() || null),
      notes: null,
      items: this.lines().map((l) => ({ medicineId: l.medicineId, quantity: l.quantity })),
    }).subscribe({
      next: (d) => { this.notify.success(`Dispensed ${d.dispenseNumber}: ${formatValue(d.totalAmount, 'money')}.`); void this.router.navigate(['/pharmacy']); },
      error: (e: ApiProblem) => { this.busy.set(false); this.error.set(e.message); },
    });
  }
}

function parseItems(json: string): { medicineId: string; quantity: number }[] {
  try {
    const parsed = JSON.parse(json) as Record<string, unknown>[];
    return parsed.map((x) => ({
      medicineId: String(x['medicineId'] ?? x['MedicineId'] ?? ''),
      quantity: Number(x['quantity'] ?? x['Quantity'] ?? 1),
    })).filter((x) => x.medicineId);
  } catch {
    return [];
  }
}
