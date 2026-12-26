import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCardModule } from '@angular/material/card';
import { MatTabsModule } from '@angular/material/tabs';
import { OPDClient } from '../../api/clients/opd.client';
import { PatientClient } from '../../api/clients/patient.client';
import { PrescriptionItemDto, VisitDto, VisitLabTestDto } from '../../api/models/opd';
import { PatientClinicalSummary } from '../../api/models/patient';
import { Column, DataTable, ListQuery } from '../../shared/data-table';
import { Field, FormDialogService } from '../../shared/form-dialog';
import { CanDirective, PageHeader, StatusChip, formatValue, today } from '../../shared/ui';
import { DialogService } from '../../shared/dialogs';
import { NotifyService } from '../../shared/notify.service';
import { DetailsDialogService } from '../../shared/details-dialog';
import { LISTS, Lookups } from '../../shared/lookups';
import { P } from '../../core/auth/permissions';
import { AuthService } from '../../core/auth/auth.service';
import { ApiProblem } from '../../api/api-types';

@Component({
  selector: 'app-opd',
  imports: [DataTable, PageHeader, CanDirective, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule, MatSelectModule, FormsModule, RouterLink],
  template: `
    <app-page-header title="OPD visits" subtitle="Visits are created at check-in, or as walk-ins">
      <a mat-stroked-button routerLink="/opd/follow-ups"><mat-icon>event_repeat</mat-icon>Follow-ups due</a>
      <button mat-flat-button *appCan="P.opd.write" (click)="walkIn()"><mat-icon>directions_walk</mat-icon>Walk-in visit</button>
    </app-page-header>
    <app-data-table [columns]="columns" [load]="load" [refresh]="refresh()" [rowClick]="open" searchPlaceholder="Search by patient or visit number">
      <ng-container filters>
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>Date</mat-label><input matInput type="date" [ngModel]="date()" (ngModelChange)="date.set($event); bump()" /></mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>Status</mat-label>
          <mat-select [ngModel]="status()" (ngModelChange)="status.set($event); bump()">
            <mat-option [value]="null">All</mat-option>
            @for (s of statuses; track s) { <mat-option [value]="s">{{ s }}</mat-option> }
          </mat-select>
        </mat-form-field>
        @if (auth.user()?.doctorId) {
          <button mat-stroked-button (click)="mine.set(!mine()); bump()">{{ mine() ? 'All doctors' : 'Only my patients' }}</button>
        }
        <button mat-stroked-button (click)="queueMode.set(!queueMode()); bump()" [attr.aria-pressed]="queueMode()">
          <mat-icon>{{ queueMode() ? 'list' : 'format_list_numbered' }}</mat-icon>{{ queueMode() ? 'All visits' : 'Live queue' }}
        </button>
      </ng-container>
    </app-data-table>
  `,
})
export class OpdPage {
  private readonly client = inject(OPDClient);
  private readonly forms = inject(FormDialogService);
  private readonly lookups = inject(Lookups);
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);
  protected readonly P = P;
  protected readonly statuses = ['Waiting', 'InConsultation', 'Completed', 'Cancelled'];
  protected readonly refresh = signal(0);
  protected readonly date = signal<string | null>(today());
  protected readonly status = signal<string | null>(null);
  protected readonly mine = signal(!!this.auth.user()?.doctorId);
  protected readonly bump = () => this.refresh.update((n) => n + 1);

  protected readonly columns: Column<VisitDto>[] = [
    { key: 'tokenNumber', label: 'Token' }, { key: 'visitNumber', label: 'Visit no.' }, { key: 'patientName', label: 'Patient' },
    { key: 'doctorName', label: 'Doctor' }, { key: 'visitType', label: 'Type' }, { key: 'status', label: 'Status', type: 'status' },
    { key: 'visitDate', label: 'Date', type: 'date' },
  ];
  /** Live queue: waiting and in-consultation visits in token order (GET /visits/queue). */
  protected readonly queueMode = signal(false);
  protected readonly load = (q: ListQuery) => this.queueMode()
    ? this.client.getOpdQueue({ date: this.date() ?? today(), doctorId: this.mine() ? (this.auth.user()?.doctorId ?? undefined) : undefined })
    : this.client.listVisits({
    ...q, visitDateFrom: this.date() ?? undefined, visitDateTo: this.date() ?? undefined, status: this.status() ?? undefined,
    doctorId: this.mine() ? (this.auth.user()?.doctorId ?? undefined) : undefined,
  });
  protected readonly open = (v: VisitDto) => void this.router.navigate(['/opd', v.id]);

  protected walkIn(): void {
    this.forms.open({
      title: 'Walk-in visit',
      fields: [
        { key: 'patientId', label: 'Patient', type: 'lookup', lookup: this.lookups.patient, required: true, wide: true },
        { key: 'doctorId', label: 'Doctor', type: 'lookup', lookup: this.lookups.doctor, required: true, wide: true },
        { key: 'visitType', label: 'Visit type', type: 'select', options: LISTS.visitType, required: true },
        { key: 'chiefComplaint', label: 'Chief complaint', type: 'textarea', maxLength: 500 },
      ],
      value: { visitType: 'New' },
      submit: (v) => this.client.addWalkInVisit(v as never),
    }).subscribe((visit) => void this.router.navigate(['/opd', visit.id]));
  }
}

const VITAL_FIELDS: Field[] = [
  { key: 'temperatureC', label: 'Temperature (°C)', type: 'number', min: 30, max: 45 },
  { key: 'pulseRate', label: 'Pulse (/min)', type: 'number', min: 20, max: 250 },
  { key: 'respiratoryRate', label: 'Respiratory rate (/min)', type: 'number', min: 4, max: 80 },
  { key: 'bpSystolic', label: 'BP systolic', type: 'number', min: 50, max: 260 },
  { key: 'bpDiastolic', label: 'BP diastolic', type: 'number', min: 30, max: 160 },
  { key: 'spO2', label: 'SpO₂ (%)', type: 'number', min: 50, max: 100 },
  { key: 'weightKg', label: 'Weight (kg)', type: 'number', min: 0.3, max: 400 },
  { key: 'heightCm', label: 'Height (cm)', type: 'number', min: 20, max: 250 },
];

/** The consultation screen: vitals, notes, prescription and lab tests, then complete. */
@Component({
  selector: 'app-visit',
  imports: [ReactiveFormsModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule, MatCardModule, MatTabsModule, RouterLink, DataTable, PageHeader, StatusChip, CanDirective],
  template: `
    @if (visit(); as v) {
      <app-page-header [title]="v.patientName" [subtitle]="v.visitNumber + ' · token ' + v.tokenNumber + ' · ' + v.doctorName + ' · ' + v.visitType">
        <app-status [value]="v.status" />
        @if (v.status === 'Waiting') {
          <button mat-stroked-button *appCan="P.opd.write" (click)="vitals(v)"><mat-icon>monitor_heart</mat-icon>Vitals</button>
          <button mat-flat-button *appCan="P.opd.consult" (click)="start(v)"><mat-icon>play_arrow</mat-icon>Start consultation</button>
        }
        @if (v.status === 'InConsultation') {
          <button mat-flat-button *appCan="P.opd.consult" (click)="complete(v)"><mat-icon>task_alt</mat-icon>Complete</button>
        }
        @if (v.status === 'Waiting' || v.status === 'InConsultation') {
          <button mat-button class="danger" *appCan="P.opd.write" (click)="cancel(v)">Cancel visit</button>
        }
      </app-page-header>

      <div class="two-col">
        <mat-card>
          <mat-card-header><mat-card-title>Vitals</mat-card-title></mat-card-header>
          <mat-card-content>
            @if (v.vitalsRecordedAt) {
              <dl class="details compact">
                <dt>Temperature</dt><dd>{{ v.temperatureC ?? '-' }} °C</dd><dt>Pulse</dt><dd>{{ v.pulseRate ?? '-' }}</dd>
                <dt>BP</dt><dd>{{ v.bpSystolic ?? '-' }}/{{ v.bpDiastolic ?? '-' }}</dd><dt>SpO₂</dt><dd>{{ v.spO2 ?? '-' }}%</dd>
                <dt>Resp. rate</dt><dd>{{ v.respiratoryRate ?? '-' }}</dd><dt>Weight / height</dt><dd>{{ v.weightKg ?? '-' }} kg / {{ v.heightCm ?? '-' }} cm</dd>
              </dl>
            } @else { <p>Not recorded yet.</p> }
            @if (v.status !== 'Completed' && v.status !== 'Cancelled') {
              <button mat-button *appCan="P.opd.write" (click)="vitals(v)">Record vitals</button>
            }
          </mat-card-content>
        </mat-card>
        <mat-card>
          <mat-card-header><mat-card-title>Allergies & history</mat-card-title></mat-card-header>
          <mat-card-content>
            @if (summary(); as s) {
              @for (a of s.allergies; track a.id) { <p><app-status [value]="a.severity" /> {{ a.allergen }} ({{ a.allergyType }})</p> } @empty { <p>No known allergies.</p> }
              @for (h of s.medicalHistory; track h.id) { <p>{{ h.conditionName }} · {{ h.status }}</p> }
            } @else { <p>Not available.</p> }
          </mat-card-content>
        </mat-card>
      </div>

      <mat-tab-group animationDuration="0">
        <mat-tab label="Consultation notes">
          <form [formGroup]="notes" class="form-grid notes-form" (ngSubmit)="saveNotes(v)">
            <mat-form-field class="wide"><mat-label>Symptoms</mat-label><textarea matInput formControlName="symptoms" rows="2"></textarea></mat-form-field>
            <mat-form-field class="wide"><mat-label>Examination</mat-label><textarea matInput formControlName="examination" rows="2"></textarea></mat-form-field>
            <mat-form-field><mat-label>Diagnosis</mat-label><input matInput formControlName="diagnosis" /></mat-form-field>
            <mat-form-field><mat-label>ICD-10 code</mat-label><input matInput formControlName="diagnosisCode" /></mat-form-field>
            <mat-form-field class="wide"><mat-label>Clinical notes</mat-label><textarea matInput formControlName="clinicalNotes" rows="3"></textarea></mat-form-field>
            <mat-form-field class="wide"><mat-label>Advice</mat-label><textarea matInput formControlName="advice" rows="2"></textarea></mat-form-field>
            <mat-form-field><mat-label>Follow-up date</mat-label><input matInput type="date" formControlName="followUpDate" /></mat-form-field>
            @if (v.status === 'InConsultation') {
              <div class="wide"><button mat-flat-button type="submit" *appCan="P.opd.consult">Save notes</button></div>
            }
          </form>
        </mat-tab>
        <mat-tab [label]="'Prescription (' + v.prescriptionItemCount + ')'">
          @if (v.status === 'InConsultation') {
            <div class="tab-actions"><button mat-flat-button *appCan="P.opd.consult" (click)="addMedicine(v)"><mat-icon>add</mat-icon>Add medicine</button></div>
          }
          <app-data-table [columns]="rxColumns" [load]="loadRx" [refresh]="refresh()" [searchable]="false" emptyText="No medicines prescribed.">
            <ng-template #rowActions let-row>
              @if (v.status === 'InConsultation') {
                <button mat-icon-button *appCan="P.opd.consult" (click)="editMedicine(v, row)" aria-label="Edit"><mat-icon>edit</mat-icon></button>
                <button mat-icon-button *appCan="P.opd.consult" (click)="removeMedicine(v, row)" aria-label="Remove"><mat-icon>delete</mat-icon></button>
              }
            </ng-template>
          </app-data-table>
        </mat-tab>
        <mat-tab [label]="'Lab tests (' + v.labTestCount + ')'">
          @if (v.status === 'InConsultation') {
            <div class="tab-actions"><button mat-flat-button *appCan="P.opd.consult" (click)="addTest(v)"><mat-icon>add</mat-icon>Order test</button></div>
          }
          <app-data-table [columns]="labColumns" [load]="loadLab" [refresh]="refresh()" [rowClick]="viewTest" [searchable]="false" emptyText="No tests ordered.">
            <ng-template #rowActions let-row>
              @if (v.status === 'InConsultation') {
                <button mat-icon-button *appCan="P.opd.consult" (click)="removeTest(v, row)" aria-label="Remove"><mat-icon>delete</mat-icon></button>
              }
            </ng-template>
          </app-data-table>
        </mat-tab>
      </mat-tab-group>
      <p class="muted"><a routerLink="/opd">Back to visits</a></p>
    }
  `,
})
export class VisitPage implements OnInit {
  private readonly client = inject(OPDClient);
  private readonly patients = inject(PatientClient);
  private readonly forms = inject(FormDialogService);
  private readonly dialogs = inject(DialogService);
  private readonly notify = inject(NotifyService);
  private readonly lookups = inject(Lookups);
  private readonly auth = inject(AuthService);
  readonly id = input.required<string>();
  protected readonly P = P;
  protected readonly visit = signal<VisitDto | null>(null);
  protected readonly summary = signal<PatientClinicalSummary | null>(null);
  protected readonly refresh = signal(0);
  protected readonly notes = inject(FormBuilder).group({
    symptoms: [null as string | null], examination: [null as string | null], diagnosis: [null as string | null], diagnosisCode: [null as string | null],
    clinicalNotes: [null as string | null], advice: [null as string | null], followUpDate: [null as string | null],
  });
  protected readonly editable = computed(() => this.visit()?.status === 'InConsultation');

  protected readonly rxColumns: Column<PrescriptionItemDto>[] = [
    { key: 'medicineName', label: 'Medicine' }, { key: 'dosage', label: 'Dose' }, { key: 'frequency', label: 'Frequency' },
    { key: 'route', label: 'Route' }, { key: 'durationDays', label: 'Days' }, { key: 'quantity', label: 'Qty' }, { key: 'instructions', label: 'Instructions' },
  ];
  protected readonly labColumns: Column<VisitLabTestDto>[] = [
    { key: 'testName', label: 'Test' }, { key: 'priority', label: 'Priority', type: 'status' }, { key: 'notes', label: 'Notes' },
  ];
  protected readonly loadRx = () => this.client.listPrescriptionItems(this.id());
  protected readonly loadLab = () => this.client.listVisitLabTests(this.id());
  private readonly details = inject(DetailsDialogService);
  protected readonly viewTest = (t: VisitLabTestDto) => this.details.open<VisitLabTestDto>({
    title: t.testName,
    load: () => this.client.getVisitLabTestById(this.id(), t.id),
    fields: [{ label: 'Test', key: 'testName' }, { label: 'Priority', key: 'priority', type: 'status' }, { label: 'Ordered', key: 'createdAt', type: 'datetime' }, { label: 'Notes', key: 'notes' }],
  }, '520px');

  ngOnInit(): void {
    this.reload(true);
  }

  private reload(first = false): void {
    this.client.getVisitById(this.id()).subscribe((v) => {
      this.visit.set(v);
      this.notes.patchValue(v, { emitEvent: false });
      if (v.status === 'InConsultation') this.notes.enable(); else this.notes.disable();
      if (first && this.auth.hasPermission(P.patients.readMedical)) {
        this.patients.getPatientClinicalSummary(v.patientId).subscribe({ next: (s) => this.summary.set(s), error: () => undefined });
      }
    });
    this.refresh.update((n) => n + 1);
  }

  protected vitals(v: VisitDto): void {
    this.forms.open({ title: 'Record vitals', fields: VITAL_FIELDS, value: { ...v }, submit: (x) => this.client.recordVitals(v.id, x as never) })
      .subscribe(() => { this.notify.success('Vitals saved.'); this.reload(); });
  }

  protected start(v: VisitDto): void {
    this.client.startConsultation(v.id).subscribe({ next: () => this.reload(), error: (e: ApiProblem) => this.notify.error(e.message) });
  }

  protected saveNotes(v: VisitDto): void {
    const value = Object.fromEntries(Object.entries(this.notes.getRawValue()).map(([k, x]) => [k, typeof x === 'string' && x.trim() === '' ? null : x]));
    this.client.saveConsultationNotes(v.id, { ...value, rowVersion: this.visit()!.rowVersion } as never).subscribe({
      next: (updated) => { this.visit.set(updated); this.notify.success('Notes saved.'); },
      error: (e: ApiProblem) => this.notify.error(e.message),
    });
  }

  protected complete(v: VisitDto): void {
    this.dialogs.confirm({ title: 'Complete consultation?', message: 'The prescription goes to the pharmacy, lab tests to the laboratory and the fee to billing. Notes cannot be changed afterwards.', confirmText: 'Complete' })
      .subscribe((ok) => ok && this.client.completeConsultation(v.id).subscribe({
        next: () => { this.notify.success('Consultation completed.'); this.reload(); },
        error: (e: ApiProblem) => this.notify.error(e.message),
      }));
  }

  protected cancel(v: VisitDto): void {
    this.dialogs.reason({ title: 'Cancel visit?', message: v.visitNumber, reasonLabel: 'Reason', confirmText: 'Cancel visit', danger: true })
      .subscribe((reason) => reason && this.client.cancelVisit(v.id, { reason }).subscribe(() => this.reload()));
  }

  protected addMedicine(v: VisitDto): void {
    this.openMedicine(v);
  }

  protected editMedicine(v: VisitDto, row: PrescriptionItemDto): void {
    this.client.getPrescriptionItemById(v.id, row.id).subscribe((fresh) => this.openMedicine(v, fresh));
  }

  private openMedicine(v: VisitDto, row?: PrescriptionItemDto): void {
    const name = (x: Record<string, unknown>) => String(x['medicineIdLabel'] ?? '').split(' · ')[0];
    this.forms.open({
      title: row ? `Edit ${row.medicineName}` : 'Add medicine',
      fields: [
        { key: 'medicineId', label: 'Medicine', type: 'lookup', required: true, wide: true, lookup: this.lookups.medicine, lookupLabel: row?.medicineName },
        { key: 'dosage', label: 'Dose (e.g. 500 mg)', required: true, maxLength: 50 },
        { key: 'frequency', label: 'Frequency (e.g. 1-0-1)', required: true, maxLength: 50 },
        { key: 'route', label: 'Route', type: 'select', options: LISTS.route, required: true },
        { key: 'durationDays', label: 'Days', type: 'number', required: true, min: 1, max: 365 },
        { key: 'quantity', label: 'Quantity', type: 'number', required: true, min: 1, max: 10000 },
        { key: 'instructions', label: 'Instructions (e.g. after food)', type: 'textarea', maxLength: 500 },
      ],
      value: row ? { ...row } : { route: 'Oral', durationDays: 5 },
      submit: (x) => (row
        ? this.client.updatePrescriptionItem(v.id, row.id, { ...x, medicineName: name(x) } as never)
        : this.client.createPrescriptionItem(v.id, { ...x, medicineName: name(x) } as never)),
    }).subscribe(() => this.reload());
  }

  protected removeMedicine(v: VisitDto, row: PrescriptionItemDto): void {
    this.client.deletePrescriptionItem(v.id, row.id).subscribe(() => this.reload());
  }

  protected addTest(v: VisitDto): void {
    this.forms.open({
      title: 'Order lab test',
      fields: [
        { key: 'testId', label: 'Test', type: 'lookup', required: true, wide: true, lookup: this.lookups.labTest },
        { key: 'priority', label: 'Priority', type: 'select', options: LISTS.priority, required: true },
        { key: 'notes', label: 'Notes for the lab', type: 'textarea', maxLength: 500 },
      ],
      value: { priority: 'Routine' },
      submit: (x) => this.client.createVisitLabTest(v.id, { ...x, testName: String(x['testIdLabel'] ?? '').split(' (')[0] } as never),
    }).subscribe(() => this.reload());
  }

  protected removeTest(v: VisitDto, row: VisitLabTestDto): void {
    this.client.deleteVisitLabTest(v.id, row.id).subscribe(() => this.reload());
  }

  protected readonly fmt = formatValue;
}
