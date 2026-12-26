import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { of } from 'rxjs';
import { IdentityClient } from '../../api/clients/identity.client';
import { AuditLogDto, LoginAttemptDto } from '../../api/models/identity';
import { Column, DataTable, ListQuery } from '../../shared/data-table';
import { DetailsDialogService } from '../../shared/details-dialog';
import { PageHeader, addDays, today } from '../../shared/ui';

const SERVICES = ['Identity', 'Patient', 'Doctor', 'Appointment', 'OPD', 'IPD', 'Pharmacy', 'Laboratory', 'Billing', 'Inventory', 'Notification', 'Reporting'];

/** "UpdatePatient" -> "Update patient"; an unnamed endpoint is shown as it is. */
export function readableAction(action: string): string {
  if (action.includes(' ')) return action;
  const words = action.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Start of a local day as UTC, for the server's UTC filters. */
export function startOfDayUtc(date: string): string {
  return new Date(date + 'T00:00:00').toISOString();
}

@Component({
  selector: 'app-audit',
  imports: [MatTabsModule, MatFormFieldModule, MatInputModule, MatSelectModule, FormsModule, DataTable, PageHeader],
  template: `
    <app-page-header title="Audit trail" subtitle="Who changed what, who opened which medical record, and sign-ins. Entries cannot be edited or deleted here." />
    <mat-tab-group animationDuration="0">
      <mat-tab label="Activity">
        <app-data-table [columns]="columns" [load]="load" [refresh]="refresh()" [rowClick]="view" searchPlaceholder="Search by user, action or path">
          <ng-container filters>
            <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>From</mat-label><input matInput type="date" [ngModel]="from()" (ngModelChange)="from.set($event); bump()" /></mat-form-field>
            <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>To</mat-label><input matInput type="date" [ngModel]="to()" (ngModelChange)="to.set($event); bump()" /></mat-form-field>
            <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>Module</mat-label>
              <mat-select [ngModel]="service()" (ngModelChange)="service.set($event); bump()">
                <mat-option [value]="null">All</mat-option>
                @for (s of services; track s) { <mat-option [value]="s">{{ s }}</mat-option> }
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>Result</mat-label>
              <mat-select [ngModel]="failedOnly()" (ngModelChange)="failedOnly.set($event); bump()">
                <mat-option [value]="false">All</mat-option><mat-option [value]="true">Refused or failed</mat-option>
              </mat-select>
            </mat-form-field>
          </ng-container>
        </app-data-table>
      </mat-tab>
      <mat-tab label="Sign-ins">
        <ng-template matTabContent>
          <app-data-table [columns]="loginColumns" [load]="loadLogins" [refresh]="refresh()" searchPlaceholder="Search by user name or IP address">
            <mat-form-field filters appearance="outline" subscriptSizing="dynamic"><mat-label>Result</mat-label>
              <mat-select [ngModel]="succeeded()" (ngModelChange)="succeeded.set($event); bump()">
                <mat-option [value]="null">All</mat-option><mat-option [value]="true">Signed in</mat-option><mat-option [value]="false">Failed</mat-option>
              </mat-select>
            </mat-form-field>
          </app-data-table>
        </ng-template>
      </mat-tab>
    </mat-tab-group>
  `,
})
export class AuditPage {
  private readonly client = inject(IdentityClient);
  private readonly details = inject(DetailsDialogService);
  protected readonly services = SERVICES;
  protected readonly refresh = signal(0);
  protected readonly from = signal<string | null>(addDays(today(), -6));
  protected readonly to = signal<string | null>(today());
  protected readonly service = signal<string | null>(null);
  protected readonly failedOnly = signal(false);
  protected readonly succeeded = signal<boolean | null>(null);
  protected readonly bump = () => this.refresh.update((n) => n + 1);

  protected readonly columns: Column<AuditLogDto>[] = [
    { key: 'occurredAt', label: 'When', type: 'datetime', sortable: false }, { key: 'userName', label: 'User', sortable: false },
    { key: 'action', label: 'Action', value: (a) => readableAction(a.action), sortable: false }, { key: 'service', label: 'Module', sortable: false },
    { key: 'entityId', label: 'Record', sortable: false }, { key: 'ipAddress', label: 'IP address', sortable: false },
    { key: 'result', label: 'Result', type: 'status', value: (a) => outcome(a.httpStatus), sortable: false },
  ];
  protected readonly loginColumns: Column<LoginAttemptDto>[] = [
    { key: 'attemptedAt', label: 'When', type: 'datetime', sortable: false }, { key: 'userName', label: 'User name', sortable: false },
    { key: 'ipAddress', label: 'IP address', sortable: false }, { key: 'userAgent', label: 'Browser', sortable: false }, { key: 'failureReason', label: 'Reason', sortable: false },
    { key: 'succeeded', label: 'Result', type: 'status', value: (l) => (l.succeeded ? 'Completed' : 'Failed'), sortable: false },
  ];

  protected readonly load = (q: ListQuery) => this.client.listAuditLogs({
    ...q, service: this.service() ?? undefined, failedOnly: this.failedOnly() || undefined,
    fromUtc: this.from() ? startOfDayUtc(this.from()!) : undefined, toUtc: this.to() ? startOfDayUtc(addDays(this.to()!, 1)) : undefined,
  });
  protected readonly loadLogins = (q: ListQuery) => this.client.listLoginAttempts({ ...q, succeeded: this.succeeded() ?? undefined });

  protected readonly view = (a: AuditLogDto) => this.details.open<AuditLogDto>({
    title: readableAction(a.action),
    // The list row is the whole record; there is no separate endpoint for one entry.
    load: () => of(a),
    fields: [
      { label: 'When', key: 'occurredAt', type: 'datetime' }, { label: 'User', key: 'userName' }, { label: 'Module', key: 'service' }, { label: 'Request', value: (x) => `${x.method} ${x.path}` },
      { label: 'Record', key: 'entityId' }, { label: 'Status code', key: 'httpStatus' }, { label: 'IP address', key: 'ipAddress' }, { label: 'Correlation id', key: 'correlationId' },
    ],
  }, '640px');
}

function outcome(status: number): string {
  if (status < 400) return 'Completed';
  return status === 401 || status === 403 ? 'Rejected' : 'Failed';
}
