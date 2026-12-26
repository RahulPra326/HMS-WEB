import { Component, OnInit, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatTabsModule } from '@angular/material/tabs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Observable, forkJoin, map } from 'rxjs';
import { DoctorClient } from '../../api/clients/doctor.client';
import { DepartmentDto, DoctorAvailabilityDto, DoctorDto, DoctorLeaveDto, DoctorScheduleDto } from '../../api/models/doctor';
import { Column, DataTable, ListQuery } from '../../shared/data-table';
import { Field, FormDialogService, Option } from '../../shared/form-dialog';
import { CanDirective, PageHeader, StatusChip, formatValue, today } from '../../shared/ui';
import { DialogService } from '../../shared/dialogs';
import { NotifyService } from '../../shared/notify.service';
import { LISTS, Lookups } from '../../shared/lookups';
import { MasterList, specializationSource } from '../../shared/master-list';
import { AuthService } from '../../core/auth/auth.service';
import { P } from '../../core/auth/permissions';

const DEPARTMENT_FIELDS: Field[] = [
  { key: 'code', label: 'Code', required: true, maxLength: 20 },
  { key: 'name', label: 'Name', required: true, maxLength: 100 },
  { key: 'location', label: 'Location', maxLength: 100 },
  { key: 'description', label: 'Description', type: 'textarea', maxLength: 500 },
];

const SCHEDULE_FIELDS: Field[] = [
  { key: 'dayOfWeek', label: 'Day', type: 'select', options: LISTS.weekday, required: true },
  { key: 'startTime', label: 'From', type: 'time', required: true },
  { key: 'endTime', label: 'To', type: 'time', required: true },
  { key: 'roomNumber', label: 'Room', maxLength: 20 },
  { key: 'maxPatients', label: 'Max patients', type: 'number', min: 1, max: 200 },
];

const LEAVE_FIELDS: Field[] = [
  { key: 'fromDate', label: 'From', type: 'date', required: true },
  { key: 'toDate', label: 'To', type: 'date', required: true },
  { key: 'reason', label: 'Reason', type: 'textarea', maxLength: 500 },
];

interface DoctorFormLists {
  departments: Option[];
  specializations: Option[];
  /** Present only for people who may look up user accounts. */
  user?: Field['lookup'];
}

function doctorFields({ departments, specializations, user }: DoctorFormLists): Field[] {
  return [
    { key: 'firstName', label: 'First name', required: true, maxLength: 100 },
    { key: 'lastName', label: 'Last name', required: true, maxLength: 100 },
    { key: 'gender', label: 'Gender', type: 'select', options: LISTS.staffGender, required: true },
    { key: 'departmentId', label: 'Department', type: 'select', options: departments, required: true },
    { key: 'specialization', label: 'Specialization', type: 'select', options: specializations, required: true, hint: 'The list is kept under Settings' },
    { key: 'qualification', label: 'Qualification', required: true, maxLength: 200 },
    { key: 'registrationNumber', label: 'Medical council reg. no.', required: true, maxLength: 50 },
    { key: 'experienceYears', label: 'Experience (years)', type: 'number', min: 0, max: 70 },
    { key: 'email', label: 'Email', type: 'email', required: true },
    { key: 'phone', label: 'Phone', type: 'tel', required: true, maxLength: 20 },
    { key: 'consultationFee', label: 'Consultation fee', type: 'money', required: true, min: 0 },
    { key: 'followUpFee', label: 'Follow-up fee', type: 'money', min: 0 },
    { key: 'slotMinutes', label: 'Slot length (minutes)', type: 'number', required: true, min: 5, max: 120 },
    { key: 'languages', label: 'Languages', maxLength: 200 },
    ...(user ? [{ key: 'userId', label: 'Login account', type: 'lookup', lookup: user, wide: true, hint: 'Links the doctor to a user, for their own queue and alerts. Type a name to search.' } satisfies Field] : []),
    { key: 'bio', label: 'Profile', type: 'textarea', maxLength: 2000 },
  ];
}

@Component({
  selector: 'app-doctors',
  imports: [MatTabsModule, MatButtonModule, MatIconModule, DataTable, PageHeader, CanDirective, MasterList],
  template: `
    <app-page-header title="Doctors & departments" />
    <mat-tab-group animationDuration="0">
      <mat-tab label="Doctors">
        <div class="tab-actions"><button mat-flat-button *appCan="P.doctors.write" (click)="addDoctor()"><mat-icon>add</mat-icon>Add doctor</button></div>
        <app-data-table [columns]="doctorColumns" [load]="loadDoctors" [refresh]="refresh()" [rowClick]="openDoctor" searchPlaceholder="Search doctors" />
      </mat-tab>
      <mat-tab label="Departments">
        <div class="tab-actions"><button mat-flat-button *appCan="P.doctors.write" (click)="editDepartment()"><mat-icon>add</mat-icon>Add department</button></div>
        <app-data-table [columns]="departmentColumns" [load]="loadDepartments" [refresh]="refresh()">
          <ng-template #rowActions let-row>
            <button mat-icon-button *appCan="P.doctors.write" (click)="editDepartment(row)" aria-label="Edit"><mat-icon>edit</mat-icon></button>
            <button mat-icon-button *appCan="P.doctors.write" (click)="deleteDepartment(row)" aria-label="Delete"><mat-icon>delete</mat-icon></button>
          </ng-template>
        </app-data-table>
      </mat-tab>
      <mat-tab label="Specializations"><ng-template matTabContent><app-master-list [source]="specializations" /></ng-template></mat-tab>
    </mat-tab-group>
  `,
})
export class DoctorsPage {
  private readonly client = inject(DoctorClient);
  private readonly forms = inject(FormDialogService);
  private readonly notify = inject(NotifyService);
  private readonly dialogs = inject(DialogService);
  private readonly router = inject(Router);
  private readonly formLists = doctorFormLists();
  protected readonly specializations = specializationSource(this.client);
  protected readonly P = P;
  protected readonly refresh = signal(0);

  protected readonly doctorColumns: Column<DoctorDto>[] = [
    { key: 'doctorCode', label: 'Code' }, { key: 'fullName', label: 'Name', sortable: false }, { key: 'departmentName', label: 'Department', sortable: false },
    { key: 'specialization', label: 'Specialization' }, { key: 'consultationFee', label: 'Fee', type: 'money' },
    { key: 'isActive', label: 'Status', type: 'status', value: (d) => (d.isActive ? 'Active' : 'Inactive'), sortable: false },
  ];
  protected readonly departmentColumns: Column<DepartmentDto>[] = [
    { key: 'code', label: 'Code' }, { key: 'name', label: 'Name' }, { key: 'location', label: 'Location' }, { key: 'doctorCount', label: 'Doctors', sortable: false },
    { key: 'isActive', label: 'Status', type: 'status', value: (d) => (d.isActive ? 'Active' : 'Inactive'), sortable: false },
  ];
  protected readonly loadDoctors = (q: ListQuery) => this.client.listDoctors(q);
  protected readonly loadDepartments = (q: ListQuery) => this.client.listDepartments(q);
  protected readonly openDoctor = (d: DoctorDto) => void this.router.navigate(['/doctors', d.id]);

  protected addDoctor(): void {
    this.formLists().subscribe((lists) =>
      this.forms.open({
        title: 'Add doctor',
        fields: doctorFields(lists),
        value: { slotMinutes: 15 },
        submit: (v) => this.client.createDoctor(v as never),
      }, '860px').subscribe((d) => { this.notify.success(`Added Dr ${d.fullName}.`); void this.router.navigate(['/doctors', d.id]); }));
  }

  protected editDepartment(row?: DepartmentDto): void {
    // Edit the latest copy from the server so the row version is current.
    if (row) { this.client.getDepartmentById(row.id).subscribe((fresh) => this.openDepartment(fresh)); return; }
    this.openDepartment();
  }

  protected deleteDepartment(row: DepartmentDto): void {
    this.dialogs.delete(`department ${row.name}`, () => this.client.deleteDepartment(row.id), 'Departments that still have doctors cannot be deleted; mark them inactive instead.')
      .subscribe(() => this.refresh.update((n) => n + 1));
  }

  private openDepartment(row?: DepartmentDto): void {
    this.forms.open({
      title: row ? 'Edit department' : 'Add department',
      fields: row ? [...DEPARTMENT_FIELDS, { key: 'isActive', label: 'Active', type: 'checkbox' }] : DEPARTMENT_FIELDS,
      value: row ? { ...row } : {},
      submit: (v) => (row ? this.client.updateDepartment(row.id, v as never) : this.client.createDepartment(v as never)),
    }).subscribe(() => { this.refresh.update((n) => n + 1); this.notify.success('Department saved.'); });
  }
}

/** Loads what the doctor form picks from. Call where inject() works. */
function doctorFormLists(): (current?: string) => Observable<DoctorFormLists> {
  const client = inject(DoctorClient);
  const lookups = inject(Lookups);
  const auth = inject(AuthService);
  return (current) => forkJoin({ departments: departmentOptions(client), specializations: lookups.specializations(current) })
    .pipe(map((lists) => ({ ...lists, user: auth.hasPermission(P.users.read) ? lookups.user : undefined })));
}

export function departmentOptions(client: DoctorClient): Observable<Option[]> {
  return client.listDepartments({ pageSize: 100, isActive: true }).pipe(map((r) => r.items.map((d) => ({ value: d.id, label: d.name }))));
}

@Component({
  selector: 'app-doctor-detail',
  imports: [MatTabsModule, MatButtonModule, MatIconModule, MatCardModule, MatFormFieldModule, MatInputModule, FormsModule, DataTable, PageHeader, CanDirective],
  template: `
    @if (doctor(); as d) {
      <app-page-header [title]="d.fullName" [subtitle]="d.specialization + ' · ' + d.departmentName + ' · ' + d.doctorCode">
        <button mat-stroked-button *appCan="P.doctors.write" (click)="edit(d)"><mat-icon>edit</mat-icon>Edit</button>
        <button mat-stroked-button class="danger" *appCan="P.doctors.write" (click)="remove(d)"><mat-icon>delete</mat-icon>Delete</button>
      </app-page-header>
      <mat-tab-group animationDuration="0">
        <mat-tab label="Weekly schedule">
          <div class="tab-actions"><button mat-flat-button *appCan="P.doctors.manageSchedule" (click)="editSchedule()"><mat-icon>add</mat-icon>Add session</button></div>
          <app-data-table [columns]="scheduleColumns" [load]="loadSchedules" [refresh]="refresh()" [searchable]="false" emptyText="No consulting sessions yet.">
            <ng-template #rowActions let-row>
              <button mat-icon-button *appCan="P.doctors.manageSchedule" (click)="editSchedule(row)" aria-label="Edit"><mat-icon>edit</mat-icon></button>
              <button mat-icon-button *appCan="P.doctors.manageSchedule" (click)="deleteSchedule(row)" aria-label="Delete"><mat-icon>delete</mat-icon></button>
            </ng-template>
          </app-data-table>
        </mat-tab>
        <mat-tab label="Leave">
          <div class="tab-actions"><button mat-flat-button *appCan="P.doctors.manageSchedule" (click)="editLeave()"><mat-icon>add</mat-icon>Add leave</button></div>
          <app-data-table [columns]="leaveColumns" [load]="loadLeaves" [refresh]="refresh()" [searchable]="false" emptyText="No leave recorded.">
            <ng-template #rowActions let-row>
              <button mat-icon-button *appCan="P.doctors.manageSchedule" (click)="editLeave(row)" aria-label="Edit"><mat-icon>edit</mat-icon></button>
              <button mat-icon-button *appCan="P.doctors.manageSchedule" (click)="deleteLeave(row)" aria-label="Delete"><mat-icon>delete</mat-icon></button>
            </ng-template>
          </app-data-table>
        </mat-tab>
        <mat-tab label="Free slots">
          <div class="filter-row">
            <mat-form-field appearance="outline"><mat-label>Date</mat-label><input matInput type="date" [(ngModel)]="slotDate" (change)="loadSlots()" /></mat-form-field>
          </div>
          @if (slots(); as s) {
            @if (s.onLeave) { <p>On leave this day.</p> }
            <div class="slot-grid">
              @for (slot of s.slots; track slot.startTime) { <span class="slot">{{ slot.startTime.slice(0, 5) }}</span> } @empty { <p>No free slots.</p> }
            </div>
          }
        </mat-tab>
      </mat-tab-group>
    }
  `,
})
export class DoctorDetailPage implements OnInit {
  private readonly client = inject(DoctorClient);
  private readonly forms = inject(FormDialogService);
  private readonly dialogs = inject(DialogService);
  private readonly notify = inject(NotifyService);
  private readonly router = inject(Router);
  private readonly formLists = doctorFormLists();
  readonly id = input.required<string>();
  protected readonly P = P;
  protected readonly doctor = signal<DoctorDto | null>(null);
  protected readonly slots = signal<DoctorAvailabilityDto | null>(null);
  protected readonly refresh = signal(0);
  protected slotDate = today();

  protected readonly scheduleColumns: Column<DoctorScheduleDto>[] = [
    { key: 'dayOfWeek', label: 'Day', value: (s) => LISTS.weekday[s.dayOfWeek]?.label },
    { key: 'startTime', label: 'From', type: 'time' }, { key: 'endTime', label: 'To', type: 'time' },
    { key: 'roomNumber', label: 'Room' }, { key: 'maxPatients', label: 'Max patients' },
    { key: 'isActive', label: 'Status', type: 'status', value: (s) => (s.isActive ? 'Active' : 'Inactive') },
  ];
  protected readonly leaveColumns: Column<DoctorLeaveDto>[] = [
    { key: 'fromDate', label: 'From', type: 'date' }, { key: 'toDate', label: 'To', type: 'date' }, { key: 'reason', label: 'Reason' },
  ];
  protected readonly loadSchedules = () => this.client.listDoctorSchedules(this.id());
  protected readonly loadLeaves = () => this.client.listDoctorLeaves(this.id());

  ngOnInit(): void {
    this.client.getDoctorById(this.id()).subscribe((d) => this.doctor.set(d));
    this.loadSlots();
  }

  protected loadSlots(): void {
    this.client.getDoctorSlots(this.id(), { date: this.slotDate }).subscribe((s) => this.slots.set(s));
  }

  protected edit(d: DoctorDto): void {
    this.formLists(d.specialization).subscribe((lists) =>
      this.forms.open({
        title: 'Edit doctor',
        fields: [...doctorFields(lists).map((f) => (f.key === 'userId' && d.userId ? { ...f, lookupLabel: 'Linked (type to change)' } : f)), { key: 'isActive', label: 'Active', type: 'checkbox' }],
        value: { ...d },
        submit: (v) => this.client.updateDoctor(d.id, v as never),
      }, '860px').subscribe((updated) => { this.doctor.set(updated); this.notify.success('Doctor updated.'); }));
  }

  protected remove(d: DoctorDto): void {
    this.dialogs.delete(`Dr ${d.fullName}`, () => this.client.deleteDoctor(d.id), 'Their past appointments and visits stay on record.')
      .subscribe(() => void this.router.navigate(['/doctors']));
  }

  protected editSchedule(row?: DoctorScheduleDto): void {
    if (row) { this.client.getDoctorScheduleById(this.id(), row.id).subscribe((fresh) => this.openSchedule(fresh)); return; }
    this.openSchedule();
  }

  private openSchedule(row?: DoctorScheduleDto): void {
    this.forms.open({
      title: row ? 'Edit session' : 'Add consulting session',
      fields: row ? [...SCHEDULE_FIELDS, { key: 'isActive', label: 'Active', type: 'checkbox' }] : SCHEDULE_FIELDS,
      value: row ? { ...row } : { dayOfWeek: 1, startTime: '09:00', endTime: '13:00' },
      submit: (v) => (row ? this.client.updateDoctorSchedule(this.id(), row.id, v as never) : this.client.createDoctorSchedule(this.id(), v as never)),
    }).subscribe(() => this.saved());
  }

  protected deleteSchedule(row: DoctorScheduleDto): void {
    this.dialogs.confirm({ title: 'Remove session?', message: 'Booked appointments are not affected.', confirmText: 'Remove', danger: true })
      .subscribe((ok) => ok && this.client.deleteDoctorSchedule(this.id(), row.id).subscribe(() => this.saved()));
  }

  protected editLeave(row?: DoctorLeaveDto): void {
    if (row) { this.client.getDoctorLeaveById(this.id(), row.id).subscribe((fresh) => this.openLeave(fresh)); return; }
    this.openLeave();
  }

  private openLeave(row?: DoctorLeaveDto): void {
    this.forms.open({
      title: row ? 'Edit leave' : 'Add leave',
      fields: LEAVE_FIELDS,
      value: row ? { ...row } : { fromDate: today(), toDate: today() },
      submit: (v) => (row ? this.client.updateDoctorLeave(this.id(), row.id, v as never) : this.client.createDoctorLeave(this.id(), v as never)),
    }).subscribe(() => this.saved());
  }

  protected deleteLeave(row: DoctorLeaveDto): void {
    this.dialogs.confirm({ title: 'Remove leave?', message: `${formatValue(row.fromDate, 'date')} to ${formatValue(row.toDate, 'date')}`, confirmText: 'Remove', danger: true })
      .subscribe((ok) => ok && this.client.deleteDoctorLeave(this.id(), row.id).subscribe(() => this.saved()));
  }

  private saved(): void {
    this.refresh.update((n) => n + 1);
    this.loadSlots();
    this.notify.success('Saved.');
  }
}
