import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { PatientClient } from '../../api/clients/patient.client';
import { AppointmentClient } from '../../api/clients/appointment.client';
import { PatientDto } from '../../api/models/patient';
import { AppointmentDto } from '../../api/models/appointment';
import { PageHeader, StatusChip, formatValue, today } from '../../shared/ui';
import { DialogService } from '../../shared/dialogs';
import { NotifyService } from '../../shared/notify.service';
import { ApiProblem } from '../../api/api-types';
import { AuthService } from '../../core/auth/auth.service';

/** The patient portal: own profile and appointments. The server limits every call to the patient's own records. */
@Component({
  selector: 'app-portal',
  imports: [MatCardModule, MatButtonModule, MatIconModule, RouterLink, PageHeader, StatusChip],
  template: `
    <app-page-header [title]="'Hello, ' + (auth.user()?.fullName ?? '')" [subtitle]="me()?.patientNumber">
      <a mat-flat-button routerLink="/portal/book"><mat-icon>event</mat-icon>Book an appointment</a>
    </app-page-header>
    @if (!auth.user()?.patientId) {
      <mat-card class="detail-card"><p>Your account is not linked to a hospital record yet. Please visit the reception desk with an ID proof to link it.</p></mat-card>
    }
    <h2 class="section-title">Upcoming appointments</h2>
    <div class="card-grid">
      @for (a of upcoming(); track a.id) {
        <mat-card>
          <mat-card-header>
            <mat-card-title>{{ fmt(a.appointmentDate, 'date') }} at {{ a.startTime.slice(0, 5) }}</mat-card-title>
            <mat-card-subtitle>{{ a.doctorName }} · {{ a.departmentName }}</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            <p>Token {{ a.tokenNumber }} · {{ a.appointmentNumber }} <app-status [value]="a.status" /></p>
            @if (a.roomNumber) { <p>Room {{ a.roomNumber }}</p> }
          </mat-card-content>
          @if (a.status === 'Scheduled') {
            <mat-card-actions><button mat-button class="danger" (click)="cancel(a)">Cancel</button></mat-card-actions>
          }
        </mat-card>
      } @empty { <p>No upcoming appointments.</p> }
    </div>
    <h2 class="section-title">Past visits</h2>
    <table class="simple-table">
      <thead><tr><th>Date</th><th>Doctor</th><th>Status</th></tr></thead>
      <tbody>@for (a of past(); track a.id) {
        <tr><td>{{ fmt(a.appointmentDate, 'date') }}</td><td>{{ a.doctorName }}</td><td><app-status [value]="a.status" /></td></tr>
      } @empty { <tr><td colspan="3" class="empty">No past visits.</td></tr> }</tbody>
    </table>
    @if (me(); as p) {
      <h2 class="section-title">My details</h2>
      <mat-card class="detail-card">
        <dl class="details compact">
          <dt>Date of birth</dt><dd>{{ fmt(p.dateOfBirth, 'date') }}</dd><dt>Blood group</dt><dd>{{ p.bloodGroup ?? '-' }}</dd>
          <dt>Mobile</dt><dd>{{ p.phone }}</dd><dt>Email</dt><dd>{{ p.email ?? '-' }}</dd>
        </dl>
        <p class="muted">To change these details, please contact the reception desk.</p>
      </mat-card>
    }
  `,
})
export class PortalPage implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly patients = inject(PatientClient);
  private readonly appointments = inject(AppointmentClient);
  private readonly dialogs = inject(DialogService);
  private readonly notify = inject(NotifyService);
  protected readonly fmt = formatValue;
  protected readonly me = signal<PatientDto | null>(null);
  protected readonly upcoming = signal<AppointmentDto[]>([]);
  protected readonly past = signal<AppointmentDto[]>([]);

  ngOnInit(): void {
    if (this.auth.user()?.patientId) {
      this.patients.getMyPatientRecord().subscribe({ next: (p) => this.me.set(p), error: () => undefined });
    }
    this.load();
  }

  private load(): void {
    this.appointments.getMyAppointments({ pageSize: 100, sortBy: 'AppointmentDate', sortDirection: 'desc' }).subscribe((page) => {
      const t = today();
      this.upcoming.set(page.items.filter((a) => a.appointmentDate >= t && a.status === 'Scheduled').reverse());
      this.past.set(page.items.filter((a) => a.appointmentDate < t || a.status !== 'Scheduled'));
    });
  }

  protected cancel(a: AppointmentDto): void {
    this.dialogs.reason({ title: 'Cancel appointment?', message: `${formatValue(a.appointmentDate, 'date')} at ${a.startTime.slice(0, 5)} with Dr ${a.doctorName}.`, reasonLabel: 'Reason', confirmText: 'Cancel appointment', danger: true })
      .subscribe((reason) => reason && this.appointments.cancelAppointment(a.id, { reason }).subscribe({
        next: () => { this.notify.success('Appointment cancelled.'); this.load(); },
        error: (e: ApiProblem) => this.notify.error(e.message),
      }));
  }
}
