import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Observable, catchError, of } from 'rxjs';
import { ReportingClient } from '../../api/clients/reporting.client';
import { OPDClient } from '../../api/clients/opd.client';
import { DoctorClient } from '../../api/clients/doctor.client';
import { AppointmentsByDoctorReportDto, DashboardDto, LabTurnaroundReportDto, OccupancyReportDto, RevenueReportDto } from '../../api/models/reporting';
import { VisitDto } from '../../api/models/opd';
import { DoctorDto } from '../../api/models/doctor';
import { AuthService } from '../../core/auth/auth.service';
import { P } from '../../core/auth/permissions';
import { NAVIGATION } from '../../core/navigation';
import { StatusChip, addDays, formatValue, today } from '../../shared/ui';

interface Tile { label: string; value: string; icon: string; route?: string; tone?: number }

@Component({
  selector: 'app-dashboard',
  imports: [MatIconModule, MatButtonModule, MatTooltipModule, RouterLink, StatusChip],
  template: `
    <section class="hero">
      <div>
        <h1>Good {{ greeting() }}, {{ firstName() }}</h1>
        <p>{{ subtitle() }}</p>
      </div>
      <div class="actions">
        @if (canReport()) { <button mat-stroked-button (click)="load()"><mat-icon>refresh</mat-icon>Refresh</button> }
        @if (canReport()) { <a mat-flat-button routerLink="/reports"><mat-icon>insights</mat-icon>Open reports</a> }
      </div>
    </section>

    @if (tiles().length) {
      <section class="tiles" aria-label="Today at a glance">
        @for (t of tiles(); track t.label) {
          <a class="tile" [routerLink]="t.route ?? null" [attr.data-tone]="t.tone ?? 1">
            <span class="tile-label">{{ t.label }}</span>
            <span class="tile-value">{{ t.value }}</span>
            <mat-icon>{{ t.icon }}</mat-icon>
          </a>
        }
      </section>
    } @else if (error()) {
      <p class="form-error">{{ error() }}</p>
    }

    @if (isDoctor()) {
      <section class="two-col">
        <div class="panel">
          <h2 class="panel-title"><mat-icon>format_list_numbered</mat-icon>My OPD queue today<span class="spacer"></span><a mat-button routerLink="/opd">All visits</a></h2>
          @if (queue(); as q) {
            @if (q.length) {
              <table class="simple-table">
                <thead><tr><th>Token</th><th>Patient</th><th>Complaint</th><th>Status</th></tr></thead>
                <tbody>
                  @for (v of q; track v.id) {
                    <tr class="clickable" (click)="openVisit(v)"><td>{{ v.tokenNumber }}</td><td>{{ v.patientName }}</td><td class="muted">{{ v.chiefComplaint ?? '-' }}</td><td><app-status [value]="v.status" /></td></tr>
                  }
                </tbody>
              </table>
            } @else { <p class="empty">No patients waiting.</p> }
          } @else { <p class="empty">Loading…</p> }
        </div>
        @if (doctor(); as d) {
          <div class="panel">
            <h2 class="panel-title"><mat-icon>badge</mat-icon>My profile</h2>
            <dl class="details">
              <dt>Name</dt><dd>Dr. {{ d.fullName }}</dd>
              <dt>Code</dt><dd>{{ d.doctorCode }}</dd>
              <dt>Specialisation</dt><dd>{{ d.specialization }}</dd>
              <dt>Qualification</dt><dd>{{ d.qualification }}</dd>
              <dt>Registration</dt><dd>{{ d.registrationNumber }}</dd>
              <dt>Consultation fee</dt><dd>{{ money(d.consultationFee) }}</dd>
              <dt>Slot length</dt><dd>{{ d.slotMinutes }} min</dd>
            </dl>
          </div>
        }
      </section>
    }

    @if (canReport()) {
      <section class="two-col">
        @if (revenue(); as r) {
          <div class="panel">
            <h2 class="panel-title"><mat-icon>payments</mat-icon>Collections, last 14 days<span class="spacer"></span><span class="muted">{{ money(r.totalCollected) }}</span></h2>
            <div class="legend"><span><i></i>Invoiced</span><span><i class="alt"></i>Collected</span></div>
            <div class="bar-chart">
              @for (p of r.periods; track p.period) {
                <div class="bar-col" [matTooltip]="p.period + ': invoiced ' + money(p.invoiced) + ', collected ' + money(p.collected)">
                  <div class="bar" [style.height.%]="pct(p.invoiced, revenueMax())"></div>
                  <div class="bar alt" [style.height.%]="pct(p.collected, revenueMax())"></div>
                </div>
              } @empty { <p class="empty grow">No billing activity yet.</p> }
            </div>
            @if (r.periods.length) { <div class="bar-axis"><span>{{ r.periods[0].period }}</span><span>{{ r.periods[r.periods.length - 1].period }}</span></div> }
          </div>
        }
        @if (occupancy(); as o) {
          <div class="panel">
            <h2 class="panel-title"><mat-icon>hotel</mat-icon>In-patients by ward<span class="spacer"></span><span class="muted">{{ o.currentInpatients }} now</span></h2>
            @for (w of o.currentByWard; track w.wardName) {
              <div class="hbar"><span>{{ w.wardName }}</span><div class="hbar-track"><div class="hbar-fill" [style.width.%]="pct(w.inpatients, wardMax())"></div></div><span>{{ w.inpatients }}</span></div>
            } @empty { <p class="empty">No one is admitted.</p> }
            @if (o.avgLengthOfStayDays !== null) { <p class="muted">Average stay {{ o.avgLengthOfStayDays.toFixed(1) }} days · {{ o.discharges }} discharges in 14 days</p> }
          </div>
        }
        @if (byDoctor(); as a) {
          <div class="panel">
            <h2 class="panel-title"><mat-icon>medical_information</mat-icon>Busiest doctors, last 14 days</h2>
            @for (d of topDoctors(); track d.doctorId) {
              <div class="hbar"><span>{{ d.doctorName }}</span><div class="hbar-track"><div class="hbar-fill" [style.width.%]="pct(d.booked, doctorMax())"></div></div><span>{{ d.booked }} booked</span></div>
            } @empty { <p class="empty">No appointments yet.</p> }
          </div>
        }
        @if (lab(); as l) {
          <div class="panel">
            <h2 class="panel-title"><mat-icon>biotech</mat-icon>Lab turnaround, last 14 days</h2>
            <div class="tiles small">
              <div class="tile"><span class="tile-label">Orders</span><span class="tile-value">{{ l.summary.orders }}</span><mat-icon>science</mat-icon></div>
              <div class="tile" data-tone="4"><span class="tile-label">Pending</span><span class="tile-value">{{ l.summary.pending }}</span><mat-icon>pending</mat-icon></div>
              <div class="tile" data-tone="3"><span class="tile-label">Median hours</span><span class="tile-value">{{ hours(l.summary.medianHours) }}</span><mat-icon>timer</mat-icon></div>
              <div class="tile" data-tone="2"><span class="tile-label">90th percentile</span><span class="tile-value">{{ hours(l.summary.p90Hours) }}</span><mat-icon>speed</mat-icon></div>
            </div>
          </div>
        }
      </section>
    }

    <h2 class="section-title">Quick links</h2>
    <section class="quick-links">
      @for (item of shortcuts(); track item.route) {
        <a class="quick-link" [routerLink]="item.route"><mat-icon>{{ item.icon }}</mat-icon>{{ item.label }}</a>
      }
    </section>
  `,
})
export class DashboardPage implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly reporting = inject(ReportingClient);
  private readonly opd = inject(OPDClient);
  private readonly doctors = inject(DoctorClient);
  private readonly router = inject(Router);

  protected readonly data = signal<DashboardDto | null>(null);
  protected readonly revenue = signal<RevenueReportDto | null>(null);
  protected readonly occupancy = signal<OccupancyReportDto | null>(null);
  protected readonly byDoctor = signal<AppointmentsByDoctorReportDto | null>(null);
  protected readonly lab = signal<LabTurnaroundReportDto | null>(null);
  protected readonly queue = signal<VisitDto[] | null>(null);
  protected readonly doctor = signal<DoctorDto | null>(null);
  protected readonly error = signal<string | null>(null);

  protected readonly canReport = computed(() => this.auth.hasPermission(P.reports.read));
  protected readonly isDoctor = computed(() => !!this.auth.user()?.doctorId && this.auth.hasPermission(P.opd.read));
  protected readonly firstName = computed(() => (this.auth.user()?.fullName ?? '').split(' ')[0]);
  protected readonly greeting = computed(() => {
    const h = new Date().getHours();
    return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
  });
  protected readonly subtitle = computed(() => {
    const d = this.data();
    return d ? `Figures for ${formatValue(d.date, 'date')}, updated ${formatValue(d.asOf, 'datetime')}` : `Today is ${formatValue(today(), 'date')}`;
  });

  protected readonly tiles = computed<Tile[]>(() => {
    const d = this.data();
    if (!d) return [];
    const tiles: Tile[] = [
      { label: 'Appointments today', value: String(d.appointmentsToday), icon: 'event', route: '/appointments' },
      { label: 'Checked in', value: String(d.checkedInToday), icon: 'how_to_reg', route: '/appointments/queue', tone: 3 },
      { label: 'Consultations', value: String(d.consultationsToday), icon: 'medical_services', route: '/opd', tone: 2 },
      { label: 'New patients', value: String(d.newPatientsToday), icon: 'person_add', route: '/patients', tone: 4 },
      { label: 'In-patients now', value: String(d.currentInpatients), icon: 'hotel', route: '/ipd', tone: 2 },
      { label: 'Admissions today', value: String(d.admissionsToday), icon: 'login', route: '/ipd' },
      { label: 'Discharges today', value: String(d.dischargesToday), icon: 'logout', route: '/ipd', tone: 3 },
      { label: 'Pending lab orders', value: String(d.pendingLabOrders), icon: 'biotech', route: '/laboratory', tone: 4 },
    ];
    // Money figures are only returned to users with reports.financial.
    if (d.collectionsToday !== null) tiles.push({ label: 'Collected today', value: formatValue(d.collectionsToday, 'money'), icon: 'payments', route: '/billing', tone: 3 });
    if (d.refundsToday !== null) tiles.push({ label: 'Refunded today', value: formatValue(d.refundsToday, 'money'), icon: 'undo', tone: 4 });
    if (d.outstandingBalance !== null) tiles.push({ label: 'Outstanding', value: formatValue(d.outstandingBalance, 'money'), icon: 'account_balance_wallet', route: '/billing', tone: 2 });
    return tiles;
  });

  protected readonly revenueMax = computed(() => Math.max(1, ...(this.revenue()?.periods ?? []).map((p) => Math.max(p.invoiced, p.collected))));
  protected readonly wardMax = computed(() => Math.max(1, ...(this.occupancy()?.currentByWard ?? []).map((w) => w.inpatients)));
  protected readonly topDoctors = computed(() => [...(this.byDoctor()?.doctors ?? [])].sort((a, b) => b.booked - a.booked).slice(0, 6));
  protected readonly doctorMax = computed(() => Math.max(1, ...this.topDoctors().map((d) => d.booked)));

  protected readonly shortcuts = computed(() =>
    NAVIGATION.flatMap((g) => g.items).filter((i) => i.route !== '/dashboard' && !i.patientOnly && this.auth.hasAny(i.permissions)).slice(0, 10));

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    if (this.canReport()) {
      const from = addDays(today(), -13);
      const to = today();
      this.reporting.getDashboard().subscribe({ next: (d) => this.data.set(d), error: (e: Error) => this.error.set(e.message) });
      if (this.auth.hasPermission(P.reports.financial)) {
        this.quiet(this.reporting.getRevenueReport({ from, to, groupBy: 'day' })).subscribe((r) => this.revenue.set(r));
      }
      this.quiet(this.reporting.getOccupancyReport({ from, to })).subscribe((r) => this.occupancy.set(r));
      this.quiet(this.reporting.getAppointmentsByDoctor({ from, to })).subscribe((r) => this.byDoctor.set(r));
      this.quiet(this.reporting.getLabTurnaroundReport({ from, to })).subscribe((r) => this.lab.set(r));
    }
    if (this.isDoctor()) {
      this.quiet(this.opd.getOpdQueue({ date: today() })).subscribe((q) => this.queue.set(q ?? []));
      this.quiet(this.doctors.getMyDoctorProfile()).subscribe((d) => this.doctor.set(d));
    }
  }

  protected openVisit(v: VisitDto): void {
    this.router.navigate(['/opd', v.id]);
  }

  protected pct(value: number, max: number): number {
    return Math.round((value / max) * 100);
  }

  protected money(v: number | null | undefined): string {
    return formatValue(v, 'money');
  }

  protected hours(v: number | null): string {
    return v === null ? '-' : v.toFixed(1);
  }

  /** A side panel that fails (no permission, service down) just stays hidden. */
  private quiet<T>(source: Observable<T>): Observable<T | null> {
    return source.pipe(catchError(() => of(null)));
  }
}
