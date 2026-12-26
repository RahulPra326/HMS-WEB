import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { InventoryClient } from '../../api/clients/inventory.client';
import { EquipmentDto, EquipmentMaintenanceDto } from '../../api/models/inventory';
import { P } from '../../core/auth/permissions';
import { Column, DataTable, ListQuery } from '../../shared/data-table';
import { DialogService } from '../../shared/dialogs';
import { Field, FormDialogService } from '../../shared/form-dialog';
import { LISTS, Lookups } from '../../shared/lookups';
import { NotifyService } from '../../shared/notify.service';
import { CanDirective, PageHeader, StatusChip, addDays, formatValue, today } from '../../shared/ui';

function equipmentFields(lookups: Lookups, vendorName?: string | null): Field[] {
  return [
    { key: 'assetTag', label: 'Asset tag', required: true, maxLength: 30 },
    { key: 'name', label: 'Name', required: true, maxLength: 200 },
    { key: 'category', label: 'Category (e.g. Imaging)', maxLength: 100 },
    { key: 'status', label: 'Status', type: 'select', options: LISTS.equipmentStatus, required: true },
    { key: 'manufacturer', label: 'Manufacturer', maxLength: 150 },
    { key: 'model', label: 'Model', maxLength: 100 },
    { key: 'serialNumber', label: 'Serial number', maxLength: 100 },
    { key: 'departmentName', label: 'Department', maxLength: 100 },
    { key: 'location', label: 'Location', maxLength: 100 },
    { key: 'vendorId', label: 'Vendor', type: 'lookup', lookup: lookups.vendor, lookupLabel: vendorName ?? undefined },
    { key: 'purchaseDate', label: 'Bought on', type: 'date' },
    { key: 'purchaseCost', label: 'Purchase cost', type: 'money', min: 0 },
    { key: 'warrantyUntil', label: 'Warranty until', type: 'date' },
    { key: 'maintenanceIntervalDays', label: 'Service every (days)', type: 'number', min: 1, max: 3650 },
    { key: 'notes', label: 'Notes', type: 'textarea', maxLength: 500 },
  ];
}

const MAINTENANCE_FIELDS: Field[] = [
  { key: 'maintenanceType', label: 'Type', type: 'select', options: LISTS.maintenanceType, required: true },
  { key: 'performedOn', label: 'Done on', type: 'date', required: true },
  { key: 'performedBy', label: 'Done by', required: true, maxLength: 150 },
  { key: 'outcome', label: 'Outcome', type: 'select', options: LISTS.maintenanceOutcome, required: true },
  { key: 'cost', label: 'Cost', type: 'money', min: 0 },
  { key: 'nextDueOn', label: 'Next service', type: 'date', hint: 'Leave blank to use the service interval' },
  { key: 'description', label: 'Work done', type: 'textarea', maxLength: 1000 },
];

/** Overdue, due within 30 days, or nothing. */
export function serviceState(e: Pick<EquipmentDto, 'nextServiceDue' | 'status'>, day = today()): string {
  if (e.status === 'Retired' || !e.nextServiceDue) return '-';
  if (e.nextServiceDue < day) return 'Overdue';
  return e.nextServiceDue <= addDays(day, 30) ? 'DueSoon' : 'Normal';
}

@Component({
  selector: 'app-equipment',
  imports: [DataTable, PageHeader, CanDirective, MatButtonModule, MatIconModule, MatFormFieldModule, MatSelectModule, FormsModule, RouterLink],
  template: `
    <app-page-header title="Equipment" subtitle="Assets and their servicing">
      <a mat-stroked-button routerLink="/inventory"><mat-icon>inventory_2</mat-icon>Inventory</a>
      <button mat-flat-button *appCan="P.inventory.write" (click)="add()"><mat-icon>add</mat-icon>Add equipment</button>
    </app-page-header>
    <app-data-table [columns]="columns" [load]="load" [refresh]="refresh()" [rowClick]="open" searchPlaceholder="Search by tag, name or serial number">
      <mat-form-field filters appearance="outline" subscriptSizing="dynamic"><mat-label>Status</mat-label>
        <mat-select [ngModel]="status()" (ngModelChange)="status.set($event); refresh.set(refresh() + 1)">
          <mat-option [value]="null">All</mat-option>
          @for (s of statuses; track s) { <mat-option [value]="s">{{ s }}</mat-option> }
        </mat-select>
      </mat-form-field>
    </app-data-table>
  `,
})
export class EquipmentPage {
  private readonly client = inject(InventoryClient);
  private readonly forms = inject(FormDialogService);
  private readonly lookups = inject(Lookups);
  private readonly notify = inject(NotifyService);
  private readonly router = inject(Router);
  protected readonly P = P;
  protected readonly statuses = LISTS.equipmentStatus;
  protected readonly refresh = signal(0);
  protected readonly status = signal<string | null>(null);

  protected readonly columns: Column<EquipmentDto>[] = [
    { key: 'assetTag', label: 'Tag' }, { key: 'name', label: 'Name' }, { key: 'category', label: 'Category' }, { key: 'departmentName', label: 'Department' }, { key: 'location', label: 'Location', sortable: false },
    { key: 'status', label: 'Status', type: 'status' }, { key: 'nextServiceDue', label: 'Next service', type: 'date' },
    { key: 'service', label: 'Service', type: 'status', value: (e) => serviceState(e), sortable: false },
  ];
  protected readonly load = (q: ListQuery) => this.client.listEquipmentAssets({ ...q, status: this.status() ?? undefined });
  protected readonly open = (e: EquipmentDto) => void this.router.navigate(['/inventory/equipment', e.id]);

  protected add(): void {
    this.forms.open({
      title: 'Add equipment', fields: equipmentFields(this.lookups), value: { status: 'Available', maintenanceIntervalDays: 180 },
      submit: (v) => this.client.createEquipment(v as never),
    }, '860px').subscribe((e) => { this.notify.success(`${e.name} added.`); this.open(e); });
  }
}

@Component({
  selector: 'app-equipment-detail',
  imports: [DataTable, PageHeader, StatusChip, CanDirective, MatButtonModule, MatIconModule, MatCardModule, RouterLink],
  template: `
    @if (equipment(); as e) {
      <app-page-header [title]="e.name" [subtitle]="e.assetTag + (e.serialNumber ? ' · S/N ' + e.serialNumber : '')">
        <app-status [value]="e.status" />
        <button mat-stroked-button *appCan="P.inventory.write" (click)="edit(e)"><mat-icon>edit</mat-icon>Edit</button>
        <button mat-flat-button *appCan="P.inventory.write" (click)="editService(e)"><mat-icon>build</mat-icon>Record service</button>
        <button mat-button class="danger" *appCan="P.inventory.write" (click)="remove(e)"><mat-icon>delete</mat-icon>Delete</button>
      </app-page-header>
      <mat-card class="detail-card">
        <dl class="details">@for (f of facts(e); track f[0]) { <dt>{{ f[0] }}</dt><dd>{{ f[1] }}</dd> }</dl>
      </mat-card>
      <h2 class="section-title">Service history</h2>
      <app-data-table [columns]="columns" [load]="load" [refresh]="refresh()" [searchable]="false" emptyText="No service recorded yet.">
        <ng-template #rowActions let-row>
          <button mat-icon-button *appCan="P.inventory.write" (click)="editService(e, row)" aria-label="Edit"><mat-icon>edit</mat-icon></button>
          <button mat-icon-button *appCan="P.inventory.write" (click)="removeService(row)" aria-label="Delete"><mat-icon>delete</mat-icon></button>
        </ng-template>
      </app-data-table>
      <p><a routerLink="/inventory/equipment">Back to equipment</a></p>
    }
  `,
})
export class EquipmentDetailPage implements OnInit {
  private readonly client = inject(InventoryClient);
  private readonly forms = inject(FormDialogService);
  private readonly dialogs = inject(DialogService);
  private readonly lookups = inject(Lookups);
  private readonly notify = inject(NotifyService);
  private readonly router = inject(Router);
  readonly id = input.required<string>();
  protected readonly P = P;
  protected readonly refresh = signal(0);
  protected readonly equipment = signal<EquipmentDto | null>(null);

  protected readonly columns: Column<EquipmentMaintenanceDto>[] = [
    { key: 'performedOn', label: 'Date', type: 'date' }, { key: 'maintenanceType', label: 'Type' }, { key: 'performedBy', label: 'Done by' }, { key: 'outcome', label: 'Outcome', type: 'status' },
    { key: 'cost', label: 'Cost', type: 'money' }, { key: 'nextDueOn', label: 'Next service', type: 'date' }, { key: 'description', label: 'Work done' },
  ];
  protected readonly load = () => this.client.listEquipmentMaintenances(this.id());

  ngOnInit(): void {
    this.reload();
  }

  protected facts(e: EquipmentDto): [string, string][] {
    return [
      ['Category', formatValue(e.category)], ['Manufacturer and model', [e.manufacturer, e.model].filter(Boolean).join(' ') || '-'], ['Department', formatValue(e.departmentName)], ['Location', formatValue(e.location)],
      ['Vendor', formatValue(e.vendorName)], ['Bought on', formatValue(e.purchaseDate, 'date')], ['Price', formatValue(e.purchaseCost, 'money')], ['Warranty until', formatValue(e.warrantyUntil, 'date')],
      ['Service every', e.maintenanceIntervalDays ? `${e.maintenanceIntervalDays} days` : '-'], ['Last service', formatValue(e.lastServicedOn, 'date')], ['Next service', formatValue(e.nextServiceDue, 'date')],
      ['Notes', formatValue(e.notes)],
    ];
  }

  private reload(): void {
    this.client.getEquipmentById(this.id()).subscribe((e) => this.equipment.set(e));
    this.refresh.update((n) => n + 1);
  }

  protected edit(e: EquipmentDto): void {
    this.client.getEquipmentById(e.id).subscribe((fresh) => this.forms.open({
      title: `Edit ${fresh.name}`, fields: equipmentFields(this.lookups, fresh.vendorName), value: { ...fresh },
      submit: (v) => this.client.updateEquipment(e.id, v as never),
    }, '860px').subscribe(() => { this.notify.success('Equipment saved.'); this.reload(); }));
  }

  protected remove(e: EquipmentDto): void {
    this.dialogs.delete(e.name, () => this.client.deleteEquipment(e.id), 'To keep its history, set the status to Retired instead.').subscribe(() => void this.router.navigate(['/inventory/equipment']));
  }

  protected editService(e: EquipmentDto, row?: EquipmentMaintenanceDto): void {
    if (row) { this.client.getEquipmentMaintenanceById(e.id, row.id).subscribe((fresh) => this.openService(e, fresh)); return; }
    this.openService(e);
  }

  private openService(e: EquipmentDto, row?: EquipmentMaintenanceDto): void {
    this.forms.open({
      title: row ? 'Edit service record' : `Record service of ${e.name}`, fields: MAINTENANCE_FIELDS,
      value: row ? { ...row } : { maintenanceType: 'Preventive', performedOn: today(), outcome: 'Working' },
      submit: (v) => (row ? this.client.updateEquipmentMaintenance(e.id, row.id, v as never) : this.client.createEquipmentMaintenance(e.id, v as never)),
    }).subscribe(() => { this.notify.success('Service record saved.'); this.reload(); });
  }

  protected removeService(row: EquipmentMaintenanceDto): void {
    this.dialogs.delete('this service record', () => this.client.deleteEquipmentMaintenance(this.id(), row.id)).subscribe(() => this.reload());
  }
}
