import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatTabsModule } from '@angular/material/tabs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ReportingClient } from '../../api/clients/reporting.client';
import { AppointmentsByDoctorReportDto, LabTurnaroundReportDto, OccupancyReportDto, RevenueReportDto } from '../../api/models/reporting';
import { AuthService } from '../../core/auth/auth.service';
import { P } from '../../core/auth/permissions';
import { PageHeader, addDays, formatValue, today } from '../../shared/ui';

@Component({
  selector: 'app-reports',
  imports: [FormsModule, MatTabsModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule, MatCardModule, MatProgressBarModule, PageHeader],
  template: `
    <app-page-header title="Reports" subtitle="Dates are hospital local time" />
    <div class="filter-row">
      <mat-form-field appearance="outline"><mat-label>From</mat-label><input matInput type="date" [(ngModel)]="from" /></mat-form-field>
      <mat-form-field appearance="outline"><mat-label>To</mat-label><input matInput type="date" [(ngModel)]="to" /></mat-form-field>
      <mat-form-field appearance="outline"><mat-label>Revenue by</mat-label>
        <mat-select [(ngModel)]="groupBy"><mat-option value="Day">Day</mat-option><mat-option value="Month">Month</mat-option></mat-select>
      </mat-form-field>
      <button mat-flat-button (click)="run()">Run</button>
    </div>
    @if (loading()) { <mat-progress-bar mode="indeterminate" /> }
    @if (error()) { <p class="form-error">{{ error() }}</p> }
    <mat-tab-group animationDuration="0">
      @if (canFinance()) {
        <mat-tab label="Revenue">
          @if (revenue(); as r) {
            <section class="tiles small">
              <div class="tile"><span class="tile-value">{{ money(r.totalInvoiced) }}</span><span class="tile-label">Invoiced</span></div>
              <div class="tile"><span class="tile-value">{{ money(r.totalCollected) }}</span><span class="tile-label">Collected</span></div>
              <div class="tile"><span class="tile-value">{{ money(r.totalRefunded) }}</span><span class="tile-label">Refunded</span></div>
            </section>
            <table class="simple-table">
              <thead><tr><th>Period</th><th class="num">Invoiced</th><th class="num">Collected</th><th class="num">Refunded</th><th class="num">Net</th></tr></thead>
              <tbody>@for (p of r.periods; track p.period) {
                <tr><td>{{ p.period }}</td><td class="num">{{ money(p.invoiced) }}</td><td class="num">{{ money(p.collected) }}</td><td class="num">{{ money(p.refunded) }}</td><td class="num">{{ money(p.netCollected) }}</td></tr>
              } @empty { <tr><td colspan="5" class="empty">No activity in this period.</td></tr> }</tbody>
            </table>
            <div class="two-col">
              <table class="simple-table">
                <thead><tr><th>Invoice type</th><th class="num">Invoices</th><th class="num">Amount</th></tr></thead>
                <tbody>@for (t of r.byInvoiceType; track t.invoiceType) { <tr><td>{{ t.invoiceType }}</td><td class="num">{{ t.invoices }}</td><td class="num">{{ money(t.amount) }}</td></tr> }</tbody>
              </table>
              <table class="simple-table">
                <thead><tr><th>Payment method</th><th class="num">Payments</th><th class="num">Amount</th></tr></thead>
                <tbody>@for (m of r.byPaymentMethod; track m.method) { <tr><td>{{ m.method }}</td><td class="num">{{ m.payments }}</td><td class="num">{{ money(m.amount) }}</td></tr> }</tbody>
              </table>
            </div>
          }
        </mat-tab>
      }
      <mat-tab label="Appointments by doctor">
        @if (appointments(); as a) {
          <table class="simple-table">
            <thead><tr><th>Doctor</th><th class="num">Booked</th><th class="num">Checked in</th><th class="num">Completed</th><th class="num">Cancelled</th><th class="num">No-show</th><th class="num">Completion</th><th class="num">Avg wait (min)</th></tr></thead>
            <tbody>@for (d of a.doctors; track d.doctorId) {
              <tr><td>{{ d.doctorName }}</td><td class="num">{{ d.booked }}</td><td class="num">{{ d.checkedIn }}</td><td class="num">{{ d.completed }}</td><td class="num">{{ d.cancelled }}</td><td class="num">{{ d.noShow }}</td>
                <td class="num">{{ d.completionRate === null ? '-' : (d.completionRate * 100).toFixed(0) + '%' }}</td><td class="num">{{ d.avgWaitMinutes ?? '-' }}</td></tr>
            } @empty { <tr><td colspan="8" class="empty">No appointments in this period.</td></tr> }</tbody>
          </table>
        }
      </mat-tab>
      <mat-tab label="Bed occupancy">
        @if (occupancy(); as o) {
          <section class="tiles small">
            <div class="tile"><span class="tile-value">{{ o.currentInpatients }}</span><span class="tile-label">In-patients now</span></div>
            <div class="tile"><span class="tile-value">{{ o.discharges }}</span><span class="tile-label">Discharges</span></div>
            <div class="tile"><span class="tile-value">{{ o.avgLengthOfStayDays ?? '-' }}</span><span class="tile-label">Avg stay (days)</span></div>
          </section>
          <div class="two-col">
            <table class="simple-table">
              <thead><tr><th>Ward</th><th class="num">In-patients</th></tr></thead>
              <tbody>@for (w of o.currentByWard; track w.wardName) { <tr><td>{{ w.wardName }}</td><td class="num">{{ w.inpatients }}</td></tr> }</tbody>
            </table>
            <table class="simple-table">
              <thead><tr><th>Date</th><th class="num">Admissions</th><th class="num">Discharges</th><th class="num">Census</th></tr></thead>
              <tbody>@for (d of o.days; track d.date) { <tr><td>{{ date(d.date) }}</td><td class="num">{{ d.admissions }}</td><td class="num">{{ d.discharges }}</td><td class="num">{{ d.census }}</td></tr> }</tbody>
            </table>
          </div>
        }
      </mat-tab>
      <mat-tab label="Lab turnaround">
        @if (lab(); as l) {
          <section class="tiles small">
            <div class="tile"><span class="tile-value">{{ l.summary.orders }}</span><span class="tile-label">Orders</span></div>
            <div class="tile"><span class="tile-value">{{ l.summary.pending }}</span><span class="tile-label">Pending</span></div>
            <div class="tile"><span class="tile-value">{{ l.summary.medianHours ?? '-' }}</span><span class="tile-label">Median hours</span></div>
            <div class="tile"><span class="tile-value">{{ l.summary.p90Hours ?? '-' }}</span><span class="tile-label">90th percentile hours</span></div>
          </section>
          <table class="simple-table">
            <thead><tr><th>Date</th><th class="num">Orders</th><th class="num">Completed</th><th class="num">Avg hours</th></tr></thead>
            <tbody>@for (d of l.days; track d.date) { <tr><td>{{ date(d.date) }}</td><td class="num">{{ d.orders }}</td><td class="num">{{ d.completed }}</td><td class="num">{{ d.avgHours ?? '-' }}</td></tr> }</tbody>
          </table>
        }
      </mat-tab>
    </mat-tab-group>
  `,
})
export class ReportsPage {
  private readonly client = inject(ReportingClient);
  private readonly auth = inject(AuthService);
  protected readonly canFinance = computed(() => this.auth.hasPermission(P.reports.financial));
  protected from = addDays(today(), -29);
  protected to = today();
  protected groupBy = 'Day';
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly revenue = signal<RevenueReportDto | null>(null);
  protected readonly appointments = signal<AppointmentsByDoctorReportDto | null>(null);
  protected readonly occupancy = signal<OccupancyReportDto | null>(null);
  protected readonly lab = signal<LabTurnaroundReportDto | null>(null);
  protected readonly money = (v: number) => formatValue(v, 'money');
  protected readonly date = (v: string) => formatValue(v, 'date');

  constructor() {
    this.run();
  }

  protected run(): void {
    const range = { from: this.from, to: this.to };
    this.loading.set(true);
    this.error.set(null);
    let pending = this.canFinance() ? 4 : 3;
    const done = () => --pending === 0 && this.loading.set(false);
    const fail = (e: Error) => { this.error.set(e.message); done(); };
    if (this.canFinance()) this.client.getRevenueReport({ ...range, groupBy: this.groupBy }).subscribe({ next: (r) => { this.revenue.set(r); done(); }, error: fail });
    this.client.getAppointmentsByDoctor(range).subscribe({ next: (r) => { this.appointments.set(r); done(); }, error: fail });
    this.client.getOccupancyReport(range).subscribe({ next: (r) => { this.occupancy.set(r); done(); }, error: fail });
    this.client.getLabTurnaroundReport(range).subscribe({ next: (r) => { this.lab.set(r); done(); }, error: fail });
  }
}
