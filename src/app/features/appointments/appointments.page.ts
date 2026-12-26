import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatMenuModule } from '@angular/material/menu';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatCardModule } from '@angular/material/card';
import { Observable } from 'rxjs';
import { AppointmentClient } from '../../api/clients/appointment.client';
import { AppointmentDto, DoctorDayAvailabilityDto } from '../../api/models/appointment';
import { Column, DataTable, ListQuery } from '../../shared/data-table';
import { FormDialogService, Option } from '../../shared/form-dialog';
import { CanDirective, PageHeader, StatusChip, formatValue, today } from '../../shared/ui';
import { DialogService } from '../../shared/dialogs';
import { NotifyService } from '../../shared/notify.service';
import { DetailsDialogService } from '../../shared/details-dialog';
import { LISTS, Lookups } from '../../shared/lookups';
import { P } from '../../core/auth/permissions';
import { AuthService } from '../../core/auth/auth.service';
import { ApiProblem } from '../../api/api-types';

const STATUSES = ['Scheduled', 'CheckedIn', 'Completed', 'Cancelled', 'NoShow'];

/** Shared actions on one appointment (reschedule, cancel), used by the list, the queue and the portal. */
export function appointmentActions(client: AppointmentClient, forms: FormDialogService, dialogs: DialogService, notify: NotifyService) {
  return {
    reschedule: (a: AppointmentDto, done: () => void) =>
      forms.open({
        title: `Reschedule ${a.appointmentNumber}`,
        fields: [
          { key: 'appointmentDate', label: 'New date', type: 'date', required: true },
          { key: 'startTime', label: 'New time (a free slot)', type: 'time', required: true, hint: 'Pick a time from the doctor\'s free slots' },
        ],
        value: { appointmentDate: a.appointmentDate, startTime: a.startTime, rowVersion: a.rowVersion },
        submit: (v) => client.rescheduleAppointment(a.id, v as never),
      }, '480px').subscribe(() => { notify.success('Appointment rescheduled.'); done(); }),
    cancel: (a: AppointmentDto, done: () => void) =>
      dialogs.reason({ title: `Cancel ${a.appointmentNumber}?`, message: `${a.patientName} with ${a.doctorName} on ${formatValue(a.appointmentDate, 'date')} at ${a.startTime.slice(0, 5)}.`, reasonLabel: 'Reason', confirmText: 'Cancel appointment', danger: true })
        .subscribe((reason) => reason && client.cancelAppointment(a.id, { reason }).subscribe({
          next: () => { notify.success('Appointment cancelled.'); done(); },
          error: (e: ApiProblem) => notify.error(e.message),
        })),
  };
}

@Component({
  selector: 'app-appointments',
  imports: [DataTable, PageHeader, CanDirective, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatMenuModule, RouterLink, FormsModule],
  template: `
    <app-page-header title="Appointments">
      <a mat-stroked-button routerLink="/appointments/queue"><mat-icon>format_list_numbered</mat-icon>Doctor queue</a>
      <a mat-flat-button *appCan="P.appointments.write" routerLink="/appointments/book"><mat-icon>add</mat-icon>Book appointment</a>
    </app-page-header>
    <app-data-table [columns]="columns" [load]="load" [refresh]="refresh()" [rowClick]="view" searchPlaceholder="Search by patient, number or doctor">
      <ng-container filters>
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>From</mat-label><input matInput type="date" [ngModel]="from()" (ngModelChange)="from.set($event); bump()" /></mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>To</mat-label><input matInput type="date" [ngModel]="to()" (ngModelChange)="to.set($event); bump()" /></mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>Status</mat-label>
          <mat-select [ngModel]="status()" (ngModelChange)="status.set($event); bump()">
            <mat-option [value]="null">All</mat-option>
            @for (s of statuses; track s) { <mat-option [value]="s">{{ s }}</mat-option> }
          </mat-select>
        </mat-form-field>
      </ng-container>
      <ng-template #rowActions let-row>
        @if (row.status === 'Scheduled') {
          <button mat-icon-button [matMenuTriggerFor]="menu" (click)="$event.stopPropagation()" aria-label="Actions"><mat-icon>more_vert</mat-icon></button>
          <mat-menu #menu="matMenu">
            <button mat-menu-item *appCan="P.appointments.write" (click)="checkIn(row)"><mat-icon>how_to_reg</mat-icon>Check in</button>
            <button mat-menu-item *appCan="P.appointments.write" (click)="actions.reschedule(row, bump)"><mat-icon>schedule</mat-icon>Reschedule</button>
            <button mat-menu-item *appCan="P.appointments.write" (click)="noShow(row)"><mat-icon>person_off</mat-icon>Mark no-show</button>
            <button mat-menu-item *appCan="P.appointments.cancel" (click)="actions.cancel(row, bump)"><mat-icon>cancel</mat-icon>Cancel</button>
          </mat-menu>
        }
      </ng-template>
    </app-data-table>
  `,
})
export class AppointmentsPage {
  private readonly client = inject(AppointmentClient);
  private readonly notify = inject(NotifyService);
  protected readonly actions = appointmentActions(this.client, inject(FormDialogService), inject(DialogService), this.notify);
  protected readonly P = P;
  protected readonly statuses = STATUSES;
  protected readonly refresh = signal(0);
  protected readonly from = signal<string | null>(today());
  protected readonly to = signal<string | null>(null);
  protected readonly status = signal<string | null>(null);
  protected readonly bump = () => this.refresh.update((n) => n + 1);

  protected readonly columns: Column<AppointmentDto>[] = [
    { key: 'appointmentNumber', label: 'No.' },
    { key: 'appointmentDate', label: 'Date', type: 'date' },
    { key: 'startTime', label: 'Time', type: 'time' },
    { key: 'tokenNumber', label: 'Token' },
    { key: 'patientName', label: 'Patient' },
    { key: 'doctorName', label: 'Doctor' },
    { key: 'visitType', label: 'Visit' },
    { key: 'status', label: 'Status', type: 'status' },
  ];

  private readonly details = inject(DetailsDialogService);
  protected readonly view = (a: AppointmentDto) => this.details.open<AppointmentDto>({
    title: `Appointment ${a.appointmentNumber}`,
    load: () => this.client.getAppointmentById(a.id),
    fields: [
      { label: 'Status', key: 'status', type: 'status' }, { label: 'Token', key: 'tokenNumber' }, { label: 'Patient', key: 'patientName' }, { label: 'Phone', key: 'patientPhone' },
      { label: 'Doctor', key: 'doctorName' }, { label: 'Department', key: 'departmentName' }, { label: 'Date', key: 'appointmentDate', type: 'date' },
      { label: 'Time', value: (x) => `${x.startTime.slice(0, 5)} to ${x.endTime.slice(0, 5)}` }, { label: 'Visit type', key: 'visitType' }, { label: 'Booked via', key: 'source' },
      { label: 'Room', key: 'roomNumber' }, { label: 'Fee', key: 'consultationFee', type: 'money' }, { label: 'Checked in', key: 'checkedInAt', type: 'datetime' },
      { label: 'Completed', key: 'completedAt', type: 'datetime' }, { label: 'Cancelled', key: 'cancelledAt', type: 'datetime' }, { label: 'Cancel reason', key: 'cancelReason' },
      { label: 'Reminder sent', key: 'reminderSentAt', type: 'datetime' }, { label: 'Reason for visit', key: 'reason' },
    ],
  });

  protected readonly load = (q: ListQuery) =>
    this.client.listAppointments({ ...q, appointmentDateFrom: this.from() ?? undefined, appointmentDateTo: this.to() ?? undefined, status: this.status() ?? undefined });

  protected checkIn(a: AppointmentDto): void {
    this.client.checkInAppointment(a.id).subscribe({ next: () => { this.notify.success(`${a.patientName} checked in (token ${a.tokenNumber}).`); this.bump(); }, error: (e: ApiProblem) => this.notify.error(e.message) });
  }

  protected noShow(a: AppointmentDto): void {
    this.client.markNoShow(a.id).subscribe({ next: () => { this.notify.success('Marked as no-show.'); this.bump(); }, error: (e: ApiProblem) => this.notify.error(e.message) });
  }
}

/**
 * Booking: choose patient (staff only), doctor and date, then a free slot. Patients book for
 * themselves from the portal, where the patient field is hidden and the server uses their record.
 */
@Component({
  selector: 'app-book-appointment',
  imports: [FormsModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatAutocompleteModule, MatCardModule, PageHeader],
  template: `
    <app-page-header title="Book an appointment" />
    <mat-card class="detail-card">
      <div class="form-grid">
        @if (!auth.isPatient()) {
          <mat-form-field>
            <mat-label>Patient</mat-label>
            <input matInput [matAutocomplete]="pAuto" [ngModel]="patientText()" (ngModelChange)="searchPatients($event)" autocomplete="off" />
            <mat-autocomplete #pAuto="matAutocomplete" (optionSelected)="patient.set($event.option.value); patientText.set($event.option.value.label)">
              @for (o of patientOptions(); track o.value) { <mat-option [value]="o">{{ o.label }}</mat-option> }
            </mat-autocomplete>
            <mat-hint>Name, patient number or phone</mat-hint>
          </mat-form-field>
        }
        <mat-form-field>
          <mat-label>Doctor</mat-label>
          <input matInput [matAutocomplete]="dAuto" [ngModel]="doctorText()" (ngModelChange)="searchDoctors($event)" autocomplete="off" />
          <mat-autocomplete #dAuto="matAutocomplete" (optionSelected)="pickDoctor($event.option.value)">
            @for (o of doctorOptions(); track o.value) { <mat-option [value]="o">{{ o.label }}</mat-option> }
          </mat-autocomplete>
          <mat-hint>Name, department or specialization</mat-hint>
        </mat-form-field>
        <mat-form-field><mat-label>Date</mat-label><input matInput type="date" [min]="minDate" [ngModel]="date()" (ngModelChange)="date.set($event); loadSlots()" /></mat-form-field>
        <mat-form-field><mat-label>Visit type</mat-label>
          <mat-select [(ngModel)]="visitType">@for (v of visitTypes; track v) { <mat-option [value]="v">{{ v }}</mat-option> }</mat-select>
        </mat-form-field>
        <mat-form-field class="wide"><mat-label>Reason for visit</mat-label><textarea matInput [(ngModel)]="reason" rows="2" maxlength="500"></textarea></mat-form-field>
      </div>

      @if (availability(); as a) {
        <h3>{{ a.doctorName }} · {{ a.departmentName }} · fee {{ money(a.consultationFee) }}</h3>
        @if (a.onLeave) { <p class="form-error">The doctor is on leave on this date.</p> }
        <div class="slot-grid" role="listbox" aria-label="Time slots">
          @for (s of a.slots; track s.startTime) {
            <button type="button" class="slot" role="option" [disabled]="!s.isAvailable" [class.selected]="slot() === s.startTime" [attr.aria-selected]="slot() === s.startTime"
                    (click)="slot.set(s.startTime)">{{ s.startTime.slice(0, 5) }}</button>
          } @empty { <p>No consulting sessions on this date.</p> }
        </div>
      }
      @if (error()) { <p class="form-error" role="alert">{{ error() }}</p> }
      <div class="form-actions">
        <button mat-flat-button [disabled]="!canBook() || busy()" (click)="book()"><mat-icon>event_available</mat-icon>Book</button>
      </div>
    </mat-card>
  `,
})
export class BookAppointmentPage implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly client = inject(AppointmentClient);
  private readonly lookups = inject(Lookups);
  private readonly notify = inject(NotifyService);
  private readonly router = inject(Router);
  readonly patientId = input<string>();

  protected readonly visitTypes = LISTS.visitType;
  protected readonly minDate = today();
  protected readonly patient = signal<Option | null>(null);
  protected readonly patientText = signal('');
  protected readonly patientOptions = signal<Option[]>([]);
  protected readonly doctor = signal<Option | null>(null);
  protected readonly doctorText = signal('');
  protected readonly doctorOptions = signal<Option[]>([]);
  protected readonly date = signal(today());
  protected readonly availability = signal<DoctorDayAvailabilityDto | null>(null);
  protected readonly slot = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected visitType = 'New';
  protected reason = '';
  protected readonly money = (v: number) => formatValue(v, 'money');
  protected readonly canBook = computed(() => !!this.doctor() && !!this.slot() && (this.auth.isPatient() || !!this.patient()));

  ngOnInit(): void {
    const id = this.patientId();
    if (id) {
      this.patient.set({ value: id, label: 'Selected patient' });
      this.patientText.set('Selected patient');
    }
  }

  protected searchPatients(term: string): void {
    this.patientText.set(term);
    this.patient.set(null);
    if (term.trim().length >= 2) this.lookups.patient(term.trim()).subscribe((o) => this.patientOptions.set(o));
  }

  protected searchDoctors(term: string): void {
    this.doctorText.set(term);
    if (term.trim().length >= 2) this.lookups.doctor(term.trim()).subscribe((o) => this.doctorOptions.set(o));
  }

  protected pickDoctor(o: Option): void {
    this.doctor.set(o);
    this.doctorText.set(o.label);
    this.loadSlots();
  }

  protected loadSlots(): void {
    const d = this.doctor();
    this.slot.set(null);
    if (!d) return;
    this.client.getAvailability({ doctorId: String(d.value), date: this.date() }).subscribe({
      next: (a) => this.availability.set(a),
      error: (e: ApiProblem) => this.error.set(e.message),
    });
  }

  protected book(): void {
    this.busy.set(true);
    this.error.set(null);
    this.client.bookAppointment({
      patientId: this.auth.isPatient() ? null : String(this.patient()!.value),
      doctorId: String(this.doctor()!.value),
      appointmentDate: this.date(),
      startTime: this.slot()!,
      visitType: this.visitType,
      reason: this.reason.trim() || null,
    }).subscribe({
      next: (a) => {
        this.notify.success(`Booked ${a.appointmentNumber}: token ${a.tokenNumber} at ${a.startTime.slice(0, 5)}.`);
        void this.router.navigate([this.auth.isPatient() ? '/portal' : '/appointments']);
      },
      error: (e: ApiProblem) => {
        this.busy.set(false);
        this.error.set(e.message);
        if (e.status === 409) this.loadSlots(); // someone else took the slot
      },
    });
  }
}

/** A doctor's day in token order, for reception and the doctor's assistant. */
@Component({
  selector: 'app-doctor-queue',
  imports: [FormsModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule, MatAutocompleteModule, PageHeader, StatusChip, CanDirective],
  template: `
    <app-page-header title="Doctor queue" [subtitle]="doctorText() ? doctorText() + ' · ' + dateLabel() : 'Pick a doctor and date'">
      <button mat-stroked-button (click)="load()" [disabled]="!doctorId()"><mat-icon>refresh</mat-icon>Refresh</button>
    </app-page-header>
    <div class="filter-row">
      <mat-form-field appearance="outline">
        <mat-label>Doctor</mat-label>
        <input matInput [matAutocomplete]="dAuto" [ngModel]="doctorText()" (ngModelChange)="search($event)" autocomplete="off" />
        <mat-autocomplete #dAuto="matAutocomplete" (optionSelected)="pick($event.option.value)">
          @for (o of options(); track o.value) { <mat-option [value]="o">{{ o.label }}</mat-option> }
        </mat-autocomplete>
      </mat-form-field>
      <mat-form-field appearance="outline"><mat-label>Date</mat-label><input matInput type="date" [ngModel]="date()" (ngModelChange)="date.set($event); load()" /></mat-form-field>
    </div>
    <table class="simple-table">
      <thead><tr><th>Token</th><th>Time</th><th>Patient</th><th>Visit</th><th>Status</th><th></th></tr></thead>
      <tbody>
        @for (a of queue(); track a.id) {
          <tr>
            <td><strong>{{ a.tokenNumber }}</strong></td><td>{{ a.startTime.slice(0, 5) }}</td><td>{{ a.patientName }}</td><td>{{ a.visitType }}</td>
            <td><app-status [value]="a.status" /></td>
            <td class="row-actions">
              @if (a.status === 'Scheduled') {
                <button mat-stroked-button *appCan="P.appointments.write" (click)="checkIn(a)">Check in</button>
                <button mat-button *appCan="P.appointments.write" (click)="noShow(a)">No-show</button>
              }
            </td>
          </tr>
        } @empty { <tr><td colspan="6" class="empty">No appointments.</td></tr> }
      </tbody>
    </table>
  `,
})
export class DoctorQueuePage implements OnInit {
  private readonly client = inject(AppointmentClient);
  private readonly lookups = inject(Lookups);
  private readonly notify = inject(NotifyService);
  private readonly auth = inject(AuthService);
  protected readonly P = P;
  protected readonly doctorId = signal<string | null>(null);
  protected readonly doctorText = signal('');
  protected readonly options = signal<Option[]>([]);
  protected readonly date = signal(today());
  protected readonly queue = signal<AppointmentDto[]>([]);
  protected readonly dateLabel = computed(() => formatValue(this.date(), 'date'));

  ngOnInit(): void {
    // Doctors open their own queue.
    const own = this.auth.user()?.doctorId;
    if (own) {
      this.doctorId.set(own);
      this.doctorText.set('My queue');
      this.load();
    }
  }

  protected search(term: string): void {
    this.doctorText.set(term);
    if (term.trim().length >= 2) this.lookups.doctor(term.trim()).subscribe((o) => this.options.set(o));
  }

  protected pick(o: Option): void {
    this.doctorId.set(String(o.value));
    this.doctorText.set(o.label);
    this.load();
  }

  protected load(): void {
    const id = this.doctorId();
    if (id) this.client.getDoctorQueue({ doctorId: id, date: this.date() }).subscribe((q) => this.queue.set(q));
  }

  protected checkIn(a: AppointmentDto): void {
    this.act(this.client.checkInAppointment(a.id), `${a.patientName} checked in.`);
  }

  protected noShow(a: AppointmentDto): void {
    this.act(this.client.markNoShow(a.id), 'Marked as no-show.');
  }

  private act(call: Observable<unknown>, message: string): void {
    call.subscribe({ next: () => { this.notify.success(message); this.load(); }, error: (e: ApiProblem) => this.notify.error(e.message) });
  }
}
