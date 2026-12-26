import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { DoctorClient } from '../../api/clients/doctor.client';
import { IdentityClient } from '../../api/clients/identity.client';
import { PharmacyClient } from '../../api/clients/pharmacy.client';
import { HospitalSettingsDto } from '../../api/models/identity';
import { AuthService } from '../../core/auth/auth.service';
import { P } from '../../core/auth/permissions';
import { HospitalSettingsService } from '../../core/config/hospital-settings.service';
import { Field, FormDialogService } from '../../shared/form-dialog';
import { MasterList, medicineCategorySource, specializationSource } from '../../shared/master-list';
import { NotifyService } from '../../shared/notify.service';
import { CanDirective, PageHeader, formatValue } from '../../shared/ui';

const PHONE = /^\+?[0-9 -]{7,20}$/;

const HOSPITAL_FIELDS: Field[] = [
  { key: 'hospitalName', label: 'Hospital name', required: true, maxLength: 150, wide: true, hint: 'Used in the header, on invoices and in every message to patients' },
  { key: 'legalName', label: 'Legal name', maxLength: 200, wide: true },
  { key: 'addressLine1', label: 'Address line 1', maxLength: 200, wide: true },
  { key: 'addressLine2', label: 'Address line 2', maxLength: 200, wide: true },
  { key: 'city', label: 'City', maxLength: 100 },
  { key: 'state', label: 'State', maxLength: 100 },
  { key: 'postalCode', label: 'PIN code', maxLength: 10 },
  { key: 'country', label: 'Country', maxLength: 100 },
  { key: 'phone', label: 'Phone', type: 'tel', maxLength: 20, pattern: PHONE },
  { key: 'email', label: 'Email', type: 'email', maxLength: 256 },
  { key: 'website', label: 'Website', maxLength: 200, pattern: /^https?:\/\/.+/, hint: 'Starts with https://' },
  { key: 'taxNumber', label: 'GSTIN', maxLength: 30 },
  { key: 'registrationNumber', label: 'Hospital registration no.', maxLength: 50 },
  { key: 'invoiceFooter', label: 'Text at the foot of invoices', type: 'textarea', maxLength: 500 },
];

@Component({
  selector: 'app-settings',
  imports: [MatTabsModule, MatCardModule, MatButtonModule, MatIconModule, RouterLink, PageHeader, CanDirective, MasterList],
  template: `
    <app-page-header title="Settings" subtitle="Hospital details and the lists used in forms" />
    <mat-tab-group animationDuration="0">
      <mat-tab label="Hospital">
        <div class="tab-actions">
          <a mat-stroked-button *appCan="P.notifications.write" routerLink="/notifications/templates"><mat-icon>mail</mat-icon>Message templates</a>
          <button mat-flat-button [disabled]="!settings()" (click)="edit()"><mat-icon>edit</mat-icon>Edit details</button>
        </div>
        @if (settings(); as s) {
          <mat-card class="detail-card">
            <dl class="details">
              @for (f of fields; track f.key) { <dt>{{ f.label }}</dt><dd>{{ value(s, f.key) }}</dd> }
              <dt>Last changed</dt><dd>{{ s.updatedAt ? fmt(s.updatedAt, 'datetime') : 'Not changed yet' }}</dd>
            </dl>
          </mat-card>
        }
      </mat-tab>
      @if (canSeeDoctors) { <mat-tab label="Specializations"><ng-template matTabContent><app-master-list [source]="specializations" /></ng-template></mat-tab> }
      @if (canSeeMedicines) { <mat-tab label="Medicine categories"><ng-template matTabContent><app-master-list [source]="categories" /></ng-template></mat-tab> }
    </mat-tab-group>
  `,
})
export class SettingsPage implements OnInit {
  private readonly client = inject(IdentityClient);
  private readonly shared = inject(HospitalSettingsService);
  private readonly forms = inject(FormDialogService);
  private readonly notify = inject(NotifyService);
  private readonly auth = inject(AuthService);
  protected readonly P = P;
  protected readonly fmt = formatValue;
  protected readonly fields = HOSPITAL_FIELDS;
  protected readonly settings = signal<HospitalSettingsDto | null>(null);
  protected readonly specializations = specializationSource(inject(DoctorClient));
  protected readonly categories = medicineCategorySource(inject(PharmacyClient));
  protected readonly canSeeDoctors = this.auth.hasPermission(P.doctors.read);
  protected readonly canSeeMedicines = this.auth.hasPermission(P.pharmacy.read);

  ngOnInit(): void {
    this.client.getHospitalSettings().subscribe((s) => this.settings.set(s));
  }

  protected value(s: HospitalSettingsDto, key: string): string {
    return formatValue((s as unknown as Record<string, unknown>)[key]);
  }

  protected edit(): void {
    this.client.getHospitalSettings().subscribe((fresh) => this.forms.open({
      title: 'Hospital details',
      fields: HOSPITAL_FIELDS,
      value: { ...fresh },
      submit: (v) => this.client.updateHospitalSettings(v as never),
    }, '860px').subscribe((saved) => { this.settings.set(saved); this.shared.set(saved); this.notify.success('Hospital details saved.'); }));
  }
}
