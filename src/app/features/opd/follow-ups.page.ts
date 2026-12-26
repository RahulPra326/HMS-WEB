import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { OPDClient } from '../../api/clients/opd.client';
import { FollowUpDto } from '../../api/models/opd';
import { AuthService } from '../../core/auth/auth.service';
import { P } from '../../core/auth/permissions';
import { Column, DataTable } from '../../shared/data-table';
import { CanDirective, PageHeader, addDays, today } from '../../shared/ui';

/** Patients a doctor asked to come back, for the front desk to call or book. */
@Component({
  selector: 'app-follow-ups',
  imports: [DataTable, PageHeader, CanDirective, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule, FormsModule, RouterLink],
  template: `
    <app-page-header title="Follow-ups" subtitle="Patients asked to come back who have not returned to the doctor yet">
      <a mat-stroked-button routerLink="/opd"><mat-icon>medical_services</mat-icon>OPD visits</a>
    </app-page-header>
    <app-data-table [columns]="columns" [load]="load" [refresh]="refresh()" [rowClick]="open" [searchable]="false" emptyText="No follow-ups due in this period.">
      <ng-container filters>
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>Due from</mat-label><input matInput type="date" [ngModel]="from()" (ngModelChange)="from.set($event); bump()" /></mat-form-field>
        <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>Due to</mat-label><input matInput type="date" [ngModel]="to()" (ngModelChange)="to.set($event); bump()" /></mat-form-field>
        @if (doctorId) { <button mat-stroked-button (click)="mine.set(!mine()); bump()">{{ mine() ? 'All doctors' : 'Only my patients' }}</button> }
        <button mat-stroked-button (click)="all.set(!all()); bump()">{{ all() ? 'Hide returned' : 'Show returned too' }}</button>
      </ng-container>
      <ng-template #rowActions let-row>
        @if (!row.returnedOn) { <a mat-button *appCan="P.appointments.write" [routerLink]="['/appointments/book']" [queryParams]="{ patientId: row.patientId }">Book</a> }
      </ng-template>
    </app-data-table>
  `,
})
export class FollowUpsPage {
  private readonly client = inject(OPDClient);
  private readonly router = inject(Router);
  protected readonly doctorId = inject(AuthService).user()?.doctorId ?? undefined;
  protected readonly P = P;
  protected readonly refresh = signal(0);
  protected readonly from = signal<string>(addDays(today(), -30));
  protected readonly to = signal<string>(addDays(today(), 7));
  protected readonly mine = signal(!!this.doctorId);
  protected readonly all = signal(false);
  protected readonly bump = () => this.refresh.update((n) => n + 1);

  protected readonly columns: Column<FollowUpDto>[] = [
    { key: 'followUpDate', label: 'Due', type: 'date', sortable: false }, { key: 'patientName', label: 'Patient', sortable: false }, { key: 'doctorName', label: 'Doctor', sortable: false },
    { key: 'visitNumber', label: 'Last visit', sortable: false }, { key: 'visitDate', label: 'Seen on', type: 'date', sortable: false }, { key: 'returnedOn', label: 'Returned', type: 'date', sortable: false },
    { key: 'status', label: 'Status', type: 'status', value: (f) => (f.returnedOn ? 'Completed' : f.isOverdue ? 'Overdue' : 'Pending'), sortable: false },
  ];
  protected readonly load = () => this.client.getFollowUps({ from: this.from() || undefined, to: this.to() || undefined, doctorId: this.mine() ? this.doctorId : undefined, includeReturned: this.all() || undefined });
  protected readonly open = (f: FollowUpDto) => void this.router.navigate(['/opd', f.visitId]);
}
