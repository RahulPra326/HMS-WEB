import { Component, WritableSignal, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatTabsModule } from '@angular/material/tabs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { EMPTY, Observable, catchError, finalize, merge, tap } from 'rxjs';
import { PharmacyClient } from '../../api/clients/pharmacy.client';
import { StockReportDto } from '../../api/models/pharmacy';
import { ReportingClient } from '../../api/clients/reporting.client';
import { AppointmentsByDoctorReportDto, DoctorPerformanceReportDto, LabTurnaroundReportDto, OccupancyReportDto, PatientReportDto, RevenueReportDto } from '../../api/models/reporting';
import { AuthService } from '../../core/auth/auth.service';
import { P } from '../../core/auth/permissions';
import { CsvCell, saveCsv } from '../../shared/csv';
import { PageHeader, StatusChip, addDays, formatValue, today } from '../../shared/ui';

@Component({
  selector: 'app-reports',
  imports: [FormsModule, MatTabsModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule, MatCardModule, MatProgressBarModule, MatIconModule, PageHeader, StatusChip],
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
            <div class="tab-actions"><button mat-stroked-button (click)="export('revenue')"><mat-icon>download</mat-icon>Download CSV</button></div>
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
          <div class="tab-actions"><button mat-stroked-button (click)="export('appointments')"><mat-icon>download</mat-icon>Download CSV</button></div>
          <table class="simple-table">
            <thead><tr><th>Doctor</th><th class="num">Booked</th><th class="num">Checked in</th><th class="num">Completed</th><th class="num">Cancelled</th><th class="num">No-show</th><th class="num">Completion</th><th class="num">Avg wait (min)</th></tr></thead>
            <tbody>@for (d of a.doctors; track d.doctorId) {
              <tr><td>{{ d.doctorName }}</td><td class="num">{{ d.booked }}</td><td class="num">{{ d.checkedIn }}</td><td class="num">{{ d.completed }}</td><td class="num">{{ d.cancelled }}</td><td class="num">{{ d.noShow }}</td>
                <td class="num">{{ d.completionRate === null ? '-' : (d.completionRate * 100).toFixed(0) + '%' }}</td><td class="num">{{ d.avgWaitMinutes ?? '-' }}</td></tr>
            } @empty { <tr><td colspan="8" class="empty">No appointments in this period.</td></tr> }</tbody>
          </table>
        }
      </mat-tab>
      <mat-tab label="Doctor performance">
        @if (doctors(); as d) {
          <div class="tab-actions"><button mat-stroked-button (click)="export('doctors')"><mat-icon>download</mat-icon>Download CSV</button></div>
          <table class="simple-table">
            <thead><tr><th>Doctor</th><th class="num">Appointments</th><th class="num">Cancelled</th><th class="num">No-show</th><th class="num">Consultations</th><th class="num">Walk-ins</th><th class="num">Patients</th>
              <th class="num">Per working day</th><th class="num">Avg wait (min)</th>@if (canFinance()) { <th class="num">Consultation revenue</th> }</tr></thead>
            <tbody>@for (x of d.doctors; track x.doctorId) {
              <tr><td>{{ x.doctorName }}</td><td class="num">{{ x.appointments }}</td><td class="num">{{ x.cancelled }}</td><td class="num">{{ x.noShow }}</td><td class="num">{{ x.consultations }}</td><td class="num">{{ x.walkIns }}</td>
                <td class="num">{{ x.patients }}</td><td class="num">{{ x.consultationsPerDay ?? '-' }}</td><td class="num">{{ x.avgWaitMinutes ?? '-' }}</td>@if (canFinance()) { <td class="num">{{ money(x.consultationRevenue ?? 0) }}</td> }</tr>
            } @empty { <tr><td colspan="10" class="empty">No activity in this period.</td></tr> }</tbody>
          </table>
        }
      </mat-tab>
      <mat-tab label="Patients">
        @if (patients(); as x) {
          <section class="tiles small">
            <div class="tile"><span class="tile-value">{{ x.totals.newPatients }}</span><span class="tile-label">New patients</span></div>
            <div class="tile"><span class="tile-value">{{ x.totals.patientsSeen }}</span><span class="tile-label">Patients seen</span></div>
            <div class="tile"><span class="tile-value">{{ x.totals.returningPatients }}</span><span class="tile-label">Returning patients</span></div>
            <div class="tile"><span class="tile-value">{{ x.totals.consultations }}</span><span class="tile-label">Consultations</span></div>
            <div class="tile"><span class="tile-value">{{ x.totals.admissions }}</span><span class="tile-label">Admissions</span></div>
            <div class="tile"><span class="tile-value">{{ x.totals.totalRegistered }}</span><span class="tile-label">Registered in all</span></div>
          </section>
          <div class="tab-actions"><button mat-stroked-button (click)="export('patients')"><mat-icon>download</mat-icon>Download CSV</button></div>
          <table class="simple-table">
            <thead><tr><th>Date</th><th class="num">New patients</th><th class="num">Consultations</th><th class="num">Admissions</th></tr></thead>
            <tbody>@for (d of x.days; track d.date) { <tr><td>{{ date(d.date) }}</td><td class="num">{{ d.newPatients }}</td><td class="num">{{ d.consultations }}</td><td class="num">{{ d.admissions }}</td></tr> }</tbody>
          </table>
        }
      </mat-tab>
      @if (canStock()) {
        <mat-tab label="Pharmacy stock">
          @if (stock(); as x) {
            <section class="tiles small">
              <div class="tile"><span class="tile-value">{{ x.medicines }}</span><span class="tile-label">Medicines</span></div>
              <div class="tile"><span class="tile-value">{{ x.lowStockMedicines }}</span><span class="tile-label">At or below reorder level</span></div>
              <div class="tile"><span class="tile-value">{{ money(x.totalStockValue) }}</span><span class="tile-label">Stock value at cost</span></div>
              <div class="tile"><span class="tile-value">{{ money(x.totalSalesValue) }}</span><span class="tile-label">Sales in the period</span></div>
            </section>
            <div class="tab-actions"><button mat-stroked-button (click)="export('stock')"><mat-icon>download</mat-icon>Download CSV</button></div>
            <div class="table-scroll"><table class="simple-table">
              <thead><tr><th>Medicine</th><th>Category</th><th class="num">In stock</th><th class="num">Reorder at</th><th class="num">Expired</th><th class="num">Expiring soon</th><th>Nearest expiry</th>
                <th class="num">Received</th><th class="num">Dispensed</th><th class="num">Adjusted</th><th class="num">Value</th><th></th></tr></thead>
              <tbody>@for (l of x.lines; track l.medicineId) {
                <tr><td>{{ l.name }} <small class="muted">{{ l.code }}</small></td><td>{{ l.category ?? '-' }}</td><td class="num">{{ l.quantityOnHand }}</td><td class="num">{{ l.reorderLevel }}</td><td class="num">{{ l.expiredQuantity }}</td>
                  <td class="num">{{ l.expiringQuantity }}</td><td>{{ date(l.nearestExpiry) }}</td><td class="num">{{ l.received }}</td><td class="num">{{ l.dispensed }}</td><td class="num">{{ l.adjusted }}</td><td class="num">{{ money(l.stockValue) }}</td>
                  <td>@if (l.isLow) { <app-status value="Low" /> }</td></tr>
              } @empty { <tr><td colspan="12" class="empty">No medicines.</td></tr> }</tbody>
            </table></div>
          }
        </mat-tab>
      }
      <mat-tab label="Bed occupancy">
        @if (occupancy(); as o) {
          <div class="tab-actions"><button mat-stroked-button (click)="export('occupancy')"><mat-icon>download</mat-icon>Download CSV</button></div>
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
          <div class="tab-actions"><button mat-stroked-button (click)="export('lab')"><mat-icon>download</mat-icon>Download CSV</button></div>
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
  private readonly pharmacy = inject(PharmacyClient);
  private readonly auth = inject(AuthService);
  protected readonly canFinance = computed(() => this.auth.hasPermission(P.reports.financial));
  protected readonly canStock = computed(() => this.auth.hasPermission(P.pharmacy.read));
  protected from = addDays(today(), -29);
  protected to = today();
  protected groupBy = 'Day';
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly revenue = signal<RevenueReportDto | null>(null);
  protected readonly appointments = signal<AppointmentsByDoctorReportDto | null>(null);
  protected readonly occupancy = signal<OccupancyReportDto | null>(null);
  protected readonly lab = signal<LabTurnaroundReportDto | null>(null);
  protected readonly doctors = signal<DoctorPerformanceReportDto | null>(null);
  protected readonly patients = signal<PatientReportDto | null>(null);
  protected readonly stock = signal<StockReportDto | null>(null);
  protected readonly money = (v: number) => formatValue(v, 'money');
  protected readonly date = (v: string | null) => formatValue(v, 'date');

  constructor() {
    this.run();
  }

  protected run(): void {
    const range = { from: this.from, to: this.to };
    this.error.set(null);
    this.loading.set(true);
    const load = <T>(call: Observable<T>, into: WritableSignal<T | null>) =>
      call.pipe(tap((r) => into.set(r)), catchError((e: Error) => { into.set(null); this.error.set(e.message); return EMPTY; }));
    const calls: Observable<unknown>[] = [
      load(this.client.getAppointmentsByDoctor(range), this.appointments),
      load(this.client.getDoctorPerformanceReport(range), this.doctors),
      load(this.client.getPatientReport(range), this.patients),
      load(this.client.getOccupancyReport(range), this.occupancy),
      load(this.client.getLabTurnaroundReport(range), this.lab),
    ];
    if (this.canFinance()) calls.push(load(this.client.getRevenueReport({ ...range, groupBy: this.groupBy }), this.revenue));
    if (this.canStock()) calls.push(load(this.pharmacy.getStockReport(range), this.stock));
    merge(...calls).pipe(finalize(() => this.loading.set(false))).subscribe();
  }

  /** Downloads the table that is on the screen. */
  protected export(report: 'revenue' | 'appointments' | 'doctors' | 'patients' | 'stock' | 'occupancy' | 'lab'): void {
    const [headers, rows] = this.table(report);
    saveCsv(`${report}_${this.from}_${this.to}.csv`, headers, rows);
  }

  private table(report: string): [string[], CsvCell[][]] {
    switch (report) {
      case 'revenue': return [['Period', 'Invoiced', 'Collected', 'Refunded', 'Net'], (this.revenue()?.periods ?? []).map((p) => [p.period, p.invoiced, p.collected, p.refunded, p.netCollected])];
      case 'appointments': return [['Doctor', 'Booked', 'Checked in', 'Completed', 'Cancelled', 'No-show', 'Completion rate', 'Average wait (min)'],
        (this.appointments()?.doctors ?? []).map((d) => [d.doctorName, d.booked, d.checkedIn, d.completed, d.cancelled, d.noShow, d.completionRate, d.avgWaitMinutes])];
      case 'doctors': {
        const finance = this.canFinance();
        return [['Doctor', 'Appointments', 'Cancelled', 'No-show', 'Consultations', 'Walk-ins', 'Patients', 'Consultations per working day', 'Average wait (min)', ...(finance ? ['Consultation revenue'] : [])],
          (this.doctors()?.doctors ?? []).map((d) => [d.doctorName, d.appointments, d.cancelled, d.noShow, d.consultations, d.walkIns, d.patients, d.consultationsPerDay, d.avgWaitMinutes, ...(finance ? [d.consultationRevenue] : [])])];
      }
      case 'patients': return [['Date', 'New patients', 'Consultations', 'Admissions'], (this.patients()?.days ?? []).map((d) => [d.date, d.newPatients, d.consultations, d.admissions])];
      case 'stock': return [['Code', 'Medicine', 'Category', 'Unit', 'In stock', 'Reorder level', 'Expired', 'Expiring soon', 'Nearest expiry', 'Received', 'Dispensed', 'Adjusted', 'Stock value', 'Sales value'],
        (this.stock()?.lines ?? []).map((l) => [l.code, l.name, l.category, l.unit, l.quantityOnHand, l.reorderLevel, l.expiredQuantity, l.expiringQuantity, l.nearestExpiry, l.received, l.dispensed, l.adjusted, l.stockValue, l.salesValue])];
      case 'occupancy': return [['Date', 'Admissions', 'Discharges', 'Census'], (this.occupancy()?.days ?? []).map((d) => [d.date, d.admissions, d.discharges, d.census])];
      default: return [['Date', 'Orders', 'Completed', 'Average hours'], (this.lab()?.days ?? []).map((d) => [d.date, d.orders, d.completed, d.avgHours])];
    }
  }
}
