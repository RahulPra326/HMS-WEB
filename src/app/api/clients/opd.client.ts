// Generated from the service's OpenAPI document by tools/generate-api.py. Do not edit by hand.
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClient } from '../api-client';
import { PagedResult } from '../api-types';
import { CancelVisitRequest, ConsultationNotesRequest, CreatePrescriptionItemRequest, CreateVisitLabTestRequest, FollowUpDto, PrescriptionItemDto, RecordVitalsRequest, UpdatePrescriptionItemRequest, VisitDto, VisitLabTestDto, WalkInVisitRequest } from '../models/opd';

@Injectable({ providedIn: 'root' })
export class OPDClient {
  private readonly api = inject(ApiClient);

  /** GET /api/v1/visits - List OPD visit records (paged, searchable, sortable) */
  listVisits(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; patientId?: string; doctorId?: string; visitDateFrom?: string; visitDateTo?: string; visitType?: string; status?: string } = {}): Observable<PagedResult<VisitDto>> {
    return this.api.get<PagedResult<VisitDto>>(`/api/v1/visits`, query);
  }

  /** GET /api/v1/visits/{id} */
  getVisitById(id: string): Observable<VisitDto> {
    return this.api.get<VisitDto>(`/api/v1/visits/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/visits/{visitId}/prescription */
  listPrescriptionItems(visitId: string): Observable<PrescriptionItemDto[]> {
    return this.api.get<PrescriptionItemDto[]>(`/api/v1/visits/${encodeURIComponent(visitId)}/prescription`);
  }

  /** POST /api/v1/visits/{visitId}/prescription */
  createPrescriptionItem(visitId: string, body: CreatePrescriptionItemRequest): Observable<PrescriptionItemDto> {
    return this.api.post<PrescriptionItemDto>(`/api/v1/visits/${encodeURIComponent(visitId)}/prescription`, body);
  }

  /** GET /api/v1/visits/{visitId}/prescription/{id} */
  getPrescriptionItemById(visitId: string, id: string): Observable<PrescriptionItemDto> {
    return this.api.get<PrescriptionItemDto>(`/api/v1/visits/${encodeURIComponent(visitId)}/prescription/${encodeURIComponent(id)}`);
  }

  /** PUT /api/v1/visits/{visitId}/prescription/{id} - Update a prescription item (send the rowVersion you read) */
  updatePrescriptionItem(visitId: string, id: string, body: UpdatePrescriptionItemRequest): Observable<PrescriptionItemDto> {
    return this.api.put<PrescriptionItemDto>(`/api/v1/visits/${encodeURIComponent(visitId)}/prescription/${encodeURIComponent(id)}`, body);
  }

  /** DELETE /api/v1/visits/{visitId}/prescription/{id} - Soft-delete a prescription item */
  deletePrescriptionItem(visitId: string, id: string): Observable<void> {
    return this.api.delete<void>(`/api/v1/visits/${encodeURIComponent(visitId)}/prescription/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/visits/{visitId}/lab-tests */
  listVisitLabTests(visitId: string): Observable<VisitLabTestDto[]> {
    return this.api.get<VisitLabTestDto[]>(`/api/v1/visits/${encodeURIComponent(visitId)}/lab-tests`);
  }

  /** POST /api/v1/visits/{visitId}/lab-tests */
  createVisitLabTest(visitId: string, body: CreateVisitLabTestRequest): Observable<VisitLabTestDto> {
    return this.api.post<VisitLabTestDto>(`/api/v1/visits/${encodeURIComponent(visitId)}/lab-tests`, body);
  }

  /** GET /api/v1/visits/{visitId}/lab-tests/{id} */
  getVisitLabTestById(visitId: string, id: string): Observable<VisitLabTestDto> {
    return this.api.get<VisitLabTestDto>(`/api/v1/visits/${encodeURIComponent(visitId)}/lab-tests/${encodeURIComponent(id)}`);
  }

  /** DELETE /api/v1/visits/{visitId}/lab-tests/{id} - Soft-delete a lab test request */
  deleteVisitLabTest(visitId: string, id: string): Observable<void> {
    return this.api.delete<void>(`/api/v1/visits/${encodeURIComponent(visitId)}/lab-tests/${encodeURIComponent(id)}`);
  }

  /** POST /api/v1/visits/walk-in */
  addWalkInVisit(body: WalkInVisitRequest): Observable<VisitDto> {
    return this.api.post<VisitDto>(`/api/v1/visits/walk-in`, body);
  }

  /** GET /api/v1/visits/queue - Waiting and in-progress visits in token order (doctors default to their own queue, today) */
  getOpdQueue(query: { doctorId?: string; date?: string } = {}): Observable<VisitDto[]> {
    return this.api.get<VisitDto[]>(`/api/v1/visits/queue`, query);
  }

  /** GET /api/v1/visits/follow-ups - Patients asked to come back in the range who have not returned to the doctor yet (?includeReturned=true for all) */
  getFollowUps(query: { from?: string; to?: string; doctorId?: string; includeReturned?: boolean } = {}): Observable<FollowUpDto[]> {
    return this.api.get<FollowUpDto[]>(`/api/v1/visits/follow-ups`, query);
  }

  /** PUT /api/v1/visits/{id}/vitals */
  recordVitals(id: string, body: RecordVitalsRequest): Observable<VisitDto> {
    return this.api.put<VisitDto>(`/api/v1/visits/${encodeURIComponent(id)}/vitals`, body);
  }

  /** POST /api/v1/visits/{id}/start */
  startConsultation(id: string): Observable<VisitDto> {
    return this.api.post<VisitDto>(`/api/v1/visits/${encodeURIComponent(id)}/start`, {});
  }

  /** PUT /api/v1/visits/{id}/notes */
  saveConsultationNotes(id: string, body: ConsultationNotesRequest): Observable<VisitDto> {
    return this.api.put<VisitDto>(`/api/v1/visits/${encodeURIComponent(id)}/notes`, body);
  }

  /** POST /api/v1/visits/{id}/complete - Close the consultation; publishes ConsultationCompleted, PrescriptionCreated and LabTestRequested */
  completeConsultation(id: string): Observable<VisitDto> {
    return this.api.post<VisitDto>(`/api/v1/visits/${encodeURIComponent(id)}/complete`, {});
  }

  /** POST /api/v1/visits/{id}/cancel */
  cancelVisit(id: string, body: CancelVisitRequest): Observable<VisitDto> {
    return this.api.post<VisitDto>(`/api/v1/visits/${encodeURIComponent(id)}/cancel`, body);
  }
}
