import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { PatientClient } from '../api/clients/patient.client';
import { DoctorClient } from '../api/clients/doctor.client';
import { PharmacyClient } from '../api/clients/pharmacy.client';
import { InventoryClient } from '../api/clients/inventory.client';
import { LaboratoryClient } from '../api/clients/laboratory.client';
import { IPDClient } from '../api/clients/ipd.client';
import { IdentityClient } from '../api/clients/identity.client';
import { Option } from './form-dialog';

/** Search functions for lookup fields (patients, doctors, medicines...). */
@Injectable({ providedIn: 'root' })
export class Lookups {
  private readonly patients = inject(PatientClient);
  private readonly doctors = inject(DoctorClient);
  private readonly pharmacy = inject(PharmacyClient);
  private readonly inventory = inject(InventoryClient);
  private readonly lab = inject(LaboratoryClient);
  private readonly ipd = inject(IPDClient);
  private readonly identity = inject(IdentityClient);

  readonly user = (term: string): Observable<Option[]> =>
    this.identity.listUsers({ search: term, pageSize: 10 }).pipe(
      map((r) => r.items.map((u) => ({ value: u.id, label: `${u.firstName} ${u.lastName} · ${u.userName}` }))));

  /** Active specializations; `current` stays selectable when it has been switched off since. */
  specializations(current?: string | null): Observable<Option[]> {
    return this.doctors.listSpecializations({ pageSize: 100, isActive: true, sortBy: 'name' }).pipe(map((r) => names(r.items, current)));
  }

  medicineCategories(current?: string | null): Observable<Option[]> {
    return this.pharmacy.listMedicineCategories({ pageSize: 100, isActive: true, sortBy: 'name' }).pipe(map((r) => names(r.items, current)));
  }

  readonly patient = (term: string): Observable<Option[]> =>
    this.patients.listPatients({ search: term, pageSize: 10, isActive: true }).pipe(
      map((r) => r.items.map((p) => ({ value: p.id, label: `${p.fullName} · ${p.patientNumber} · ${p.phone}` }))));

  readonly doctor = (term: string): Observable<Option[]> =>
    this.doctors.listDoctors({ search: term, pageSize: 10, isActive: true }).pipe(
      map((r) => r.items.map((d) => ({ value: d.id, label: `Dr ${d.fullName} · ${d.departmentName}` }))));

  readonly medicine = (term: string): Observable<Option[]> =>
    this.pharmacy.listMedicines({ search: term, pageSize: 10, isActive: true }).pipe(
      map((r) => r.items.map((m) => ({ value: m.id, label: `${m.name}${m.strength ? ' ' + m.strength : ''} · ${m.form} · stock ${m.quantityOnHand}` }))));

  readonly item = (term: string): Observable<Option[]> =>
    this.inventory.listItems({ search: term, pageSize: 10, isActive: true }).pipe(
      map((r) => r.items.map((i) => ({ value: i.id, label: `${i.name} (${i.code}) · ${i.unit}` }))));

  readonly vendor = (term: string): Observable<Option[]> =>
    this.inventory.listVendors({ search: term, pageSize: 10, isActive: true }).pipe(
      map((r) => r.items.map((v) => ({ value: v.id, label: `${v.name} (${v.code})` }))));

  readonly labTest = (term: string): Observable<Option[]> =>
    this.lab.listLabTests({ search: term, pageSize: 10, isActive: true }).pipe(
      map((r) => r.items.map((t) => ({ value: t.id, label: `${t.name} (${t.code}) · ${t.sampleType}` }))));

  readonly availableBed = (term: string): Observable<Option[]> =>
    this.ipd.getAvailableBeds().pipe(
      map((beds) => beds
        .filter((b) => `${b.wardName} ${b.bedNumber} ${b.wardType}`.toLowerCase().includes(term.toLowerCase()))
        .slice(0, 20)
        .map((b) => ({ value: b.id, label: `${b.wardName} · ${b.roomNumber ? 'room ' + b.roomNumber + ' · ' : ''}bed ${b.bedNumber} · ${b.wardType}` }))));
}

function names(items: { name: string }[], current?: string | null): Option[] {
  const all = items.map((i) => i.name);
  if (current && !all.includes(current)) all.unshift(current);
  return all.map((n) => ({ value: n, label: n }));
}

/** Allowed values, mirroring the API validators. */
export const LISTS = {
  gender: ['Male', 'Female', 'Other', 'Unknown'],
  staffGender: ['Male', 'Female', 'Other'],
  bloodGroup: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'],
  maritalStatus: ['Single', 'Married', 'Divorced', 'Widowed', 'Other'],
  allergyType: ['Drug', 'Food', 'Environmental', 'Other'],
  severity: ['Mild', 'Moderate', 'Severe', 'LifeThreatening'],
  historyStatus: ['Active', 'Chronic', 'Resolved'],
  documentType: ['IdProof', 'InsuranceCard', 'Referral', 'Report', 'Consent', 'Other'],
  visitType: ['New', 'FollowUp', 'Emergency'],
  weekday: [
    { value: 0, label: 'Sunday' }, { value: 1, label: 'Monday' }, { value: 2, label: 'Tuesday' }, { value: 3, label: 'Wednesday' },
    { value: 4, label: 'Thursday' }, { value: 5, label: 'Friday' }, { value: 6, label: 'Saturday' },
  ],
  route: ['Oral', 'Intravenous', 'Intramuscular', 'Topical', 'Inhalation', 'Other'],
  priority: ['Routine', 'Urgent'],
  admissionType: ['Elective', 'Emergency', 'Transfer'],
  wardType: ['General', 'SemiPrivate', 'Private', 'ICU', 'NICU', 'Maternity', 'Emergency', 'Isolation'],
  roomType: ['General', 'SemiPrivate', 'Private', 'ICU', 'Isolation', 'Operation', 'Other'],
  genderPolicy: ['Mixed', 'Male', 'Female'],
  bedStatus: ['Available', 'Occupied', 'Cleaning', 'Maintenance', 'Reserved'],
  chargeType: ['Bed', 'Nursing', 'Procedure', 'Consumable', 'DoctorVisit', 'Medicine', 'Investigation', 'Other'],
  noteType: ['Nursing', 'Doctor', 'Progress', 'Handover', 'Medication'],
  dischargeType: ['Normal', 'AgainstMedicalAdvice', 'Referred', 'Absconded', 'Death'],
  medicineForm: ['Tablet', 'Capsule', 'Syrup', 'Injection', 'Ointment', 'Drops', 'Inhaler', 'Powder', 'Other'],
  saleType: ['Prescription', 'CounterSale', 'Inpatient'],
  adjustmentReason: ['Damage', 'Expired', 'CountCorrection', 'ReturnToVendor', 'PatientReturn', 'Other'],
  labCategory: ['Hematology', 'Biochemistry', 'Microbiology', 'Pathology', 'Immunology', 'Radiology', 'Serology', 'Other'],
  sampleType: ['Blood', 'Urine', 'Stool', 'Swab', 'Tissue', 'Sputum', 'Fluid', 'None', 'Other'],
  labSource: ['OPD', 'IPD', 'WalkIn'],
  resultFlag: ['Normal', 'Low', 'High', 'Critical', 'Abnormal'],
  encounterType: ['OPD', 'IPD', 'Lab', 'Pharmacy', 'Other'],
  invoiceType: ['OPD', 'IPD', 'Lab', 'Pharmacy', 'General'],
  paymentMethod: ['Cash', 'Card', 'UPI', 'BankTransfer', 'Insurance', 'Cheque'],
  itemCategory: ['Medicine', 'Consumable', 'Surgical', 'Equipment', 'Linen', 'Stationery', 'Other'],
  equipmentStatus: ['Available', 'InUse', 'UnderMaintenance', 'Retired'],
  maintenanceType: ['Preventive', 'Repair', 'Calibration', 'Inspection'],
  maintenanceOutcome: ['Working', 'NeedsFollowUp', 'OutOfService'],
  channel: ['Email', 'Sms', 'InApp'],
} as const;
