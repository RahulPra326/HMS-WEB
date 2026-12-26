// Generated from the service's OpenAPI document by tools/generate-api.py. Do not edit by hand.
import { PagedResult } from '../api-types';

export interface AdmissionChargeDto {
  id: string;
  admissionId: string;
  chargeType: string;
  description: string;
  quantity: number;
  unitPrice: number;
  chargeDate: string;
  amount: number;
  patientId: string;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface AdmissionDto {
  id: string;
  admissionNumber: string;
  patientId: string;
  patientName: string;
  patientPhone: string | null;
  doctorId: string;
  doctorName: string;
  wardId: string;
  wardName: string;
  bedId: string;
  bedNumber: string;
  dailyRate: number;
  admittedAt: string;
  admissionType: string;
  provisionalDiagnosis: string | null;
  expectedDischargeDate: string | null;
  attendantName: string | null;
  attendantPhone: string | null;
  attendantRelation: string | null;
  status: string;
  dischargeInitiatedAt: string | null;
  finalDiagnosis: string | null;
  invoiceId: string | null;
  billingClearedAt: string | null;
  dischargedAt: string | null;
  dischargeType: string | null;
  dischargeSummary: string | null;
  totalCharges: number;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface AdmissionNoteDto {
  id: string;
  admissionId: string;
  noteType: string;
  note: string;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface AdmitPatientRequest {
  patientId: string;
  doctorId: string;
  bedId: string;
  admissionType: string;
  provisionalDiagnosis: string | null;
  expectedDischargeDate: string | null;
  attendantName: string | null;
  attendantPhone: string | null;
  attendantRelation: string | null;
}

export interface BedDto {
  id: string;
  wardId: string;
  bedNumber: string;
  status: string;
  dailyRateOverride: number | null;
  features: string | null;
  roomId: string | null;
  roomNumber: string | null;
  wardName: string;
  wardType: string;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface CreateAdmissionChargeRequest {
  chargeType: string;
  description: string;
  quantity: number;
  unitPrice: number;
  chargeDate: string;
}

export interface CreateAdmissionNoteRequest {
  noteType: string;
  note: string;
}

export interface CreateBedRequest {
  bedNumber: string;
  dailyRateOverride: number | null;
  features: string | null;
  roomId?: string | null;
}

export interface CreateRoomRequest {
  roomNumber: string;
  roomType: string;
  floor: string | null;
  capacity: number;
  facilities: string | null;
}

export interface CreateWardRequest {
  code: string;
  name: string;
  wardType: string;
  genderPolicy: string;
  floor: string | null;
  dailyRate: number;
  nursingStation: string | null;
}

export interface DischargePatientRequest {
  dischargeType: string;
  dischargeSummary: string;
  overrideBilling: boolean;
}

export interface InitiateDischargeRequest {
  finalDiagnosis: string;
}

export interface RoomDto {
  id: string;
  wardId: string;
  roomNumber: string;
  roomType: string;
  floor: string | null;
  capacity: number;
  facilities: string | null;
  isActive: boolean;
  wardName: string;
  bedCount: number;
  occupiedBeds: number;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface TransferBedRequest {
  bedId: string;
  reason: string;
}

export interface UpdateBedRequest {
  bedNumber: string;
  status: string;
  dailyRateOverride: number | null;
  features: string | null;
  rowVersion: string;
  roomId?: string | null;
}

export interface UpdateRoomRequest {
  roomNumber: string;
  roomType: string;
  floor: string | null;
  capacity: number;
  facilities: string | null;
  isActive: boolean;
  rowVersion: string;
}

export interface UpdateWardRequest {
  code: string;
  name: string;
  wardType: string;
  genderPolicy: string;
  floor: string | null;
  dailyRate: number;
  nursingStation: string | null;
  isActive: boolean;
  rowVersion: string;
}

export interface WardDto {
  id: string;
  code: string;
  name: string;
  wardType: string;
  genderPolicy: string;
  floor: string | null;
  dailyRate: number;
  nursingStation: string | null;
  isActive: boolean;
  totalBeds: number;
  availableBeds: number;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}
