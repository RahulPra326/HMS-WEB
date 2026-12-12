// Generated from the service's OpenAPI document by tools/generate-api.py. Do not edit by hand.
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClient } from '../api-client';
import { PagedResult } from '../api-types';
import { CreateMedicineBatchRequest, CreateMedicineRequest, DispenseDto, DispenseItemDto, DispenseRequest, MedicineBatchDto, MedicineDto, PendingPrescriptionDto, StockAdjustmentRequest, UpdateMedicineRequest } from '../models/pharmacy';

@Injectable({ providedIn: 'root' })
export class PharmacyClient {
  private readonly api = inject(ApiClient);

  /** POST /api/v1/dispenses - Dispense against a prescription, a counter sale or an inpatient issue; batches are picked earliest-expiry first */
  dispenseMedicines(body: DispenseRequest): Observable<DispenseDto> {
    return this.api.post<DispenseDto>(`/api/v1/dispenses`, body);
  }

  /** GET /api/v1/dispenses - List dispense records (paged, searchable, sortable) */
  listDispenses(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; saleType?: string; prescriptionId?: string; patientId?: string; dispensedAtFrom?: string; dispensedAtTo?: string } = {}): Observable<PagedResult<DispenseDto>> {
    return this.api.get<PagedResult<DispenseDto>>(`/api/v1/dispenses`, query);
  }

  /** GET /api/v1/medicines - List medicine records (paged, searchable, sortable) */
  listMedicines(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; form?: string; category?: string; isActive?: boolean } = {}): Observable<PagedResult<MedicineDto>> {
    return this.api.get<PagedResult<MedicineDto>>(`/api/v1/medicines`, query);
  }

  /** POST /api/v1/medicines */
  createMedicine(body: CreateMedicineRequest): Observable<MedicineDto> {
    return this.api.post<MedicineDto>(`/api/v1/medicines`, body);
  }

  /** GET /api/v1/medicines/{id} */
  getMedicineById(id: string): Observable<MedicineDto> {
    return this.api.get<MedicineDto>(`/api/v1/medicines/${encodeURIComponent(id)}`);
  }

  /** PUT /api/v1/medicines/{id} - Update a medicine (send the rowVersion you read) */
  updateMedicine(id: string, body: UpdateMedicineRequest): Observable<MedicineDto> {
    return this.api.put<MedicineDto>(`/api/v1/medicines/${encodeURIComponent(id)}`, body);
  }

  /** DELETE /api/v1/medicines/{id} - Soft-delete a medicine */
  deleteMedicine(id: string): Observable<void> {
    return this.api.delete<void>(`/api/v1/medicines/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/medicines/{medicineId}/batches */
  listMedicineBatches(medicineId: string): Observable<MedicineBatchDto[]> {
    return this.api.get<MedicineBatchDto[]>(`/api/v1/medicines/${encodeURIComponent(medicineId)}/batches`);
  }

  /** POST /api/v1/medicines/{medicineId}/batches */
  createMedicineBatch(medicineId: string, body: CreateMedicineBatchRequest): Observable<MedicineBatchDto> {
    return this.api.post<MedicineBatchDto>(`/api/v1/medicines/${encodeURIComponent(medicineId)}/batches`, body);
  }

  /** GET /api/v1/medicines/{medicineId}/batches/{id} */
  getMedicineBatchById(medicineId: string, id: string): Observable<MedicineBatchDto> {
    return this.api.get<MedicineBatchDto>(`/api/v1/medicines/${encodeURIComponent(medicineId)}/batches/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/dispenses/{id} */
  getDispenseById(id: string): Observable<DispenseDto> {
    return this.api.get<DispenseDto>(`/api/v1/dispenses/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/dispenses/{dispenseId}/items */
  listDispenseItems(dispenseId: string): Observable<DispenseItemDto[]> {
    return this.api.get<DispenseItemDto[]>(`/api/v1/dispenses/${encodeURIComponent(dispenseId)}/items`);
  }

  /** GET /api/v1/dispenses/{dispenseId}/items/{id} */
  getDispenseItemById(dispenseId: string, id: string): Observable<DispenseItemDto> {
    return this.api.get<DispenseItemDto>(`/api/v1/dispenses/${encodeURIComponent(dispenseId)}/items/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/prescriptions - List prescription records (paged, searchable, sortable) */
  listPendingPrescriptions(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; patientId?: string; status?: string } = {}): Observable<PagedResult<PendingPrescriptionDto>> {
    return this.api.get<PagedResult<PendingPrescriptionDto>>(`/api/v1/prescriptions`, query);
  }

  /** GET /api/v1/prescriptions/{id} */
  getPendingPrescriptionById(id: string): Observable<PendingPrescriptionDto> {
    return this.api.get<PendingPrescriptionDto>(`/api/v1/prescriptions/${encodeURIComponent(id)}`);
  }

  /** POST /api/v1/medicines/{id}/stock-adjustments */
  adjustMedicineStock(id: string, body: StockAdjustmentRequest): Observable<MedicineBatchDto> {
    return this.api.post<MedicineBatchDto>(`/api/v1/medicines/${encodeURIComponent(id)}/stock-adjustments`, body);
  }

  /** GET /api/v1/medicines/low-stock */
  getLowStockMedicines(): Observable<MedicineDto[]> {
    return this.api.get<MedicineDto[]>(`/api/v1/medicines/low-stock`);
  }

  /** GET /api/v1/medicines/expiring - Batches with stock that expire within ?withinDays (default 30), including already expired ones */
  getExpiringBatches(query: { withinDays?: number } = {}): Observable<MedicineBatchDto[]> {
    return this.api.get<MedicineBatchDto[]>(`/api/v1/medicines/expiring`, query);
  }
}
