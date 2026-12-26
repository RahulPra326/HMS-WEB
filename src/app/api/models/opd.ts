// Generated from the service's OpenAPI document by tools/generate-api.py. Do not edit by hand.
import { PagedResult } from '../api-types';

export interface CancelVisitRequest {
  reason: string;
}

export interface ConsultationNotesRequest {
  symptoms: string | null;
  examination: string | null;
  diagnosis: string | null;
  diagnosisCode: string | null;
  clinicalNotes: string | null;
  advice: string | null;
  followUpDate: string | null;
  rowVersion: string;
}

export interface CreatePrescriptionItemRequest {
  medicineId: string;
  medicineName: string;
  dosage: string;
  frequency: string;
  route: string;
  durationDays: number;
  quantity: number;
  instructions: string | null;
}

export interface CreateVisitLabTestRequest {
  testId: string;
  testName: string;
  priority: string;
  notes: string | null;
}

export interface FollowUpDto {
  visitId: string;
  visitNumber: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  visitDate: string;
  followUpDate: string;
  returnedOn: string | null;
  isOverdue: boolean;
}

export interface PrescriptionItemDto {
  id: string;
  visitId: string;
  medicineId: string;
  medicineName: string;
  dosage: string;
  frequency: string;
  route: string;
  durationDays: number;
  quantity: number;
  instructions: string | null;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface RecordVitalsRequest {
  temperatureC: number | null;
  pulseRate: number | null;
  respiratoryRate: number | null;
  bpSystolic: number | null;
  bpDiastolic: number | null;
  spO2: number | null;
  weightKg: number | null;
  heightCm: number | null;
}

export interface UpdatePrescriptionItemRequest {
  medicineId: string;
  medicineName: string;
  dosage: string;
  frequency: string;
  route: string;
  durationDays: number;
  quantity: number;
  instructions: string | null;
  rowVersion: string;
}

export interface VisitDto {
  id: string;
  visitNumber: string;
  appointmentId: string | null;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  departmentName: string | null;
  visitDate: string;
  tokenNumber: number;
  visitType: string;
  status: string;
  chiefComplaint: string | null;
  consultationFee: number;
  temperatureC: number | null;
  pulseRate: number | null;
  respiratoryRate: number | null;
  bpSystolic: number | null;
  bpDiastolic: number | null;
  spO2: number | null;
  weightKg: number | null;
  heightCm: number | null;
  vitalsRecordedAt: string | null;
  symptoms: string | null;
  examination: string | null;
  diagnosis: string | null;
  diagnosisCode: string | null;
  clinicalNotes: string | null;
  advice: string | null;
  followUpDate: string | null;
  startedAt: string | null;
  completedAt: string | null;
  cancelReason: string | null;
  prescriptionItemCount: number;
  labTestCount: number;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface VisitLabTestDto {
  id: string;
  visitId: string;
  testId: string;
  testName: string;
  priority: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface WalkInVisitRequest {
  patientId: string;
  doctorId: string;
  visitType: string;
  chiefComplaint: string | null;
}
