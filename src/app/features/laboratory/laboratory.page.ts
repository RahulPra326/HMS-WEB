import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatTabsModule } from '@angular/material/tabs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { map, switchMap, forkJoin } from 'rxjs';
import { LaboratoryClient } from '../../api/clients/laboratory.client';
import { LabOrderDto, LabOrderItemDto, LabTestDto } from '../../api/models/laboratory';
import { Column, DataTable, ListQuery } from '../../shared/data-table';
import { Field, FormDialogService, Option } from '../../shared/form-dialog';
import { CanDirective, PageHeader, StatusChip, formatValue } from '../../shared/ui';
import { DialogService } from '../../shared/dialogs';
import { NotifyService } from '../../shared/notify.service';
import { LISTS, Lookups } from '../../shared/lookups';
import { P } from '../../core/auth/permissions';
import { PrintHeader } from '../../shared/print-header';
import { ApiProblem } from '../../api/api-types';

const TEST_FIELDS: Field[] = [
  { key: 'code', label: 'Code', required: true, maxLength: 20 },
  { key: 'name', label: 'Name', required: true, maxLength: 150 },
  { key: 'category', label: 'Category', type: 'select', options: LISTS.labCategory, required: true },
  { key: 'sampleType', label: 'Sample', type: 'select', options: LISTS.sampleType, required: true },
  { key: 'price', label: 'Price', type: 'money', required: true, min: 0 },
  { key: 'turnaroundHours', label: 'Turnaround (hours)', type: 'number', min: 1, max: 720 },
  { key: 'referenceRange', label: 'Reference range', maxLength: 200 },
  { key: 'resultUnit', label: 'Unit', maxLength: 30 },
  { key: 'instructions', label: 'Patient instructions (e.g. fasting)', type: 'textarea', maxLength: 500 },
];

@Component({
  selector: 'app-laboratory',
  imports: [MatTabsModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatSelectModule, FormsModule, DataTable, PageHeader, CanDirective],
  template: `
    <app-page-header title="Laboratory">
      <button mat-flat-button *appCan="P.lab.write" (click)="newOrder()"><mat-icon>add</mat-icon>New lab order</button>
    </app-page-header>
    <mat-tab-group animationDuration="0">
      <mat-tab label="Orders">
        <app-data-table [columns]="orderColumns" [load]="loadOrders" [refresh]="refresh()" [rowClick]="open" searchPlaceholder="Search by order number or patient">
          <ng-container filters>
            <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>Status</mat-label>
              <mat-select [ngModel]="status()" (ngModelChange)="status.set($event); bump()">
                <mat-option [value]="null">All</mat-option>
                @for (s of statuses; track s) { <mat-option [value]="s">{{ s }}</mat-option> }
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline" subscriptSizing="dynamic"><mat-label>Priority</mat-label>
              <mat-select [ngModel]="priority()" (ngModelChange)="priority.set($event); bump()">
                <mat-option [value]="null">All</mat-option>
                @for (s of priorities; track s) { <mat-option [value]="s">{{ s }}</mat-option> }
              </mat-select>
            </mat-form-field>
          </ng-container>
        </app-data-table>
      </mat-tab>
      <mat-tab label="Test catalogue">
        <div class="tab-actions"><button mat-stroked-button *appCan="P.lab.write" (click)="editTest()"><mat-icon>add</mat-icon>Add test</button></div>
        <app-data-table [columns]="testColumns" [load]="loadTests" [refresh]="refresh()" searchPlaceholder="Search tests">
          <ng-template #rowActions let-row>
            <button mat-icon-button *appCan="P.lab.write" (click)="editTest(row)" aria-label="Edit"><mat-icon>edit</mat-icon></button>
            <button mat-icon-button *appCan="P.lab.write" (click)="deleteTest(row)" aria-label="Delete"><mat-icon>delete</mat-icon></button>
          </ng-template>
        </app-data-table>
      </mat-tab>
    </mat-tab-group>
  `,
})
export class LaboratoryPage {
  private readonly client = inject(LaboratoryClient);
  private readonly forms = inject(FormDialogService);
  private readonly notify = inject(NotifyService);
  private readonly lookups = inject(Lookups);
  private readonly router = inject(Router);
  private readonly dialogs = inject(DialogService);
  protected readonly P = P;
  protected readonly statuses = ['Ordered', 'SampleCollected', 'InProgress', 'Completed', 'Cancelled'];
  protected readonly priorities = LISTS.priority;
  protected readonly refresh = signal(0);
  protected readonly status = signal<string | null>(null);
  protected readonly priority = signal<string | null>(null);
  protected readonly bump = () => this.refresh.update((n) => n + 1);

  protected readonly orderColumns: Column<LabOrderDto>[] = [
    { key: 'labOrderNumber', label: 'Order no.' }, { key: 'orderedAt', label: 'Ordered', type: 'datetime' }, { key: 'patientName', label: 'Patient' },
    { key: 'sourceType', label: 'From' }, { key: 'priority', label: 'Priority', type: 'status' },
    { key: 'testCount', label: 'Tests', value: (o) => `${o.completedTestCount}/${o.testCount}`, sortable: false }, { key: 'status', label: 'Status', type: 'status' },
  ];
  protected readonly testColumns: Column<LabTestDto>[] = [
    { key: 'code', label: 'Code' }, { key: 'name', label: 'Name' }, { key: 'category', label: 'Category' }, { key: 'sampleType', label: 'Sample' },
    { key: 'price', label: 'Price', type: 'money' }, { key: 'turnaroundHours', label: 'TAT (h)' },
    { key: 'isActive', label: 'Status', type: 'status', value: (t) => (t.isActive ? 'Active' : 'Inactive'), sortable: false },
  ];
  protected readonly loadOrders = (q: ListQuery) => this.client.listLabOrders({ ...q, status: this.status() ?? undefined, priority: this.priority() ?? undefined });
  protected readonly loadTests = (q: ListQuery) => this.client.listLabTests(q);
  protected readonly open = (o: LabOrderDto) => void this.router.navigate(['/laboratory/orders', o.id]);

  protected newOrder(): void {
    this.client.listLabTests({ pageSize: 100, isActive: true }).subscribe((tests) => {
      const options: Option[] = tests.items.map((t) => ({ value: t.id, label: `${t.name} (${t.code}) · ${formatValue(t.price, 'money')}` }));
      this.forms.open({
        title: 'New lab order',
        fields: [
          { key: 'patientId', label: 'Patient', type: 'lookup', lookup: this.lookups.patient, required: true, wide: true },
          { key: 'doctorId', label: 'Referring doctor', type: 'lookup', lookup: this.lookups.doctor, wide: true },
          { key: 'testIds', label: 'Tests', type: 'multiselect', options, required: true, wide: true },
          { key: 'sourceType', label: 'Source', type: 'select', options: LISTS.labSource, required: true },
          { key: 'priority', label: 'Priority', type: 'select', options: LISTS.priority, required: true },
          { key: 'clinicalNotes', label: 'Clinical notes', type: 'textarea', maxLength: 1000 },
        ],
        value: { sourceType: 'WalkIn', priority: 'Routine', testIds: [] },
        submit: (v) => this.client.createLabOrder(v as never),
      }).subscribe((o) => { this.notify.success(`Order ${o.labOrderNumber} created.`); this.open(o); });
    });
  }

  protected editTest(t?: LabTestDto): void {
    if (t) { this.client.getLabTestById(t.id).subscribe((fresh) => this.openTest(fresh)); return; }
    this.openTest();
  }

  protected deleteTest(t: LabTestDto): void {
    this.dialogs.delete(`test ${t.name}`, () => this.client.deleteLabTest(t.id), 'Tests used on past orders may be refused; mark them inactive instead.').subscribe(() => this.bump());
  }

  private openTest(t?: LabTestDto): void {
    this.forms.open({
      title: t ? 'Edit test' : 'Add test',
      fields: t ? [...TEST_FIELDS, { key: 'isActive', label: 'Active', type: 'checkbox' }] : TEST_FIELDS,
      value: t ? { ...t } : { category: 'Hematology', sampleType: 'Blood' },
      submit: (v) => (t ? this.client.updateLabTest(t.id, v as never) : this.client.createLabTest(v as never)),
    }, '780px').subscribe(() => { this.notify.success('Test saved.'); this.bump(); });
  }
}

@Component({
  selector: 'app-lab-order',
  imports: [MatButtonModule, MatIconModule, MatCardModule, RouterLink, PageHeader, StatusChip, CanDirective, PrintHeader],
  template: `
    @if (order(); as o) {
      <app-page-header [title]="o.patientName" [subtitle]="o.labOrderNumber + ' · ' + o.sourceType + ' · ordered ' + fmt(o.orderedAt, 'datetime')">
        <app-status [value]="o.priority" /><app-status [value]="o.status" />
        @if (o.status === 'Ordered') { <button mat-flat-button *appCan="P.lab.write" (click)="collect(o)"><mat-icon>colorize</mat-icon>Sample collected</button> }
        @if (o.status === 'InProgress' || o.status === 'SampleCollected') {
          <button mat-flat-button *appCan="P.lab.approve" [disabled]="o.completedTestCount < o.testCount" (click)="approve(o)"><mat-icon>verified</mat-icon>Approve report</button>
        }
        @if (o.status === 'Completed') { <button mat-stroked-button (click)="print()"><mat-icon>print</mat-icon>Print report</button> }
        @if (o.status !== 'Completed' && o.status !== 'Cancelled') { <button mat-button class="danger" *appCan="P.lab.write" (click)="cancel(o)">Cancel</button> }
      </app-page-header>
      <app-print-header title="Laboratory report" [facts]="printFacts(o)" />
      @if (o.clinicalNotes) { <p class="muted">Clinical notes: {{ o.clinicalNotes }}</p> }
      <table class="simple-table printable">
        <thead><tr><th>Test</th><th>Sample</th><th>Result</th><th>Unit</th><th>Reference range</th><th>Flag</th><th>Remarks</th><th></th></tr></thead>
        <tbody>
          @for (i of items(); track i.id) {
            <tr [attr.data-flag]="i.flag">
              <td>{{ i.testName }}</td><td>{{ i.sampleType }}</td><td><strong>{{ i.resultValue ?? '-' }}</strong></td><td>{{ i.resultUnit ?? '' }}</td>
              <td>{{ i.referenceRange ?? '' }}</td><td>@if (i.flag) { <app-status [value]="i.flag" /> }</td><td>{{ i.remarks ?? '' }}</td>
              <td class="row-actions">
                @if (o.status === 'SampleCollected' || o.status === 'InProgress') {
                  <button mat-stroked-button *appCan="P.lab.write" (click)="result(o, i)">{{ i.resultValue ? 'Edit' : 'Enter' }} result</button>
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
      @if (o.status === 'Completed') { <p class="muted print-only">Approved {{ fmt(o.completedAt, 'datetime') }}</p><p class="muted no-print">Approved {{ fmt(o.completedAt, 'datetime') }}. A second person must approve: the one who entered results cannot.</p> }
      <p><a routerLink="/laboratory">Back to orders</a></p>
    }
  `,
})
export class LabOrderPage implements OnInit {
  private readonly client = inject(LaboratoryClient);
  private readonly forms = inject(FormDialogService);
  private readonly dialogs = inject(DialogService);
  private readonly notify = inject(NotifyService);
  readonly id = input.required<string>();
  protected readonly P = P;
  protected readonly fmt = formatValue;
  protected readonly order = signal<LabOrderDto | null>(null);
  protected readonly items = signal<LabOrderItemDto[]>([]);

  ngOnInit(): void {
    this.reload();
  }

  private reload(): void {
    // An approved order is read through the report endpoint, which returns the released results.
    this.client.getLabOrderById(this.id()).pipe(
      switchMap((o) => (o.status === 'Completed'
        ? this.client.getLabReport(o.id).pipe(map((r) => ({ o: r.order, items: r.results })))
        : this.client.listLabOrderItems(o.id).pipe(map((items) => ({ o, items }))))),
    ).subscribe(({ o, items }) => {
      this.order.set(o);
      this.items.set(items);
    });
  }

  private act(call: import('rxjs').Observable<unknown>, message: string): void {
    call.subscribe({ next: () => { this.notify.success(message); this.reload(); }, error: (e: ApiProblem) => this.notify.error(e.message) });
  }

  protected collect(o: LabOrderDto): void {
    this.act(this.client.collectSample(o.id), 'Sample collected.');
  }

  protected result(o: LabOrderDto, row: LabOrderItemDto): void {
    // Start from the latest saved result, in case a colleague just entered it.
    this.client.getLabOrderItemById(o.id, row.id).subscribe((i) => this.forms.open({
      title: `Result: ${i.testName}`,
      fields: [
        { key: 'resultValue', label: 'Result', required: true, maxLength: 500 },
        { key: 'resultUnit', label: 'Unit', maxLength: 30 },
        { key: 'referenceRange', label: 'Reference range', maxLength: 200 },
        { key: 'flag', label: 'Flag', type: 'select', options: LISTS.resultFlag, required: true },
        { key: 'remarks', label: 'Remarks', type: 'textarea', maxLength: 1000 },
      ],
      value: { ...i, flag: i.flag ?? 'Normal' },
      submit: (v) => this.client.recordLabResult(o.id, i.id, v as never),
    }).subscribe(() => { this.notify.success('Result saved.'); this.reload(); }));
  }

  protected approve(o: LabOrderDto): void {
    this.dialogs.confirm({ title: 'Approve report?', message: 'The report is released to the doctor and patient and can no longer be changed.', confirmText: 'Approve' })
      .subscribe((ok) => ok && this.act(this.client.approveLabReport(o.id), 'Report approved and released.'));
  }

  protected cancel(o: LabOrderDto): void {
    this.dialogs.reason({ title: 'Cancel lab order?', message: o.labOrderNumber, reasonLabel: 'Reason', confirmText: 'Cancel order', danger: true })
      .subscribe((reason) => reason && this.act(this.client.cancelLabOrder(o.id, { reason }), 'Order cancelled.'));
  }

  protected printFacts(o: LabOrderDto): [string, string][] {
    return [['Order no.', o.labOrderNumber], ['Patient', o.patientName], ['Ordered', formatValue(o.orderedAt, 'datetime')], ['Reported', formatValue(o.completedAt, 'datetime')]];
  }

  protected print(): void {
    window.print();
  }
}
