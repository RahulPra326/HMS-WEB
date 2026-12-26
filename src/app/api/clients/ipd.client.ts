// Generated from the service's OpenAPI document by tools/generate-api.py. Do not edit by hand.
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClient } from '../api-client';
import { PagedResult } from '../api-types';
import { AdmissionChargeDto, AdmissionDto, AdmissionNoteDto, AdmitPatientRequest, BedDto, CreateAdmissionChargeRequest, CreateAdmissionNoteRequest, CreateBedRequest, CreateRoomRequest, CreateWardRequest, DischargePatientRequest, InitiateDischargeRequest, RoomDto, TransferBedRequest, UpdateBedRequest, UpdateRoomRequest, UpdateWardRequest, WardDto } from '../models/ipd';

@Injectable({ providedIn: 'root' })
export class IPDClient {
  private readonly api = inject(ApiClient);

  /** GET /api/v1/beds/available */
  getAvailableBeds(query: { wardType?: string } = {}): Observable<BedDto[]> {
    return this.api.get<BedDto[]>(`/api/v1/beds/available`, query);
  }

  /** GET /api/v1/wards - List ward records (paged, searchable, sortable) */
  listWards(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; wardType?: string; isActive?: boolean } = {}): Observable<PagedResult<WardDto>> {
    return this.api.get<PagedResult<WardDto>>(`/api/v1/wards`, query);
  }

  /** POST /api/v1/wards */
  createWard(body: CreateWardRequest): Observable<WardDto> {
    return this.api.post<WardDto>(`/api/v1/wards`, body);
  }

  /** GET /api/v1/wards/{id} */
  getWardById(id: string): Observable<WardDto> {
    return this.api.get<WardDto>(`/api/v1/wards/${encodeURIComponent(id)}`);
  }

  /** PUT /api/v1/wards/{id} - Update a ward (send the rowVersion you read) */
  updateWard(id: string, body: UpdateWardRequest): Observable<WardDto> {
    return this.api.put<WardDto>(`/api/v1/wards/${encodeURIComponent(id)}`, body);
  }

  /** DELETE /api/v1/wards/{id} - Soft-delete a ward */
  deleteWard(id: string): Observable<void> {
    return this.api.delete<void>(`/api/v1/wards/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/wards/{wardId}/beds */
  listBeds(wardId: string): Observable<BedDto[]> {
    return this.api.get<BedDto[]>(`/api/v1/wards/${encodeURIComponent(wardId)}/beds`);
  }

  /** POST /api/v1/wards/{wardId}/beds */
  createBed(wardId: string, body: CreateBedRequest): Observable<BedDto> {
    return this.api.post<BedDto>(`/api/v1/wards/${encodeURIComponent(wardId)}/beds`, body);
  }

  /** GET /api/v1/wards/{wardId}/beds/{id} */
  getBedById(wardId: string, id: string): Observable<BedDto> {
    return this.api.get<BedDto>(`/api/v1/wards/${encodeURIComponent(wardId)}/beds/${encodeURIComponent(id)}`);
  }

  /** PUT /api/v1/wards/{wardId}/beds/{id} - Update a bed (send the rowVersion you read) */
  updateBed(wardId: string, id: string, body: UpdateBedRequest): Observable<BedDto> {
    return this.api.put<BedDto>(`/api/v1/wards/${encodeURIComponent(wardId)}/beds/${encodeURIComponent(id)}`, body);
  }

  /** DELETE /api/v1/wards/{wardId}/beds/{id} - Soft-delete a bed */
  deleteBed(wardId: string, id: string): Observable<void> {
    return this.api.delete<void>(`/api/v1/wards/${encodeURIComponent(wardId)}/beds/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/admissions - List admission records (paged, searchable, sortable) */
  listAdmissions(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; patientId?: string; doctorId?: string; wardId?: string; admittedAtFrom?: string; admittedAtTo?: string; admissionType?: string; status?: string } = {}): Observable<PagedResult<AdmissionDto>> {
    return this.api.get<PagedResult<AdmissionDto>>(`/api/v1/admissions`, query);
  }

  /** POST /api/v1/admissions */
  admitPatient(body: AdmitPatientRequest): Observable<AdmissionDto> {
    return this.api.post<AdmissionDto>(`/api/v1/admissions`, body);
  }

  /** GET /api/v1/admissions/{id} */
  getAdmissionById(id: string): Observable<AdmissionDto> {
    return this.api.get<AdmissionDto>(`/api/v1/admissions/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/admissions/{admissionId}/charges */
  listAdmissionCharges(admissionId: string): Observable<AdmissionChargeDto[]> {
    return this.api.get<AdmissionChargeDto[]>(`/api/v1/admissions/${encodeURIComponent(admissionId)}/charges`);
  }

  /** POST /api/v1/admissions/{admissionId}/charges */
  createAdmissionCharge(admissionId: string, body: CreateAdmissionChargeRequest): Observable<AdmissionChargeDto> {
    return this.api.post<AdmissionChargeDto>(`/api/v1/admissions/${encodeURIComponent(admissionId)}/charges`, body);
  }

  /** GET /api/v1/admissions/{admissionId}/charges/{id} */
  getAdmissionChargeById(admissionId: string, id: string): Observable<AdmissionChargeDto> {
    return this.api.get<AdmissionChargeDto>(`/api/v1/admissions/${encodeURIComponent(admissionId)}/charges/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/admissions/{admissionId}/notes */
  listAdmissionNotes(admissionId: string): Observable<AdmissionNoteDto[]> {
    return this.api.get<AdmissionNoteDto[]>(`/api/v1/admissions/${encodeURIComponent(admissionId)}/notes`);
  }

  /** POST /api/v1/admissions/{admissionId}/notes */
  createAdmissionNote(admissionId: string, body: CreateAdmissionNoteRequest): Observable<AdmissionNoteDto> {
    return this.api.post<AdmissionNoteDto>(`/api/v1/admissions/${encodeURIComponent(admissionId)}/notes`, body);
  }

  /** GET /api/v1/admissions/{admissionId}/notes/{id} */
  getAdmissionNoteById(admissionId: string, id: string): Observable<AdmissionNoteDto> {
    return this.api.get<AdmissionNoteDto>(`/api/v1/admissions/${encodeURIComponent(admissionId)}/notes/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/wards/{wardId}/rooms */
  listRooms(wardId: string): Observable<RoomDto[]> {
    return this.api.get<RoomDto[]>(`/api/v1/wards/${encodeURIComponent(wardId)}/rooms`);
  }

  /** POST /api/v1/wards/{wardId}/rooms */
  createRoom(wardId: string, body: CreateRoomRequest): Observable<RoomDto> {
    return this.api.post<RoomDto>(`/api/v1/wards/${encodeURIComponent(wardId)}/rooms`, body);
  }

  /** GET /api/v1/wards/{wardId}/rooms/{id} */
  getRoomById(wardId: string, id: string): Observable<RoomDto> {
    return this.api.get<RoomDto>(`/api/v1/wards/${encodeURIComponent(wardId)}/rooms/${encodeURIComponent(id)}`);
  }

  /** PUT /api/v1/wards/{wardId}/rooms/{id} - Update a room (send the rowVersion you read) */
  updateRoom(wardId: string, id: string, body: UpdateRoomRequest): Observable<RoomDto> {
    return this.api.put<RoomDto>(`/api/v1/wards/${encodeURIComponent(wardId)}/rooms/${encodeURIComponent(id)}`, body);
  }

  /** DELETE /api/v1/wards/{wardId}/rooms/{id} - Soft-delete a room */
  deleteRoom(wardId: string, id: string): Observable<void> {
    return this.api.delete<void>(`/api/v1/wards/${encodeURIComponent(wardId)}/rooms/${encodeURIComponent(id)}`);
  }

  /** POST /api/v1/admissions/{id}/transfer */
  transferBed(id: string, body: TransferBedRequest): Observable<AdmissionDto> {
    return this.api.post<AdmissionDto>(`/api/v1/admissions/${encodeURIComponent(id)}/transfer`, body);
  }

  /** POST /api/v1/admissions/{id}/initiate-discharge - Step 1 of discharge: posts today's bed charge and asks Billing for the final invoice */
  initiateDischarge(id: string, body: InitiateDischargeRequest): Observable<AdmissionDto> {
    return this.api.post<AdmissionDto>(`/api/v1/admissions/${encodeURIComponent(id)}/initiate-discharge`, body);
  }

  /** POST /api/v1/admissions/{id}/discharge - Step 2 of discharge: needs the final bill settled (or an administrator override); frees the bed */
  dischargePatient(id: string, body: DischargePatientRequest): Observable<AdmissionDto> {
    return this.api.post<AdmissionDto>(`/api/v1/admissions/${encodeURIComponent(id)}/discharge`, body);
  }
}
