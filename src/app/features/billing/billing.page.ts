import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatTabsModule } from '@angular/material/tabs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { BillingClient } from '../../api/clients/billing.client';
import { ChargeDto, InvoiceDetailsDto, InvoiceDto, InvoiceLineDto, PaymentDto, RefundDto } from '../../api/models/billing';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Column, DataTable, ListQuery } from '../../shared/data-table';
import { FormDialogService } from '../../shared/form-dialog';
import { CanDirective, PageHeader, StatusChip, formatValue, today } from '../../shared/ui';
import { DialogService } from '../../shared/dialogs';
import { NotifyService } from '../../shared/notify.service';
import { DetailsDialogService } from '../../shared/details-dialog';
import { LISTS, Lookups } from '../../shared/lookups';
import { P } from '../../core/auth/permissions';
import { HospitalSettingsService } from '../../core/config/hospital-settings.service';
import { PrintHeader } from '../../shared/print-header';
import { ApiProblem } from '../../api/api-types';

@Component({
  selector: 'app-billing',
  imports: [MatTabsModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatSelectModule, FormsModule, DataTable, PageHeader, CanDirective, MatTooltipModule],
  template: `
    <app-page-header title="Billing">
      <button mat-stroked-button *appCan="P.billing.write" (click)="addCharge()"><mat-icon>add</mat-icon>Add charge</button>
      <button mat-flat-button *appCan="P.billing.write" (click)="generate()"><mat-icon>receipt</mat-icon>Generate invoice</button>
    </app-page-header>
    <mat-tab-group animationDuration="0">
      <mat-tab label="Invoices">
        <app-data-table [columns]="invoiceColumns" [load]="loadInvoices" [refresh]="refresh()" [rowClick]="open" searchPlaceholder="Search by invoice number or patient">
          <ng-template #rowActions let-row>
            <button mat-icon-button (click)="$event.stopPropagation(); quickView(row)" aria-label="Quick view" matTooltip="Quick view"><mat-icon>visibility</mat-icon></button>
          </ng-template>
          <mat-form-field filters appearance="outline" subscriptSizing="dynamic"><mat-label>Status</mat-label>
            <mat-select [ngModel]="status()" (ngModelChange)="status.set($event); bump()">
              <mat-option [value]="null">All</mat-option>
              @for (s of statuses; track s) { <mat-option [value]="s">{{ s }}</mat-option> }
            </mat-select>
          </mat-form-field>
        </app-data-table>
      </mat-tab>
      <mat-tab label="Unbilled charges">
        <app-data-table [columns]="chargeColumns" [load]="loadCharges" [refresh]="refresh()" [rowClick]="viewCharge" searchPlaceholder="Search charges">
          <ng-template #rowActions let-row>
            <button mat-icon-button *appCan="P.billing.write" (click)="$event.stopPropagation(); deleteCharge(row)" aria-label="Delete"><mat-icon>delete</mat-icon></button>
          </ng-template>
        </app-data-table>
      </mat-tab>
      <mat-tab label="Payments">
        <app-data-table [columns]="paymentColumns" [load]="loadPayments" [refresh]="refresh()" [rowClick]="viewPayment" searchPlaceholder="Search by receipt or invoice">
          <ng-template #rowActions let-row>
            <button mat-button *appCan="P.billing.write" (click)="$event.stopPropagation(); requestRefund(row)">Refund</button>
          </ng-template>
        </app-data-table>
      </mat-tab>
      <mat-tab label="Refunds">
        <app-data-table [columns]="refundColumns" [load]="loadRefunds" [refresh]="refresh()" [rowClick]="viewRefund" searchPlaceholder="Search refunds">
          <ng-template #rowActions let-row>
            @if (row.status === 'Requested') {
              <button mat-button *appCan="P.billing.approveRefund" (click)="$event.stopPropagation(); decide(row, true)">Approve</button>
              <button mat-button class="danger" *appCan="P.billing.approveRefund" (click)="$event.stopPropagation(); decide(row, false)">Reject</button>
            }
          </ng-template>
        </app-data-table>
      </mat-tab>
    </mat-tab-group>
  `,
})
export class BillingPage {
  private readonly client = inject(BillingClient);
  private readonly forms = inject(FormDialogService);
  private readonly dialogs = inject(DialogService);
  private readonly notify = inject(NotifyService);
  private readonly lookups = inject(Lookups);
  private readonly router = inject(Router);
  protected readonly P = P;
  protected readonly statuses = ['Issued', 'PartiallyPaid', 'Paid', 'Cancelled'];
  protected readonly refresh = signal(0);
  protected readonly status = signal<string | null>(null);
  protected readonly bump = () => this.refresh.update((n) => n + 1);

  protected readonly invoiceColumns: Column<InvoiceDto>[] = [
    { key: 'invoiceNumber', label: 'Invoice' }, { key: 'invoiceDate', label: 'Date', type: 'date' }, { key: 'patientName', label: 'Patient' },
    { key: 'invoiceType', label: 'Type' }, { key: 'totalAmount', label: 'Total', type: 'money' }, { key: 'balanceDue', label: 'Balance', type: 'money', sortable: false },
    { key: 'status', label: 'Status', type: 'status' },
  ];
  protected readonly chargeColumns: Column<ChargeDto>[] = [
    { key: 'serviceDate', label: 'Date', type: 'date' }, { key: 'encounterType', label: 'From' }, { key: 'description', label: 'Description' },
    { key: 'quantity', label: 'Qty' }, { key: 'amount', label: 'Amount', type: 'money' }, { key: 'status', label: 'Status', type: 'status' },
  ];
  protected readonly paymentColumns: Column<PaymentDto>[] = [
    { key: 'receiptNumber', label: 'Receipt' }, { key: 'paidAt', label: 'Paid', type: 'datetime' }, { key: 'invoiceNumber', label: 'Invoice' },
    { key: 'method', label: 'Method' }, { key: 'amount', label: 'Amount', type: 'money' }, { key: 'refundedAmount', label: 'Refunded', type: 'money' },
  ];
  protected readonly refundColumns: Column<RefundDto>[] = [
    { key: 'refundNumber', label: 'Refund' }, { key: 'amount', label: 'Amount', type: 'money' }, { key: 'reason', label: 'Reason' },
    { key: 'status', label: 'Status', type: 'status' }, { key: 'decidedAt', label: 'Decided', type: 'datetime' },
  ];

  protected readonly loadInvoices = (q: ListQuery) => this.client.listInvoices({ ...q, status: this.status() ?? undefined });
  protected readonly loadCharges = (q: ListQuery) => this.client.listCharges({ ...q, status: 'Unbilled' });
  protected readonly loadPayments = (q: ListQuery) => this.client.listPayments(q);
  protected readonly loadRefunds = (q: ListQuery) => this.client.listRefunds(q);
  protected readonly open = (i: InvoiceDto) => void this.router.navigate(['/billing/invoices', i.id]);
  private readonly details = inject(DetailsDialogService);

  protected quickView(i: InvoiceDto): void {
    this.details.open<InvoiceDto>({
      title: `Invoice ${i.invoiceNumber}`,
      load: () => this.client.getInvoiceById(i.id),
      fields: [
        { label: 'Patient', key: 'patientName' }, { label: 'Type', key: 'invoiceType' }, { label: 'Date', key: 'invoiceDate', type: 'date' }, { label: 'Status', key: 'status', type: 'status' },
        { label: 'Total', key: 'totalAmount', type: 'money' }, { label: 'Paid', key: 'paidAmount', type: 'money' }, { label: 'Balance', key: 'balanceDue', type: 'money' }, { label: 'Due', key: 'dueDate', type: 'date' },
      ],
      table: {
        title: 'Lines',
        columns: [{ label: 'Date', key: 'serviceDate', type: 'date' }, { label: 'Description', key: 'description' }, { label: 'Qty', key: 'quantity', type: 'number' }, { label: 'GST', key: 'taxAmount', type: 'money' }, { label: 'Amount', key: 'amount', type: 'money' }],
        load: (r) => this.client.listInvoiceLines(r.id),
      },
    });
  }

  protected readonly viewCharge = (c: ChargeDto) => this.details.open<ChargeDto>({
    title: c.description,
    load: () => this.client.getChargeById(c.id),
    fields: [
      { label: 'Service date', key: 'serviceDate', type: 'date' }, { label: 'Status', key: 'status', type: 'status' }, { label: 'Encounter', key: 'encounterType' }, { label: 'Source', key: 'sourceType' },
      { label: 'Quantity', key: 'quantity', type: 'number' }, { label: 'Rate', key: 'unitPrice', type: 'money' }, { label: 'GST %', key: 'taxPercent', type: 'number' }, { label: 'Amount', key: 'amount', type: 'money' },
    ],
  }, '600px');

  protected readonly viewPayment = (p: PaymentDto) => this.details.open<PaymentDto>({
    title: `Receipt ${p.receiptNumber}`,
    load: () => this.client.getPaymentById(p.id),
    fields: [
      { label: 'Invoice', key: 'invoiceNumber' }, { label: 'Paid at', key: 'paidAt', type: 'datetime' }, { label: 'Method', key: 'method' }, { label: 'Reference', key: 'reference' },
      { label: 'Amount', key: 'amount', type: 'money' }, { label: 'Refunded', key: 'refundedAmount', type: 'money' },
    ],
  }, '600px');

  protected readonly viewRefund = (r: RefundDto) => this.details.open<RefundDto>({
    title: `Refund ${r.refundNumber}`,
    load: () => this.client.getRefundById(r.id),
    fields: [
      { label: 'Status', key: 'status', type: 'status' }, { label: 'Amount', key: 'amount', type: 'money' }, { label: 'Requested', key: 'createdAt', type: 'datetime' },
      { label: 'Decided', key: 'decidedAt', type: 'datetime' }, { label: 'Reason', key: 'reason' }, { label: 'Decision note', key: 'decisionNote' },
    ],
  }, '600px');

  protected addCharge(): void {
    this.forms.open({
      title: 'Add charge',
      fields: [
        { key: 'patientId', label: 'Patient', type: 'lookup', lookup: this.lookups.patient, required: true, wide: true },
        { key: 'encounterType', label: 'Department', type: 'select', options: LISTS.encounterType, required: true },
        { key: 'sourceType', label: 'Source', required: true, maxLength: 30, hint: 'e.g. Procedure, Consultation' },
        { key: 'description', label: 'Description', required: true, maxLength: 200, wide: true },
        { key: 'quantity', label: 'Quantity', type: 'number', required: true, min: 0.01 },
        { key: 'unitPrice', label: 'Rate', type: 'money', required: true, min: 0 },
        { key: 'taxPercent', label: 'GST %', type: 'number', required: true, min: 0, max: 100 },
        { key: 'serviceDate', label: 'Service date', type: 'date', required: true },
      ],
      value: { encounterType: 'Other', sourceType: 'Manual', quantity: 1, taxPercent: 0, serviceDate: today() },
      submit: (v) => this.client.createCharge(v as never),
    }).subscribe(() => { this.notify.success('Charge added.'); this.bump(); });
  }

  protected generate(): void {
    this.forms.open({
      title: 'Generate invoice',
      fields: [
        { key: 'patientId', label: 'Patient', type: 'lookup', lookup: this.lookups.patient, required: true, wide: true, hint: 'All of the patient\'s unbilled charges of this type are included' },
        { key: 'invoiceType', label: 'Type', type: 'select', options: LISTS.invoiceType, required: true },
        { key: 'dueDate', label: 'Due date', type: 'date' },
        { key: 'notes', label: 'Notes', type: 'textarea', maxLength: 500 },
      ],
      value: { invoiceType: 'OPD' },
      submit: (v) => this.client.generateInvoice(v as never),
    }).subscribe((i) => { this.notify.success(`Invoice ${i.invoiceNumber} raised.`); this.open(i); });
  }

  protected deleteCharge(c: ChargeDto): void {
    this.dialogs.confirm({ title: 'Delete charge?', message: c.description, confirmText: 'Delete', danger: true })
      .subscribe((ok) => ok && this.client.deleteCharge(c.id).subscribe(() => this.bump()));
  }

  protected requestRefund(p: PaymentDto): void {
    this.forms.open({
      title: `Refund from ${p.receiptNumber}`,
      fields: [
        { key: 'amount', label: 'Amount', type: 'money', required: true, min: 0.01, max: p.amount - p.refundedAmount },
        { key: 'reason', label: 'Reason', type: 'textarea', required: true, maxLength: 500 },
      ],
      value: { amount: p.amount - p.refundedAmount },
      submitText: 'Request refund',
      submit: (v) => this.client.requestRefund(p.id, v as never),
    }).subscribe(() => { this.notify.success('Refund requested. Another person with approval rights must approve it.'); this.bump(); });
  }

  protected decide(r: RefundDto, approve: boolean): void {
    this.forms.open({
      title: `${approve ? 'Approve' : 'Reject'} refund ${r.refundNumber}`,
      fields: [{ key: 'note', label: 'Note', type: 'textarea', maxLength: 500 }],
      value: { approve },
      submitText: approve ? 'Approve' : 'Reject',
      submit: (v) => this.client.decideRefund(r.id, v as never),
    }, '480px').subscribe({ next: () => { this.notify.success(approve ? 'Refund approved.' : 'Refund rejected.'); this.bump(); } });
  }
}

@Component({
  selector: 'app-invoice',
  imports: [MatButtonModule, MatIconModule, MatCardModule, RouterLink, PageHeader, StatusChip, CanDirective, PrintHeader],
  template: `
    @if (details(); as d) {
      <app-page-header [title]="'Invoice ' + d.invoice.invoiceNumber" [subtitle]="d.invoice.patientName + ' · ' + d.invoice.invoiceType + ' · ' + fmt(d.invoice.invoiceDate, 'date')">
        <app-status [value]="d.invoice.status" />
        @if (d.invoice.balanceDue > 0 && d.invoice.status !== 'Cancelled') {
          <button mat-flat-button *appCan="P.billing.write" (click)="pay(d)"><mat-icon>payments</mat-icon>Record payment</button>
          <button mat-stroked-button *appCan="P.billing.discount" (click)="discount(d)"><mat-icon>percent</mat-icon>Discount</button>
        }
        @if (d.invoice.paidAmount === 0 && d.invoice.status !== 'Cancelled') {
          <button mat-button class="danger" *appCan="P.billing.write" (click)="cancel(d)">Cancel invoice</button>
        }
        <button mat-stroked-button (click)="print()"><mat-icon>print</mat-icon>Print</button>
      </app-page-header>
      <app-print-header title="Invoice" [facts]="printFacts(d)" />
      <mat-card class="detail-card printable">
        <table class="simple-table">
          <thead><tr><th>Date</th><th>Description</th><th class="num">Qty</th><th class="num">Rate</th><th class="num">GST</th><th class="num">Amount</th></tr></thead>
          <tbody>@for (l of d.lines; track l.id) {
            <tr class="clickable" (click)="viewLine(l)"><td>{{ fmt(l.serviceDate, 'date') }}</td><td>{{ l.description }}</td><td class="num">{{ l.quantity }}</td><td class="num">{{ fmt(l.unitPrice, 'money') }}</td>
              <td class="num">{{ fmt(l.taxAmount, 'money') }}</td><td class="num">{{ fmt(l.amount, 'money') }}</td></tr>
          }</tbody>
          <tfoot>
            <tr><th colspan="5">Subtotal</th><th class="num">{{ fmt(d.invoice.subTotal, 'money') }}</th></tr>
            <tr><th colspan="5">GST</th><th class="num">{{ fmt(d.invoice.taxAmount, 'money') }}</th></tr>
            @if (d.invoice.discountAmount) { <tr><th colspan="5">Discount ({{ d.invoice.discountReason }})</th><th class="num">-{{ fmt(d.invoice.discountAmount, 'money') }}</th></tr> }
            <tr><th colspan="5">Total</th><th class="num">{{ fmt(d.invoice.totalAmount, 'money') }}</th></tr>
            <tr><th colspan="5">Paid</th><th class="num">{{ fmt(d.invoice.paidAmount, 'money') }}</th></tr>
            @if (d.invoice.refundedAmount) { <tr><th colspan="5">Refunded</th><th class="num">{{ fmt(d.invoice.refundedAmount, 'money') }}</th></tr> }
            <tr class="total"><th colspan="5">Balance due</th><th class="num">{{ fmt(d.invoice.balanceDue, 'money') }}</th></tr>
          </tfoot>
        </table>
      </mat-card>
      <h2 class="section-title">Payments</h2>
      <table class="simple-table">
        <thead><tr><th>Receipt</th><th>Date</th><th>Method</th><th>Reference</th><th class="num">Amount</th></tr></thead>
        <tbody>@for (p of d.payments; track p.id) {
          <tr><td>{{ p.receiptNumber }}</td><td>{{ fmt(p.paidAt, 'datetime') }}</td><td>{{ p.method }}</td><td>{{ p.reference ?? '' }}</td><td class="num">{{ fmt(p.amount, 'money') }}</td></tr>
        } @empty { <tr><td colspan="5" class="empty">No payments yet.</td></tr> }</tbody>
      </table>
      @if (hospital.settings()?.invoiceFooter; as footer) { <p class="print-only pre">{{ footer }}</p> }
      <p class="no-print"><a routerLink="/billing">Back to billing</a></p>
    }
  `,
})
export class InvoicePage implements OnInit {
  private readonly client = inject(BillingClient);
  private readonly forms = inject(FormDialogService);
  private readonly dialogs = inject(DialogService);
  private readonly notify = inject(NotifyService);
  readonly id = input.required<string>();
  protected readonly P = P;
  protected readonly fmt = formatValue;
  protected readonly details = signal<InvoiceDetailsDto | null>(null);
  protected readonly hospital = inject(HospitalSettingsService);

  ngOnInit(): void {
    this.reload();
  }

  private reload(): void {
    this.client.getInvoiceDetails(this.id()).subscribe((d) => this.details.set(d));
  }

  protected pay(d: InvoiceDetailsDto): void {
    this.forms.open({
      title: 'Record payment',
      fields: [
        { key: 'amount', label: 'Amount', type: 'money', required: true, min: 0.01, max: d.invoice.balanceDue },
        { key: 'method', label: 'Method', type: 'select', options: LISTS.paymentMethod, required: true },
        { key: 'reference', label: 'Reference (card slip, UPI ref, cheque no.)', maxLength: 100 },
      ],
      value: { amount: d.invoice.balanceDue, method: 'Cash' },
      submit: (v) => this.client.recordPayment(d.invoice.id, v as never),
    }, '520px').subscribe((p) => { this.notify.success(`Receipt ${p.receiptNumber} issued.`); this.reload(); });
  }

  protected discount(d: InvoiceDetailsDto): void {
    this.forms.open({
      title: 'Apply discount',
      fields: [
        { key: 'amount', label: 'Discount amount', type: 'money', required: true, min: 0.01, max: d.invoice.balanceDue },
        { key: 'reason', label: 'Reason', type: 'textarea', required: true, maxLength: 500 },
      ],
      value: { rowVersion: d.invoice.rowVersion },
      submit: (v) => this.client.applyInvoiceDiscount(d.invoice.id, v as never),
    }, '520px').subscribe(() => { this.notify.success('Discount applied.'); this.reload(); });
  }

  protected cancel(d: InvoiceDetailsDto): void {
    this.dialogs.reason({ title: 'Cancel invoice?', message: 'Its charges go back to unbilled.', reasonLabel: 'Reason', confirmText: 'Cancel invoice', danger: true })
      .subscribe((reason) => reason && this.client.cancelInvoice(d.invoice.id, { reason }).subscribe({
        next: () => { this.notify.success('Invoice cancelled.'); this.reload(); },
        error: (e: ApiProblem) => this.notify.error(e.message),
      }));
  }

  private readonly lineDetails = inject(DetailsDialogService);

  protected viewLine(l: InvoiceLineDto): void {
    this.lineDetails.open<InvoiceLineDto>({
      title: l.description,
      load: () => this.client.getInvoiceLineById(this.id(), l.id),
      fields: [
        { label: 'Service date', key: 'serviceDate', type: 'date' }, { label: 'Quantity', key: 'quantity', type: 'number' }, { label: 'Rate', key: 'unitPrice', type: 'money' },
        { label: 'GST %', key: 'taxPercent', type: 'number' }, { label: 'GST', key: 'taxAmount', type: 'money' }, { label: 'Amount', key: 'amount', type: 'money' },
      ],
    }, '560px');
  }

  protected printFacts(d: InvoiceDetailsDto): [string, string][] {
    const i = d.invoice;
    return [['Invoice no.', i.invoiceNumber], ['Date', formatValue(i.invoiceDate, 'date')], ['Patient', i.patientName], ['Type', i.invoiceType], ['Status', i.status]];
  }

  protected print(): void {
    window.print();
  }
}
