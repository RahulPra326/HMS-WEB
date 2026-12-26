import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatTabsModule } from '@angular/material/tabs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { Observable } from 'rxjs';
import { PatientClient } from '../../api/clients/patient.client';
import { EmergencyContactDto, MedicalHistoryDto, PatientAllergyDto, PatientDocumentDto, PatientDto, UpdatePatientRequest } from '../../api/models/patient';
import { Column, DataTable } from '../../shared/data-table';
import { Field, FormDialogService } from '../../shared/form-dialog';
import { CanDirective, PageHeader, StatusChip, formatValue } from '../../shared/ui';
import { DialogService } from '../../shared/dialogs';
import { NotifyService } from '../../shared/notify.service';
import { DetailsDialogService } from '../../shared/details-dialog';
import { AuthService } from '../../core/auth/auth.service';
import { P } from '../../core/auth/permissions';
import { saveFile } from '../../shared/csv';
import { ALLERGY_FIELDS, DOCUMENT_FIELDS, DOCUMENT_REFERENCE_FIELDS, EMERGENCY_CONTACT_FIELDS, HISTORY_FIELDS, PATIENT_FIELDS } from './patient-fields';

@Component({
  selector: 'app-patient-detail',
  imports: [MatTabsModule, MatButtonModule, MatIconModule, MatCardModule, RouterLink, DataTable, PageHeader, CanDirective, StatusChip],
  template: `
    @if (patient(); as p) {
      <app-page-header [title]="p.fullName" [subtitle]="p.patientNumber + ' · ' + p.gender + ' · ' + p.ageYears + ' years'">
        <a mat-stroked-button *appCan="P.appointments.write" [routerLink]="['/appointments/book']" [queryParams]="{ patientId: p.id }"><mat-icon>event</mat-icon>Book appointment</a>
        <button mat-stroked-button *appCan="P.patients.write" (click)="edit(p)"><mat-icon>edit</mat-icon>Edit</button>
        <button mat-stroked-button class="danger" *appCan="P.patients.delete" (click)="remove(p)"><mat-icon>delete</mat-icon>Deactivate</button>
      </app-page-header>
      <mat-tab-group animationDuration="0">
        <mat-tab label="Profile">
          <mat-card class="detail-card">
            <dl class="details">
              @for (row of profile(); track row[0]) { <dt>{{ row[0] }}</dt><dd>{{ row[1] }}</dd> }
              <dt>Status</dt><dd><app-status [value]="p.isActive ? 'Active' : 'Inactive'" /></dd>
            </dl>
          </mat-card>
        </mat-tab>
        <mat-tab label="Emergency contacts">
          <div class="tab-actions"><button mat-flat-button *appCan="P.patients.write" (click)="addContact(p)"><mat-icon>add</mat-icon>Add contact</button></div>
          <app-data-table [columns]="contactColumns" [load]="loadContacts" [refresh]="refresh()" [searchable]="false" emptyText="No further contacts. The main one is on the Profile tab.">
            <ng-template #rowActions let-row>
              <button mat-icon-button *appCan="P.patients.write" (click)="editChild('emergency-contacts', row, EMERGENCY_CONTACT_FIELDS)" aria-label="Edit"><mat-icon>edit</mat-icon></button>
              <button mat-icon-button *appCan="P.patients.write" (click)="deleteChild('emergency-contacts', row)" aria-label="Delete"><mat-icon>delete</mat-icon></button>
            </ng-template>
          </app-data-table>
        </mat-tab>
        @if (canReadMedical()) {
          <mat-tab label="Allergies">
            <div class="tab-actions"><button mat-flat-button *appCan="P.patients.writeMedical" (click)="addAllergy(p)"><mat-icon>add</mat-icon>Add allergy</button></div>
            <app-data-table [columns]="allergyColumns" [load]="loadAllergies" [refresh]="refresh()" [searchable]="false" emptyText="No known allergies recorded.">
              <ng-template #rowActions let-row>
                <button mat-icon-button *appCan="P.patients.writeMedical" (click)="editChild('allergies', row, ALLERGY_FIELDS)" aria-label="Edit"><mat-icon>edit</mat-icon></button>
                <button mat-icon-button *appCan="P.patients.writeMedical" (click)="deleteChild('allergies', row)" aria-label="Delete"><mat-icon>delete</mat-icon></button>
              </ng-template>
            </app-data-table>
          </mat-tab>
          <mat-tab label="Medical history">
            <div class="tab-actions"><button mat-flat-button *appCan="P.patients.writeMedical" (click)="addHistory(p)"><mat-icon>add</mat-icon>Add condition</button></div>
            <app-data-table [columns]="historyColumns" [load]="loadHistory" [refresh]="refresh()" [searchable]="false" emptyText="No conditions recorded.">
              <ng-template #rowActions let-row>
                <button mat-icon-button *appCan="P.patients.writeMedical" (click)="editChild('medical-history', row, HISTORY_FIELDS)" aria-label="Edit"><mat-icon>edit</mat-icon></button>
                <button mat-icon-button *appCan="P.patients.writeMedical" (click)="deleteChild('medical-history', row)" aria-label="Delete"><mat-icon>delete</mat-icon></button>
              </ng-template>
            </app-data-table>
          </mat-tab>
          <mat-tab label="Documents">
            <div class="tab-actions">
              <button mat-button *appCan="P.patients.writeMedical" (click)="addDocumentReference(p)">Note a paper document</button>
              <button mat-flat-button *appCan="P.patients.writeMedical" (click)="uploadDocument(p)"><mat-icon>upload_file</mat-icon>Upload document</button>
            </div>
            <app-data-table [columns]="documentColumns" [load]="loadDocuments" [refresh]="refresh()" [rowClick]="viewDocument" [searchable]="false" emptyText="No documents.">
              <ng-template #rowActions let-row>
                @if (hasFile(row)) { <button mat-icon-button (click)="$event.stopPropagation(); download(row)" aria-label="Download"><mat-icon>download</mat-icon></button> }
                <button mat-icon-button *appCan="P.patients.writeMedical" (click)="$event.stopPropagation(); deleteChild('documents', row)" aria-label="Delete"><mat-icon>delete</mat-icon></button>
              </ng-template>
            </app-data-table>
          </mat-tab>
        }
      </mat-tab-group>
    } @else if (error()) {
      <p class="form-error">{{ error() }}</p>
    }
  `,
})
export class PatientDetailPage implements OnInit {
  private readonly client = inject(PatientClient);
  private readonly forms = inject(FormDialogService);
  private readonly dialogs = inject(DialogService);
  private readonly notify = inject(NotifyService);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  readonly id = input.required<string>();
  protected readonly P = P;
  protected readonly ALLERGY_FIELDS = ALLERGY_FIELDS;
  protected readonly HISTORY_FIELDS = HISTORY_FIELDS;
  protected readonly EMERGENCY_CONTACT_FIELDS = EMERGENCY_CONTACT_FIELDS;
  protected readonly patient = signal<PatientDto | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly refresh = signal(0);
  protected readonly canReadMedical = computed(() => this.auth.hasPermission(P.patients.readMedical));

  protected readonly profile = computed(() => {
    const p = this.patient();
    if (!p) return [];
    return [
      ['Date of birth', formatValue(p.dateOfBirth, 'date')], ['Blood group', p.bloodGroup ?? '-'], ['Marital status', p.maritalStatus ?? '-'],
      ['Mobile', p.phone], ['Alternate phone', p.alternatePhone ?? '-'], ['Email', p.email ?? '-'], ['National ID', p.nationalId ?? '-'],
      ['Address', [p.addressLine1, p.addressLine2, p.city, p.state, p.postalCode, p.country].filter(Boolean).join(', ') || '-'],
      ['Occupation', p.occupation ?? '-'],
      ['Emergency contact', p.emergencyContactName ? `${p.emergencyContactName} (${p.emergencyContactRelation ?? '-'}) ${p.emergencyContactPhone ?? ''}` : '-'],
      ['Insurance', p.insuranceProvider ? `${p.insuranceProvider} · ${p.insurancePolicyNumber ?? ''}` : '-'],
      ['Registered', formatValue(p.createdAt, 'datetime')],
    ];
  });

  protected readonly allergyColumns: Column<PatientAllergyDto>[] = [
    { key: 'allergen', label: 'Allergen' }, { key: 'allergyType', label: 'Type' }, { key: 'severity', label: 'Severity', type: 'status' }, { key: 'reaction', label: 'Reaction' },
  ];
  protected readonly historyColumns: Column<MedicalHistoryDto>[] = [
    { key: 'conditionName', label: 'Condition' }, { key: 'diagnosisCode', label: 'ICD-10' }, { key: 'diagnosedOn', label: 'Diagnosed', type: 'date' }, { key: 'status', label: 'Status', type: 'status' },
  ];
  protected readonly documentColumns: Column<PatientDocumentDto>[] = [
    { key: 'title', label: 'Title' }, { key: 'documentType', label: 'Type' }, { key: 'storageUri', label: 'Kept as', value: (d) => (this.hasFile(d) ? 'Uploaded file' : d.storageUri) }, { key: 'createdAt', label: 'Added', type: 'datetime' },
  ];

  protected readonly contactColumns: Column<EmergencyContactDto>[] = [
    { key: 'priority', label: 'Order' }, { key: 'contactName', label: 'Name' }, { key: 'relation', label: 'Relation' }, { key: 'phone', label: 'Phone' },
    { key: 'alternatePhone', label: 'Alternate phone' }, { key: 'isLegalGuardian', label: 'Legal guardian', type: 'bool' },
  ];

  protected readonly loadContacts = () => this.client.listEmergencyContacts(this.id());
  protected readonly loadAllergies = () => this.client.listPatientAllergies(this.id());
  protected readonly loadHistory = () => this.client.listMedicalHistories(this.id());
  protected readonly loadDocuments = () => this.client.listPatientDocuments(this.id());
  private readonly details = inject(DetailsDialogService);
  protected readonly viewDocument = (d: PatientDocumentDto) => this.details.open<PatientDocumentDto>({
    title: d.title,
    load: () => this.client.getPatientDocumentById(this.id(), d.id),
    fields: [
      { label: 'Title', key: 'title' }, { label: 'Type', key: 'documentType' }, { label: 'Kept as', value: (x) => (this.hasFile(x) ? 'Uploaded file' : x.storageUri) }, { label: 'Content type', key: 'contentType' },
      { label: 'Size', value: (x) => (x.sizeBytes ? `${(x.sizeBytes / 1024).toFixed(0)} KB` : null) }, { label: 'Added', key: 'createdAt', type: 'datetime' },
    ],
  }, '600px');

  ngOnInit(): void {
    this.reload();
  }

  private reload(): void {
    this.client.getPatientById(this.id()).subscribe({ next: (p) => this.patient.set(p), error: (e: Error) => this.error.set(e.message) });
  }

  protected edit(p: PatientDto): void {
    this.forms.open({
      title: 'Edit patient',
      fields: [...PATIENT_FIELDS, { key: 'isActive', label: 'Active', type: 'checkbox' }],
      value: { ...p },
      submit: (v) => this.client.updatePatient(p.id, v as unknown as UpdatePatientRequest),
    }, '860px').subscribe((updated) => { this.patient.set(updated); this.notify.success('Patient updated.'); });
  }

  protected remove(p: PatientDto): void {
    this.dialogs.confirm({ title: 'Deactivate patient?', message: `${p.fullName} will be hidden from searches. Their records are kept.`, confirmText: 'Deactivate', danger: true })
      .subscribe((ok) => ok && this.client.deletePatient(p.id).subscribe(() => { this.notify.success('Patient deactivated.'); void this.router.navigate(['/patients']); }));
  }

  protected addAllergy(p: PatientDto): void {
    this.child('Add allergy', ALLERGY_FIELDS, {}, (v) => this.client.createPatientAllergy(p.id, v as never));
  }

  protected addHistory(p: PatientDto): void {
    this.child('Add condition', HISTORY_FIELDS, { status: 'Active' }, (v) => this.client.createMedicalHistory(p.id, v as never));
  }

  protected addContact(p: PatientDto): void {
    this.child('Add emergency contact', EMERGENCY_CONTACT_FIELDS, { priority: 1 }, (v) => this.client.createEmergencyContact(p.id, v as never));
  }

  protected uploadDocument(p: PatientDto): void {
    this.child('Upload document', DOCUMENT_FIELDS, { documentType: 'Report' }, (v) => {
      const form = new FormData();
      form.append('documentType', String(v['documentType']));
      form.append('title', String(v['title']));
      form.append('file', v['file'] as File);
      return this.client.uploadPatientDocument(p.id, form);
    });
  }

  protected addDocumentReference(p: PatientDto): void {
    this.child('Note a paper document', DOCUMENT_REFERENCE_FIELDS, {}, (v) => this.client.createPatientDocument(p.id, v as never));
  }

  protected hasFile(d: PatientDocumentDto): boolean {
    return d.storageUri.startsWith('hms-file:');
  }

  protected download(d: PatientDocumentDto): void {
    const extension = { 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png' }[d.contentType ?? ''] ?? '';
    this.client.downloadPatientDocument(this.id(), d.id).subscribe({
      next: (file) => saveFile(d.title.replace(/[\\/:*?"<>|]/g, '_') + extension, file),
      error: (e: Error) => this.notify.error(e.message),
    });
  }

  protected editChild(kind: 'allergies' | 'medical-history' | 'emergency-contacts', row: { id: string }, fields: Field[]): void {
    const submit = (v: Record<string, unknown>): Observable<unknown> => {
      switch (kind) {
        case 'allergies': return this.client.updatePatientAllergy(this.id(), row.id, v as never);
        case 'medical-history': return this.client.updateMedicalHistory(this.id(), row.id, v as never);
        default: return this.client.updateEmergencyContact(this.id(), row.id, v as never);
      }
    };
    // Edit the latest saved copy, so the row version matches.
    const fresh: Observable<unknown> = kind === 'allergies' ? this.client.getPatientAllergyById(this.id(), row.id)
      : kind === 'medical-history' ? this.client.getMedicalHistoryById(this.id(), row.id)
      : this.client.getEmergencyContactById(this.id(), row.id);
    fresh.subscribe((current) => this.child('Edit', fields, current as Record<string, unknown>, submit));
  }

  protected deleteChild(kind: 'allergies' | 'medical-history' | 'emergency-contacts' | 'documents', row: { id: string }): void {
    const call = kind === 'allergies' ? this.client.deletePatientAllergy(this.id(), row.id)
      : kind === 'medical-history' ? this.client.deleteMedicalHistory(this.id(), row.id)
      : kind === 'emergency-contacts' ? this.client.deleteEmergencyContact(this.id(), row.id)
      : this.client.deletePatientDocument(this.id(), row.id);
    this.dialogs.confirm({ title: 'Delete this entry?', message: 'This cannot be undone.', confirmText: 'Delete', danger: true })
      .subscribe((ok) => ok && call.subscribe(() => { this.refresh.update((n) => n + 1); this.notify.success('Deleted.'); }));
  }

  private child(title: string, fields: Field[], value: Record<string, unknown>, submit: (v: Record<string, unknown>) => Observable<unknown>): void {
    this.forms.open({ title, fields, value, submit }).subscribe(() => { this.refresh.update((n) => n + 1); this.notify.success('Saved.'); });
  }
}
