// Generated from the service's OpenAPI document by tools/generate-api.py. Do not edit by hand.
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClient } from '../api-client';
import { PagedResult } from '../api-types';
import { CancelLabOrderRequest, CreateLabOrderRequest, CreateLabTestRequest, LabOrderDto, LabOrderItemDto, LabReportDto, LabTestDto, RecordResultRequest, UpdateLabTestRequest } from '../models/laboratory';

@Injectable({ providedIn: 'root' })
export class LaboratoryClient {
  private readonly api = inject(ApiClient);

  /** GET /api/v1/lab-tests - List lab test records (paged, searchable, sortable) */
  listLabTests(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; category?: string; isActive?: boolean } = {}): Observable<PagedResult<LabTestDto>> {
    return this.api.get<PagedResult<LabTestDto>>(`/api/v1/lab-tests`, query);
  }

  /** POST /api/v1/lab-tests */
  createLabTest(body: CreateLabTestRequest): Observable<LabTestDto> {
    return this.api.post<LabTestDto>(`/api/v1/lab-tests`, body);
  }

  /** GET /api/v1/lab-tests/{id} */
  getLabTestById(id: string): Observable<LabTestDto> {
    return this.api.get<LabTestDto>(`/api/v1/lab-tests/${encodeURIComponent(id)}`);
  }

  /** PUT /api/v1/lab-tests/{id} - Update a lab test (send the rowVersion you read) */
  updateLabTest(id: string, body: UpdateLabTestRequest): Observable<LabTestDto> {
    return this.api.put<LabTestDto>(`/api/v1/lab-tests/${encodeURIComponent(id)}`, body);
  }

  /** DELETE /api/v1/lab-tests/{id} - Soft-delete a lab test */
  deleteLabTest(id: string): Observable<void> {
    return this.api.delete<void>(`/api/v1/lab-tests/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/lab-orders - List lab order records (paged, searchable, sortable) */
  listLabOrders(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; patientId?: string; doctorId?: string; sourceType?: string; priority?: string; status?: string; orderedAtFrom?: string; orderedAtTo?: string } = {}): Observable<PagedResult<LabOrderDto>> {
    return this.api.get<PagedResult<LabOrderDto>>(`/api/v1/lab-orders`, query);
  }

  /** POST /api/v1/lab-orders */
  createLabOrder(body: CreateLabOrderRequest): Observable<LabOrderDto> {
    return this.api.post<LabOrderDto>(`/api/v1/lab-orders`, body);
  }

  /** GET /api/v1/lab-orders/{id} */
  getLabOrderById(id: string): Observable<LabOrderDto> {
    return this.api.get<LabOrderDto>(`/api/v1/lab-orders/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/lab-orders/{labOrderId}/items */
  listLabOrderItems(labOrderId: string): Observable<LabOrderItemDto[]> {
    return this.api.get<LabOrderItemDto[]>(`/api/v1/lab-orders/${encodeURIComponent(labOrderId)}/items`);
  }

  /** GET /api/v1/lab-orders/{labOrderId}/items/{id} */
  getLabOrderItemById(labOrderId: string, id: string): Observable<LabOrderItemDto> {
    return this.api.get<LabOrderItemDto>(`/api/v1/lab-orders/${encodeURIComponent(labOrderId)}/items/${encodeURIComponent(id)}`);
  }

  /** POST /api/v1/lab-orders/{id}/collect-sample */
  collectSample(id: string): Observable<LabOrderDto> {
    return this.api.post<LabOrderDto>(`/api/v1/lab-orders/${encodeURIComponent(id)}/collect-sample`, {});
  }

  /** PUT /api/v1/lab-orders/{id}/items/{itemId}/result */
  recordLabResult(id: string, itemId: string, body: RecordResultRequest): Observable<LabOrderItemDto> {
    return this.api.put<LabOrderItemDto>(`/api/v1/lab-orders/${encodeURIComponent(id)}/items/${encodeURIComponent(itemId)}/result`, body);
  }

  /** POST /api/v1/lab-orders/{id}/complete - Approve the report once every result is in; publishes LabReportCompleted */
  approveLabReport(id: string): Observable<LabOrderDto> {
    return this.api.post<LabOrderDto>(`/api/v1/lab-orders/${encodeURIComponent(id)}/complete`, {});
  }

  /** POST /api/v1/lab-orders/{id}/cancel */
  cancelLabOrder(id: string, body: CancelLabOrderRequest): Observable<LabOrderDto> {
    return this.api.post<LabOrderDto>(`/api/v1/lab-orders/${encodeURIComponent(id)}/cancel`, body);
  }

  /** GET /api/v1/lab-orders/{id}/report - The order with all results (patients: own completed reports only) */
  getLabReport(id: string): Observable<LabReportDto> {
    return this.api.get<LabReportDto>(`/api/v1/lab-orders/${encodeURIComponent(id)}/report`);
  }
}
