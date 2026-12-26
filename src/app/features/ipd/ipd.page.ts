import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatCardModule } from '@angular/material/card';
import { MatTabsModule } from '@angular/material/tabs';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { DetailsDialogService } from '../../shared/details-dialog';
import { IPDClient } from '../../api/clients/ipd.client';
import { AdmissionChargeDto, AdmissionDto, AdmissionNoteDto, BedDto, RoomDto, WardDto } from '../../api/models/ipd';
import { Column, DataTable, ListQuery } from '../../shared/data-table';
import { Field, FormDialogService } from '../../shared/form-dialog';
import { CanDirective, PageHeader, StatusChip, formatValue, today } from '../../shared/ui';
import { DialogService } from '../../shared/dialogs';
import { NotifyService } from '../../shared/notify.service';
import { LISTS, Lookups } from '../../shared/lookups';
import { P } from '../../core/auth/permissions';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-admissions',
  imports: [DataTable, PageHeader, CanDirective, MatButtonModule, MatIconModule, MatFormFieldModule, MatSelectModule, FormsModule, RouterLink],
  template: `
    <app-page-header title="In-patients">
      <a mat-stroked-button routerLink="/ipd/wards"><mat-icon>bed</mat-icon>Wards & beds</a>
      <button mat-flat-button *appCan="P.ipd.write" (click)="admit()"><mat-icon>login</mat-icon>Admit patient</button>
    </app-page-header>
    <app-data-table [columns]="columns" [load]="load" [refresh]="refresh()" [rowClick]="open" searchPlaceholder="Search by patient or admission number">
      <mat-form-field filters appearance="outline" subscriptSizing="dynamic"><mat-label>Status</mat-label>
        <mat-select [ngModel]="status()" (ngModelChange)="status.set($event); refresh.set(refresh() + 1)">
          <mat-option [value]="null">All</mat-option>
          @for (s of statuses; track s) { <mat-option [value]="s">{{ s }}</mat-option> }
        </mat-select>
      </mat-form-field>
    </app-data-table>
  `,
})
export class AdmissionsPage {
  private readonly client = inject(IPDClient);
  private readonly forms = inject(FormDialogService);
  private readonly lookups = inject(Lookups);
  private readonly router = inject(Router);
  protected readonly P = P;
  protected readonly statuses = ['Admitted', 'DischargeInitiated', 'Discharged', 'Cancelled'];
  protected readonly refresh = signal(0);
  protected readonly status = signal<string | null>('Admitted');

  protected readonly columns: Column<AdmissionDto>[] = [
    { key: 'admissionNumber', label: 'Admission no.' }, { key: 'patientName', label: 'Patient' }, { key: 'wardName', label: 'Ward' },
    { key: 'bedNumber', label: 'Bed' }, { key: 'doctorName', label: 'Doctor' }, { key: 'admittedAt', label: 'Admitted', type: 'datetime' },
    { key: 'status', label: 'Status', type: 'status' },
  ];
  protected readonly load = (q: ListQuery) => this.client.listAdmissions({ ...q, status: this.status() ?? undefined });
  protected readonly open = (a: AdmissionDto) => void this.router.navigate(['/ipd/admissions', a.id]);

  protected admit(): void {
    this.forms.open({
      title: 'Admit patient',
      fields: [
        { key: 'patientId', label: 'Patient', type: 'lookup', lookup: this.lookups.patient, required: true, wide: true },
        { key: 'doctorId', label: 'Admitting doctor', type: 'lookup', lookup: this.lookups.doctor, required: true, wide: true },
        { key: 'bedId', label: 'Bed', type: 'lookup', lookup: this.lookups.availableBed, required: true, wide: true, hint: 'Type a ward name or bed number' },
        { key: 'admissionType', label: 'Admission type', type: 'select', options: LISTS.admissionType, required: true },
        { key: 'expectedDischargeDate', label: 'Expected discharge', type: 'date' },
        { key: 'provisionalDiagnosis', label: 'Provisional diagnosis', type: 'textarea', maxLength: 500 },
        { key: 'attendantName', label: 'Attendant name', maxLength: 150 },
        { key: 'attendantPhone', label: 'Attendant phone', type: 'tel', maxLength: 20 },
        { key: 'attendantRelation', label: 'Relation', maxLength: 50 },
      ],
      value: { admissionType: 'Elective' },
      submit: (v) => this.client.admitPatient(v as never),
    }, '820px').subscribe((a) => void this.router.navigate(['/ipd/admissions', a.id]));
  }
}

@Component({
  selector: 'app-admission',
  imports: [MatButtonModule, MatIconModule, MatCardModule, MatTabsModule, RouterLink, DataTable, PageHeader, StatusChip, CanDirective],
  template: `
    @if (admission(); as a) {
      <app-page-header [title]="a.patientName" [subtitle]="a.admissionNumber + ' · ' + a.wardName + ' bed ' + a.bedNumber + ' · Dr ' + a.doctorName">
        <app-status [value]="a.status" />
        @if (a.status === 'Admitted') {
          <button mat-stroked-button *appCan="P.ipd.write" (click)="transfer(a)"><mat-icon>swap_horiz</mat-icon>Transfer bed</button>
          <button mat-flat-button *appCan="P.ipd.discharge" (click)="initiate(a)"><mat-icon>exit_to_app</mat-icon>Start discharge</button>
        }
        @if (a.status === 'DischargeInitiated') {
          <button mat-flat-button *appCan="P.ipd.discharge" (click)="discharge(a)"><mat-icon>check</mat-icon>Discharge</button>
        }
      </app-page-header>
      <mat-card class="detail-card">
        <dl class="details">
          <dt>Admitted</dt><dd>{{ fmt(a.admittedAt, 'datetime') }} ({{ a.admissionType }})</dd>
          <dt>Daily rate</dt><dd>{{ fmt(a.dailyRate, 'money') }}</dd>
          <dt>Charges so far</dt><dd>{{ fmt(a.totalCharges, 'money') }}</dd>
          <dt>Provisional diagnosis</dt><dd>{{ a.provisionalDiagnosis ?? '-' }}</dd>
          <dt>Expected discharge</dt><dd>{{ fmt(a.expectedDischargeDate, 'date') }}</dd>
          <dt>Attendant</dt><dd>{{ a.attendantName ?? '-' }} {{ a.attendantRelation ? '(' + a.attendantRelation + ')' : '' }} {{ a.attendantPhone ?? '' }}</dd>
          @if (a.status !== 'Admitted') {
            <dt>Final diagnosis</dt><dd>{{ a.finalDiagnosis ?? '-' }}</dd>
            <dt>Billing</dt><dd>{{ a.billingClearedAt ? 'Settled ' + fmt(a.billingClearedAt, 'datetime') : (a.invoiceId ? 'Final invoice raised, awaiting payment' : 'Waiting for final invoice') }}
              @if (a.invoiceId) { · <a [routerLink]="['/billing/invoices', a.invoiceId]">Open invoice</a> }</dd>
          }
          @if (a.dischargedAt) { <dt>Discharged</dt><dd>{{ fmt(a.dischargedAt, 'datetime') }} · {{ a.dischargeType }}</dd> }
        </dl>
      </mat-card>
      <mat-tab-group animationDuration="0">
        <mat-tab label="Charges">
          @if (a.status !== 'Discharged') {
            <div class="tab-actions"><button mat-flat-button *appCan="P.ipd.write" (click)="addCharge(a)"><mat-icon>add</mat-icon>Add charge</button></div>
          }
          <app-data-table [columns]="chargeColumns" [load]="loadCharges" [refresh]="refresh()" [rowClick]="viewCharge" [searchable]="false" emptyText="No charges yet. Bed charges post daily." />
        </mat-tab>
        <mat-tab label="Notes">
          @if (a.status !== 'Discharged') {
            <div class="tab-actions"><button mat-flat-button *appCan="P.ipd.write" (click)="addNote(a)"><mat-icon>add</mat-icon>Add note</button></div>
          }
          <app-data-table [columns]="noteColumns" [load]="loadNotes" [refresh]="refresh()" [rowClick]="viewNote" [searchable]="false" emptyText="No notes." />
        </mat-tab>
        @if (a.dischargeSummary) {
          <mat-tab label="Discharge summary"><mat-card class="detail-card"><p class="pre">{{ a.dischargeSummary }}</p></mat-card></mat-tab>
        }
      </mat-tab-group>
    }
  `,
})
export class AdmissionPage implements OnInit {
  private readonly client = inject(IPDClient);
  private readonly forms = inject(FormDialogService);
  private readonly dialogs = inject(DialogService);
  private readonly notify = inject(NotifyService);
  private readonly lookups = inject(Lookups);
  readonly id = input.required<string>();
  protected readonly P = P;
  protected readonly fmt = formatValue;
  protected readonly admission = signal<AdmissionDto | null>(null);
  protected readonly refresh = signal(0);

  protected readonly chargeColumns: Column<AdmissionChargeDto>[] = [
    { key: 'chargeDate', label: 'Date', type: 'date' }, { key: 'chargeType', label: 'Type' }, { key: 'description', label: 'Description' },
    { key: 'quantity', label: 'Qty' }, { key: 'unitPrice', label: 'Rate', type: 'money' }, { key: 'amount', label: 'Amount', type: 'money' },
  ];
  protected readonly noteColumns: Column<AdmissionNoteDto>[] = [
    { key: 'noteType', label: 'Type' }, { key: 'note', label: 'Note' },
  ];
  protected readonly loadCharges = () => this.client.listAdmissionCharges(this.id());
  protected readonly loadNotes = () => this.client.listAdmissionNotes(this.id());
  private readonly details = inject(DetailsDialogService);
  protected readonly viewCharge = (c: AdmissionChargeDto) => this.details.open<AdmissionChargeDto>({
    title: c.description,
    load: () => this.client.getAdmissionChargeById(this.id(), c.id),
    fields: [
      { label: 'Date', key: 'chargeDate', type: 'date' }, { label: 'Type', key: 'chargeType' }, { label: 'Description', key: 'description' },
      { label: 'Quantity', key: 'quantity', type: 'number' }, { label: 'Rate', key: 'unitPrice', type: 'money' }, { label: 'Amount', key: 'amount', type: 'money' },
      { label: 'Recorded', key: 'createdAt', type: 'datetime' },
    ],
  }, '560px');
  protected readonly viewNote = (n: AdmissionNoteDto) => this.details.open<AdmissionNoteDto>({
    title: `${n.noteType} note`,
    load: () => this.client.getAdmissionNoteById(this.id(), n.id),
    fields: [{ label: 'Type', key: 'noteType' }, { label: 'Written', key: 'createdAt', type: 'datetime' }, { label: 'Note', key: 'note' }],
  }, '640px');

  ngOnInit(): void {
    this.reload();
  }

  private reload(): void {
    this.client.getAdmissionById(this.id()).subscribe((a) => this.admission.set(a));
    this.refresh.update((n) => n + 1);
  }

  private saved(message: string): void {
    this.notify.success(message);
    this.reload();
  }

  protected transfer(a: AdmissionDto): void {
    this.forms.open({
      title: 'Transfer to another bed',
      fields: [
        { key: 'bedId', label: 'New bed', type: 'lookup', lookup: this.lookups.availableBed, required: true, wide: true },
        { key: 'reason', label: 'Reason', type: 'textarea', required: true, maxLength: 250 },
      ],
      submit: (v) => this.client.transferBed(a.id, v as never),
    }).subscribe(() => this.saved('Patient transferred.'));
  }

  protected initiate(a: AdmissionDto): void {
    this.forms.open({
      title: 'Start discharge',
      fields: [{ key: 'finalDiagnosis', label: 'Final diagnosis', type: 'textarea', required: true, maxLength: 1000 }],
      submitText: 'Start discharge',
      submit: (v) => this.client.initiateDischarge(a.id, v as never),
    }).subscribe(() => this.saved('Discharge started. Billing will raise the final invoice.'));
  }

  protected discharge(a: AdmissionDto): void {
    const fields: Field[] = [
      { key: 'dischargeType', label: 'Discharge type', type: 'select', options: LISTS.dischargeType, required: true },
      { key: 'dischargeSummary', label: 'Discharge summary', type: 'textarea', required: true, maxLength: 8000 },
      { key: 'overrideBilling', label: 'Discharge before the bill is settled (needs approval rights)', type: 'checkbox' },
    ];
    this.forms.open({ title: 'Discharge patient', fields, value: { dischargeType: 'Normal', overrideBilling: false }, submitText: 'Discharge',
      submit: (v) => this.client.dischargePatient(a.id, v as never) }, '760px')
      .subscribe(() => this.saved('Patient discharged. The bed is now marked for cleaning.'));
  }

  protected addCharge(a: AdmissionDto): void {
    this.forms.open({
      title: 'Add charge',
      fields: [
        { key: 'chargeType', label: 'Type', type: 'select', options: LISTS.chargeType, required: true },
        { key: 'description', label: 'Description', required: true, maxLength: 200 },
        { key: 'quantity', label: 'Quantity', type: 'number', required: true, min: 0.01 },
        { key: 'unitPrice', label: 'Rate', type: 'money', required: true, min: 0 },
        { key: 'chargeDate', label: 'Date', type: 'date', required: true },
      ],
      value: { quantity: 1, chargeDate: today() },
      submit: (v) => this.client.createAdmissionCharge(a.id, v as never),
    }).subscribe(() => this.saved('Charge added.'));
  }

  protected addNote(a: AdmissionDto): void {
    this.forms.open({
      title: 'Add note',
      fields: [
        { key: 'noteType', label: 'Type', type: 'select', options: LISTS.noteType, required: true },
        { key: 'note', label: 'Note', type: 'textarea', required: true, maxLength: 4000 },
      ],
      value: { noteType: 'Nursing' },
      submit: (v) => this.client.createAdmissionNote(a.id, v as never),
    }).subscribe(() => this.saved('Note added.'));
  }
}

const WARD_FIELDS: Field[] = [
  { key: 'code', label: 'Code', required: true, maxLength: 20 },
  { key: 'name', label: 'Name', required: true, maxLength: 100 },
  { key: 'wardType', label: 'Type', type: 'select', options: LISTS.wardType, required: true },
  { key: 'genderPolicy', label: 'Gender policy', type: 'select', options: LISTS.genderPolicy, required: true },
  { key: 'floor', label: 'Floor', maxLength: 20 },
  { key: 'dailyRate', label: 'Daily bed rate', type: 'money', required: true, min: 0 },
  { key: 'nursingStation', label: 'Nursing station', maxLength: 50 },
];

const ROOM_FIELDS: Field[] = [
  { key: 'roomNumber', label: 'Room number', required: true, maxLength: 20 },
  { key: 'roomType', label: 'Type', type: 'select', options: LISTS.roomType, required: true },
  { key: 'capacity', label: 'Beds that fit', type: 'number', required: true, min: 1, max: 50 },
  { key: 'floor', label: 'Floor', maxLength: 20 },
  { key: 'facilities', label: 'Facilities (e.g. attached bath, AC)', maxLength: 200, wide: true },
];

/** Ward list with a bed board per ward. */
@Component({
  selector: 'app-wards',
  imports: [MatButtonModule, MatIconModule, MatExpansionModule, MatTooltipModule, MatMenuModule, PageHeader, CanDirective, StatusChip],
  template: `
    <app-page-header title="Wards & beds">
      <button mat-flat-button *appCan="P.ipd.manageBeds" (click)="editWard()"><mat-icon>add</mat-icon>Add ward</button>
    </app-page-header>
    <mat-accordion multi>
      @for (w of wards(); track w.id) {
        <mat-expansion-panel (opened)="loadBeds(w)">
          <mat-expansion-panel-header>
            <mat-panel-title>{{ w.name }} <small class="muted">&nbsp;{{ w.code }} · {{ w.wardType }}</small></mat-panel-title>
            <mat-panel-description>{{ w.availableBeds }} of {{ w.totalBeds }} beds free · {{ fmt(w.dailyRate, 'money') }}/day</mat-panel-description>
          </mat-expansion-panel-header>
          <div class="bed-board">
            @for (b of beds()[w.id] ?? []; track b.id) {
              <button class="bed" [attr.data-status]="b.status" [matTooltip]="b.features ?? ''" [matMenuTriggerFor]="bedMenu" [disabled]="!canManage">
                <mat-icon>bed</mat-icon><span>{{ b.roomNumber ? b.roomNumber + ' / ' : '' }}{{ b.bedNumber }}</span><app-status [value]="b.status" />
              </button>
              <mat-menu #bedMenu="matMenu">
                <button mat-menu-item (click)="editBed(w, b)"><mat-icon>edit</mat-icon>Edit bed</button>
                <button mat-menu-item (click)="deleteBed(w, b)" [disabled]="b.status === 'Occupied'"><mat-icon>delete</mat-icon>Delete bed</button>
              </mat-menu>
            } @empty { <p>No beds yet.</p> }
          </div>
          @if ((rooms()[w.id] ?? []).length) {
            <table class="simple-table">
              <thead><tr><th>Room</th><th>Type</th><th>Floor</th><th class="num">Beds</th><th class="num">Occupied</th><th>Facilities</th><th>Status</th><th></th></tr></thead>
              <tbody>@for (r of rooms()[w.id]; track r.id) {
                <tr><td>{{ r.roomNumber }}</td><td>{{ r.roomType }}</td><td>{{ r.floor ?? '-' }}</td><td class="num">{{ r.bedCount }} of {{ r.capacity }}</td><td class="num">{{ r.occupiedBeds }}</td>
                  <td>{{ r.facilities ?? '-' }}</td><td><app-status [value]="r.isActive ? 'Active' : 'Inactive'" /></td>
                  <td class="row-actions">
                    <button mat-icon-button *appCan="P.ipd.manageBeds" (click)="editRoom(w, r)" aria-label="Edit room"><mat-icon>edit</mat-icon></button>
                    <button mat-icon-button *appCan="P.ipd.manageBeds" (click)="deleteRoom(w, r)" aria-label="Delete room"><mat-icon>delete</mat-icon></button>
                  </td></tr>
              }</tbody>
            </table>
          }
          <div class="tab-actions">
            <button mat-stroked-button *appCan="P.ipd.manageBeds" (click)="editRoom(w)"><mat-icon>meeting_room</mat-icon>Add room</button>
            <button mat-stroked-button *appCan="P.ipd.manageBeds" (click)="editBed(w)"><mat-icon>add</mat-icon>Add bed</button>
            <button mat-button *appCan="P.ipd.manageBeds" (click)="editWard(w)"><mat-icon>edit</mat-icon>Edit ward</button>
            <button mat-button class="danger" *appCan="P.ipd.manageBeds" (click)="deleteWard(w)"><mat-icon>delete</mat-icon>Delete ward</button>
          </div>
        </mat-expansion-panel>
      }
    </mat-accordion>
  `,
})
export class WardsPage implements OnInit {
  private readonly client = inject(IPDClient);
  private readonly forms = inject(FormDialogService);
  private readonly notify = inject(NotifyService);
  private readonly dialogs = inject(DialogService);
  protected readonly canManage = inject(AuthService).hasPermission(P.ipd.manageBeds);
  protected readonly P = P;
  protected readonly fmt = formatValue;
  protected readonly wards = signal<WardDto[]>([]);
  protected readonly beds = signal<Record<string, BedDto[]>>({});
  protected readonly rooms = signal<Record<string, RoomDto[]>>({});

  ngOnInit(): void {
    this.reload();
  }

  private reload(): void {
    this.client.listWards({ pageSize: 100 }).subscribe((r) => this.wards.set(r.items));
  }

  protected loadBeds(w: WardDto): void {
    this.client.listBeds(w.id).subscribe((b) => this.beds.update((all) => ({ ...all, [w.id]: b })));
    this.client.listRooms(w.id).subscribe((r) => this.rooms.update((all) => ({ ...all, [w.id]: r })));
  }

  protected editRoom(w: WardDto, r?: RoomDto): void {
    if (r) { this.client.getRoomById(w.id, r.id).subscribe((fresh) => this.openRoom(w, fresh)); return; }
    this.openRoom(w);
  }

  protected deleteRoom(w: WardDto, r: RoomDto): void {
    this.dialogs.delete(`room ${r.roomNumber}`, () => this.client.deleteRoom(w.id, r.id), 'Move its beds to another room first.').subscribe(() => this.loadBeds(w));
  }

  private openRoom(w: WardDto, r?: RoomDto): void {
    this.forms.open({
      title: r ? `Room ${r.roomNumber}` : `Add room to ${w.name}`,
      fields: r ? [...ROOM_FIELDS, { key: 'isActive', label: 'Active', type: 'checkbox' }] : ROOM_FIELDS,
      value: r ? { ...r } : { roomType: 'General', capacity: 4, floor: w.floor },
      submit: (v) => (r ? this.client.updateRoom(w.id, r.id, v as never) : this.client.createRoom(w.id, v as never)),
    }).subscribe(() => { this.notify.success('Room saved.'); this.loadBeds(w); });
  }

  protected editWard(w?: WardDto): void {
    if (w) { this.client.getWardById(w.id).subscribe((fresh) => this.openWard(fresh)); return; }
    this.openWard();
  }

  protected deleteWard(w: WardDto): void {
    this.dialogs.delete(`ward ${w.name}`, () => this.client.deleteWard(w.id), 'Only a ward with no occupied beds can be deleted.').subscribe(() => this.reload());
  }

  protected deleteBed(w: WardDto, b: BedDto): void {
    this.dialogs.delete(`bed ${b.bedNumber}`, () => this.client.deleteBed(w.id, b.id)).subscribe(() => { this.loadBeds(w); this.reload(); });
  }

  private openWard(w?: WardDto): void {
    this.forms.open({
      title: w ? 'Edit ward' : 'Add ward',
      fields: w ? [...WARD_FIELDS, { key: 'isActive', label: 'Active', type: 'checkbox' }] : WARD_FIELDS,
      value: w ? { ...w } : { genderPolicy: 'Mixed', wardType: 'General' },
      submit: (v) => (w ? this.client.updateWard(w.id, v as never) : this.client.createWard(v as never)),
    }).subscribe(() => { this.notify.success('Ward saved.'); this.reload(); });
  }

  protected editBed(w: WardDto, b?: BedDto): void {
    if (b) { this.client.getBedById(w.id, b.id).subscribe((fresh) => this.openBed(w, fresh)); return; }
    this.openBed(w);
  }

  private openBed(w: WardDto, b?: BedDto): void {
    // Rooms as they are now: another user may have added one since the ward was opened.
    this.client.listRooms(w.id).subscribe((rooms) => this.openBedForm(w, rooms, b));
  }

  private openBedForm(w: WardDto, rooms: RoomDto[], b?: BedDto): void {
    const options = rooms.filter((r) => r.id === b?.roomId || (r.isActive && r.bedCount < r.capacity)).map((r) => ({ value: r.id, label: `${r.roomNumber} · ${r.roomType} · ${r.bedCount} of ${r.capacity} beds` }));
    const fields: Field[] = [
      { key: 'bedNumber', label: 'Bed number', required: true, maxLength: 20 },
      { key: 'roomId', label: 'Room', type: 'select', options, hint: 'Optional. Full rooms are not listed' },
      { key: 'dailyRateOverride', label: 'Daily rate (leave blank for ward rate)', type: 'money', min: 0 },
      { key: 'features', label: 'Features (e.g. oxygen, monitor)', maxLength: 200, wide: true },
    ];
    if (b) fields.splice(1, 0, { key: 'status', label: 'Status', type: 'select', options: LISTS.bedStatus, required: true, hint: 'Occupied is set by admissions' });
    this.forms.open({
      title: b ? `Bed ${b.bedNumber}` : `Add bed to ${w.name}`,
      fields,
      value: b ? { ...b } : {},
      submit: (v) => (b ? this.client.updateBed(w.id, b.id, v as never) : this.client.createBed(w.id, v as never)),
    }).subscribe((_: unknown) => { this.notify.success('Bed saved.'); this.loadBeds(w); this.reload(); });
  }
}

