// Generated from the service's OpenAPI document by tools/generate-api.py. Do not edit by hand.
import { PagedResult } from '../api-types';

export interface CreateEmergencyContactRequest {
  contactName: string;
  relation: string;
  phone: string;
  alternatePhone: string | null;
  address: string | null;
  priority: number;
  isLegalGuardian: boolean;
}

export interface CreateMedicalHistoryRequest {
  conditionName: string;
  diagnosisCode: string | null;
  diagnosedOn: string | null;
  status: string;
  notes: string | null;
}

export interface CreatePatientAllergyRequest {
  allergen: string;
  allergyType: string;
  severity: string;
  reaction: string | null;
  notes: string | null;
}

export interface CreatePatientDocumentRequest {
  documentType: string;
  title: string;
  storageUri: string;
  contentType: string | null;
  sizeBytes: number | null;
}

export interface CreatePatientRequest {
  firstName: string;
  middleName: string | null;
  lastName: string;
  dateOfBirth: string;
  gender: string;
  bloodGroup: string | null;
  maritalStatus: string | null;
  phone: string;
  alternatePhone: string | null;
  email: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  nationalId: string | null;
  occupation: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  emergencyContactRelation: string | null;
  insuranceProvider: string | null;
  insurancePolicyNumber: string | null;
}

export interface EmergencyContactDto {
  id: string;
  patientId: string;
  contactName: string;
  relation: string;
  phone: string;
  alternatePhone: string | null;
  address: string | null;
  priority: number;
  isLegalGuardian: boolean;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface MedicalHistoryDto {
  id: string;
  patientId: string;
  conditionName: string;
  diagnosisCode: string | null;
  diagnosedOn: string | null;
  status: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface PatientAllergyDto {
  id: string;
  patientId: string;
  allergen: string;
  allergyType: string;
  severity: string;
  reaction: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface PatientClinicalSummary {
  patient: PatientDto;
  allergies: PatientAllergyDto[];
  medicalHistory: MedicalHistoryDto[];
}

export interface PatientDocumentDto {
  id: string;
  patientId: string;
  documentType: string;
  title: string;
  storageUri: string;
  contentType: string | null;
  sizeBytes: number | null;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface PatientDto {
  id: string;
  patientNumber: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  dateOfBirth: string;
  gender: string;
  bloodGroup: string | null;
  maritalStatus: string | null;
  phone: string;
  alternatePhone: string | null;
  email: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  nationalId: string | null;
  occupation: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  emergencyContactRelation: string | null;
  insuranceProvider: string | null;
  insurancePolicyNumber: string | null;
  isActive: boolean;
  fullName: string;
  ageYears: number;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface UpdateEmergencyContactRequest {
  contactName: string;
  relation: string;
  phone: string;
  alternatePhone: string | null;
  address: string | null;
  priority: number;
  isLegalGuardian: boolean;
  rowVersion: string;
}

export interface UpdateMedicalHistoryRequest {
  conditionName: string;
  diagnosisCode: string | null;
  diagnosedOn: string | null;
  status: string;
  notes: string | null;
  rowVersion: string;
}

export interface UpdatePatientAllergyRequest {
  allergen: string;
  allergyType: string;
  severity: string;
  reaction: string | null;
  notes: string | null;
  rowVersion: string;
}

export interface UpdatePatientRequest {
  firstName: string;
  middleName: string | null;
  lastName: string;
  dateOfBirth: string;
  gender: string;
  bloodGroup: string | null;
  maritalStatus: string | null;
  phone: string;
  alternatePhone: string | null;
  email: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  nationalId: string | null;
  occupation: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  emergencyContactRelation: string | null;
  insuranceProvider: string | null;
  insurancePolicyNumber: string | null;
  isActive: boolean;
  rowVersion: string;
}
