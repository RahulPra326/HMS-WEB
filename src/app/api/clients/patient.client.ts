// Generated from the service's OpenAPI document by tools/generate-api.py. Do not edit by hand.
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClient } from '../api-client';
import { PagedResult } from '../api-types';
import { CreateEmergencyContactRequest, CreateMedicalHistoryRequest, CreatePatientAllergyRequest, CreatePatientDocumentRequest, CreatePatientRequest, EmergencyContactDto, MedicalHistoryDto, PatientAllergyDto, PatientClinicalSummary, PatientDocumentDto, PatientDto, UpdateEmergencyContactRequest, UpdateMedicalHistoryRequest, UpdatePatientAllergyRequest, UpdatePatientRequest } from '../models/patient';

@Injectable({ providedIn: 'root' })
export class PatientClient {
  private readonly api = inject(ApiClient);

  /** GET /api/v1/patients - List patient records (paged, searchable, sortable) */
  listPatients(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; gender?: string; city?: string; isActive?: boolean } = {}): Observable<PagedResult<PatientDto>> {
    return this.api.get<PagedResult<PatientDto>>(`/api/v1/patients`, query);
  }

  /** POST /api/v1/patients */
  createPatient(body: CreatePatientRequest): Observable<PatientDto> {
    return this.api.post<PatientDto>(`/api/v1/patients`, body);
  }

  /** GET /api/v1/patients/{id} */
  getPatientById(id: string): Observable<PatientDto> {
    return this.api.get<PatientDto>(`/api/v1/patients/${encodeURIComponent(id)}`);
  }

  /** PUT /api/v1/patients/{id} - Update a patient (send the rowVersion you read) */
  updatePatient(id: string, body: UpdatePatientRequest): Observable<PatientDto> {
    return this.api.put<PatientDto>(`/api/v1/patients/${encodeURIComponent(id)}`, body);
  }

  /** DELETE /api/v1/patients/{id} - Soft-delete a patient */
  deletePatient(id: string): Observable<void> {
    return this.api.delete<void>(`/api/v1/patients/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/patients/{patientId}/allergies */
  listPatientAllergies(patientId: string): Observable<PatientAllergyDto[]> {
    return this.api.get<PatientAllergyDto[]>(`/api/v1/patients/${encodeURIComponent(patientId)}/allergies`);
  }

  /** POST /api/v1/patients/{patientId}/allergies */
  createPatientAllergy(patientId: string, body: CreatePatientAllergyRequest): Observable<PatientAllergyDto> {
    return this.api.post<PatientAllergyDto>(`/api/v1/patients/${encodeURIComponent(patientId)}/allergies`, body);
  }

  /** GET /api/v1/patients/{patientId}/allergies/{id} */
  getPatientAllergyById(patientId: string, id: string): Observable<PatientAllergyDto> {
    return this.api.get<PatientAllergyDto>(`/api/v1/patients/${encodeURIComponent(patientId)}/allergies/${encodeURIComponent(id)}`);
  }

  /** PUT /api/v1/patients/{patientId}/allergies/{id} - Update an allergy (send the rowVersion you read) */
  updatePatientAllergy(patientId: string, id: string, body: UpdatePatientAllergyRequest): Observable<PatientAllergyDto> {
    return this.api.put<PatientAllergyDto>(`/api/v1/patients/${encodeURIComponent(patientId)}/allergies/${encodeURIComponent(id)}`, body);
  }

  /** DELETE /api/v1/patients/{patientId}/allergies/{id} - Soft-delete an allergy */
  deletePatientAllergy(patientId: string, id: string): Observable<void> {
    return this.api.delete<void>(`/api/v1/patients/${encodeURIComponent(patientId)}/allergies/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/patients/{patientId}/medical-history */
  listMedicalHistories(patientId: string): Observable<MedicalHistoryDto[]> {
    return this.api.get<MedicalHistoryDto[]>(`/api/v1/patients/${encodeURIComponent(patientId)}/medical-history`);
  }

  /** POST /api/v1/patients/{patientId}/medical-history */
  createMedicalHistory(patientId: string, body: CreateMedicalHistoryRequest): Observable<MedicalHistoryDto> {
    return this.api.post<MedicalHistoryDto>(`/api/v1/patients/${encodeURIComponent(patientId)}/medical-history`, body);
  }

  /** GET /api/v1/patients/{patientId}/medical-history/{id} */
  getMedicalHistoryById(patientId: string, id: string): Observable<MedicalHistoryDto> {
    return this.api.get<MedicalHistoryDto>(`/api/v1/patients/${encodeURIComponent(patientId)}/medical-history/${encodeURIComponent(id)}`);
  }

  /** PUT /api/v1/patients/{patientId}/medical-history/{id} - Update a medical history entry (send the rowVersion you read) */
  updateMedicalHistory(patientId: string, id: string, body: UpdateMedicalHistoryRequest): Observable<MedicalHistoryDto> {
    return this.api.put<MedicalHistoryDto>(`/api/v1/patients/${encodeURIComponent(patientId)}/medical-history/${encodeURIComponent(id)}`, body);
  }

  /** DELETE /api/v1/patients/{patientId}/medical-history/{id} - Soft-delete a medical history entry */
  deleteMedicalHistory(patientId: string, id: string): Observable<void> {
    return this.api.delete<void>(`/api/v1/patients/${encodeURIComponent(patientId)}/medical-history/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/patients/{patientId}/documents */
  listPatientDocuments(patientId: string): Observable<PatientDocumentDto[]> {
    return this.api.get<PatientDocumentDto[]>(`/api/v1/patients/${encodeURIComponent(patientId)}/documents`);
  }

  /** POST /api/v1/patients/{patientId}/documents */
  createPatientDocument(patientId: string, body: CreatePatientDocumentRequest): Observable<PatientDocumentDto> {
    return this.api.post<PatientDocumentDto>(`/api/v1/patients/${encodeURIComponent(patientId)}/documents`, body);
  }

  /** GET /api/v1/patients/{patientId}/documents/{id} */
  getPatientDocumentById(patientId: string, id: string): Observable<PatientDocumentDto> {
    return this.api.get<PatientDocumentDto>(`/api/v1/patients/${encodeURIComponent(patientId)}/documents/${encodeURIComponent(id)}`);
  }

  /** DELETE /api/v1/patients/{patientId}/documents/{id} - Soft-delete a document record */
  deletePatientDocument(patientId: string, id: string): Observable<void> {
    return this.api.delete<void>(`/api/v1/patients/${encodeURIComponent(patientId)}/documents/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/patients/{patientId}/emergency-contacts */
  listEmergencyContacts(patientId: string): Observable<EmergencyContactDto[]> {
    return this.api.get<EmergencyContactDto[]>(`/api/v1/patients/${encodeURIComponent(patientId)}/emergency-contacts`);
  }

  /** POST /api/v1/patients/{patientId}/emergency-contacts */
  createEmergencyContact(patientId: string, body: CreateEmergencyContactRequest): Observable<EmergencyContactDto> {
    return this.api.post<EmergencyContactDto>(`/api/v1/patients/${encodeURIComponent(patientId)}/emergency-contacts`, body);
  }

  /** GET /api/v1/patients/{patientId}/emergency-contacts/{id} */
  getEmergencyContactById(patientId: string, id: string): Observable<EmergencyContactDto> {
    return this.api.get<EmergencyContactDto>(`/api/v1/patients/${encodeURIComponent(patientId)}/emergency-contacts/${encodeURIComponent(id)}`);
  }

  /** PUT /api/v1/patients/{patientId}/emergency-contacts/{id} - Update an emergency contact (send the rowVersion you read) */
  updateEmergencyContact(patientId: string, id: string, body: UpdateEmergencyContactRequest): Observable<EmergencyContactDto> {
    return this.api.put<EmergencyContactDto>(`/api/v1/patients/${encodeURIComponent(patientId)}/emergency-contacts/${encodeURIComponent(id)}`, body);
  }

  /** DELETE /api/v1/patients/{patientId}/emergency-contacts/{id} - Soft-delete an emergency contact */
  deleteEmergencyContact(patientId: string, id: string): Observable<void> {
    return this.api.delete<void>(`/api/v1/patients/${encodeURIComponent(patientId)}/emergency-contacts/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/patients/me - The signed-in patient's own record (patient portal) */
  getMyPatientRecord(): Observable<PatientDto> {
    return this.api.get<PatientDto>(`/api/v1/patients/me`);
  }

  /** GET /api/v1/patients/{id}/clinical-summary - Demographics, allergies and medical history in one call (used by OPD and IPD) */
  getPatientClinicalSummary(id: string): Observable<PatientClinicalSummary> {
    return this.api.get<PatientClinicalSummary>(`/api/v1/patients/${encodeURIComponent(id)}/clinical-summary`);
  }

  /** POST /api/v1/patients/{patientId}/documents/upload - Upload a PDF, JPEG or PNG (8 MB at most) as multipart/form-data: file, documentType, title */
  uploadPatientDocument(patientId: string, body: FormData): Observable<PatientDocumentDto> {
    return this.api.post<PatientDocumentDto>(`/api/v1/patients/${encodeURIComponent(patientId)}/documents/upload`, body);
  }

  /** GET /api/v1/patients/{patientId}/documents/{id}/content - Download the uploaded file */
  downloadPatientDocument(patientId: string, id: string): Observable<Blob> {
    return this.api.download(`/api/v1/patients/${encodeURIComponent(patientId)}/documents/${encodeURIComponent(id)}/content`);
  }
}
