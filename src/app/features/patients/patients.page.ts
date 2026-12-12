import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { PatientClient } from '../../api/clients/patient.client';
import { PatientDto } from '../../api/models/patient';
import { CreatePatientRequest } from '../../api/models/patient';
import { Column, DataTable, ListQuery } from '../../shared/data-table';
import { FormDialogService } from '../../shared/form-dialog';
import { CanDirective, PageHeader } from '../../shared/ui';
import { NotifyService } from '../../shared/notify.service';
import { P } from '../../core/auth/permissions';
import { LISTS } from '../../shared/lookups';
import { PATIENT_FIELDS } from './patient-fields';

@Component({
  selector: 'app-patients',
  imports: [DataTable, PageHeader, CanDirective, MatButtonModule, MatIconModule, MatSelectModule, MatFormFieldModule, RouterLink],
  template: `
    <app-page-header title="Patients" subtitle="Search by name, patient number, phone or national ID">
      <button mat-flat-button *appCan="P.patients.write" (click)="register()"><mat-icon>person_add</mat-icon>Register patient</button>
    </app-page-header>
    <app-data-table [columns]="columns" [load]="load" [refresh]="refresh()" [rowClick]="open" searchPlaceholder="Search patients">
      <mat-form-field filters appearance="outline" subscriptSizing="dynamic">
        <mat-label>Gender</mat-label>
        <mat-select [value]="gender()" (selectionChange)="gender.set($event.value); refresh.set(refresh() + 1)">
          <mat-option [value]="null">All</mat-option>
          @for (g of genders; track g) { <mat-option [value]="g">{{ g }}</mat-option> }
        </mat-select>
      </mat-form-field>
      <ng-template #rowActions let-row>
        <a mat-icon-button [routerLink]="['/patients', row.id]" aria-label="Open" (click)="$event.stopPropagation()"><mat-icon>chevron_right</mat-icon></a>
      </ng-template>
    </app-data-table>
  `,
})
export class PatientsPage {
  private readonly client = inject(PatientClient);
  private readonly forms = inject(FormDialogService);
  private readonly notify = inject(NotifyService);
  private readonly router = inject(Router);
  protected readonly P = P;
  protected readonly genders = LISTS.gender;
  protected readonly refresh = signal(0);
  protected readonly gender = signal<string | null>(null);

  protected readonly columns: Column<PatientDto>[] = [
    { key: 'patientNumber', label: 'Patient no.' },
    { key: 'fullName', label: 'Name', sortable: false },
    { key: 'gender', label: 'Gender' },
    { key: 'ageYears', label: 'Age', sortable: false },
    { key: 'phone', label: 'Mobile' },
    { key: 'city', label: 'City' },
    { key: 'isActive', label: 'Status', type: 'status', value: (p) => (p.isActive ? 'Active' : 'Inactive'), sortable: false },
  ];

  protected readonly load = (q: ListQuery) => this.client.listPatients({ ...q, gender: this.gender() ?? undefined });
  protected readonly open = (p: PatientDto) => void this.router.navigate(['/patients', p.id]);

  protected register(): void {
    this.forms.open({
      title: 'Register patient',
      fields: PATIENT_FIELDS,
      value: { country: 'India' },
      submitText: 'Register',
      submit: (v) => this.client.createPatient(v as unknown as CreatePatientRequest),
    }, '860px').subscribe((p) => {
      this.notify.success(`Registered ${p.fullName} (${p.patientNumber}).`);
      void this.router.navigate(['/patients', p.id]);
    });
  }
}
