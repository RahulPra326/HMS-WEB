import { Component, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Observable } from 'rxjs';
import { PagedResult } from '../api/api-types';
import { DoctorClient } from '../api/clients/doctor.client';
import { PharmacyClient } from '../api/clients/pharmacy.client';
import { P } from '../core/auth/permissions';
import { Column, DataTable, ListQuery } from './data-table';
import { DialogService } from './dialogs';
import { Field, FormDialogService } from './form-dialog';
import { NotifyService } from './notify.service';
import { CanDirective } from './ui';

export interface MasterItem {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
}

/** What {@link MasterList} needs to maintain one kind of list. */
export interface MasterListSource<T extends MasterItem = MasterItem> {
  /** Singular, lower case: "specialization". */
  noun: string;
  writePermission: string;
  usedLabel: string;
  used: (row: T) => number;
  list: (q: ListQuery) => Observable<PagedResult<T>>;
  get: (id: string) => Observable<T>;
  create: (body: never) => Observable<T>;
  update: (id: string, body: never) => Observable<T>;
  remove: (id: string) => Observable<void>;
}

const FIELDS: Field[] = [
  { key: 'name', label: 'Name', required: true, maxLength: 100, wide: true },
  { key: 'description', label: 'Description', type: 'textarea', maxLength: 300 },
];

/** Maintains a list of names that other forms pick from. */
@Component({
  selector: 'app-master-list',
  imports: [DataTable, MatButtonModule, MatIconModule, CanDirective],
  template: `
    <div class="tab-actions"><button mat-flat-button *appCan="source().writePermission" (click)="edit()"><mat-icon>add</mat-icon>Add {{ source().noun }}</button></div>
    <app-data-table [columns]="columns" [load]="load" [refresh]="refresh()">
      <ng-template #rowActions let-row>
        <button mat-icon-button *appCan="source().writePermission" (click)="edit(row)" aria-label="Edit"><mat-icon>edit</mat-icon></button>
        <button mat-icon-button *appCan="source().writePermission" (click)="remove(row)" aria-label="Delete"><mat-icon>delete</mat-icon></button>
      </ng-template>
    </app-data-table>
  `,
})
export class MasterList {
  private readonly forms = inject(FormDialogService);
  private readonly dialogs = inject(DialogService);
  private readonly notify = inject(NotifyService);
  readonly source = input.required<MasterListSource>();
  protected readonly refresh = signal(0);

  protected readonly columns: Column<MasterItem>[] = [
    { key: 'name', label: 'Name' }, { key: 'description', label: 'Description', sortable: false },
    { key: 'used', label: 'In use by', value: (r) => `${this.source().used(r)} ${this.source().usedLabel}`, sortable: false },
    { key: 'isActive', label: 'Status', type: 'status', value: (r) => (r.isActive ? 'Active' : 'Inactive'), sortable: false },
  ];
  protected readonly load = (q: ListQuery) => this.source().list(q);

  protected edit(row?: MasterItem): void {
    // Edit the latest copy from the server so the row version is current.
    if (row) { this.source().get(row.id).subscribe((fresh) => this.open(fresh)); return; }
    this.open();
  }

  protected remove(row: MasterItem): void {
    this.dialogs.delete(`${this.source().noun} ${row.name}`, () => this.source().remove(row.id), 'An entry that is in use cannot be deleted; mark it inactive instead.')
      .subscribe(() => this.refresh.update((n) => n + 1));
  }

  private open(row?: MasterItem): void {
    const source = this.source();
    this.forms.open({
      title: `${row ? 'Edit' : 'Add'} ${source.noun}`,
      fields: row ? [...FIELDS, { key: 'isActive', label: 'Active (can be picked in forms)', type: 'checkbox' }] : FIELDS,
      value: row ? { ...row } : {},
      submit: (v) => (row ? source.update(row.id, v as never) : source.create(v as never)),
    }, '560px').subscribe(() => { this.refresh.update((n) => n + 1); this.notify.success('Saved.'); });
  }
}

export function specializationSource(client: DoctorClient): MasterListSource {
  return {
    noun: 'specialization', writePermission: P.settings.manage, usedLabel: 'doctors', used: (r) => (r as unknown as { doctorCount: number }).doctorCount,
    list: (q) => client.listSpecializations(q), get: (id) => client.getSpecializationById(id), create: (b) => client.createSpecialization(b),
    update: (id, b) => client.updateSpecialization(id, b), remove: (id) => client.deleteSpecialization(id),
  };
}

export function medicineCategorySource(client: PharmacyClient): MasterListSource {
  return {
    noun: 'medicine category', writePermission: P.pharmacy.write, usedLabel: 'medicines', used: (r) => (r as unknown as { medicineCount: number }).medicineCount,
    list: (q) => client.listMedicineCategories(q), get: (id) => client.getMedicineCategoryById(id), create: (b) => client.createMedicineCategory(b),
    update: (id, b) => client.updateMedicineCategory(id, b), remove: (id) => client.deleteMedicineCategory(id),
  };
}
