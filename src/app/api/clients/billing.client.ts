// Generated from the service's OpenAPI document by tools/generate-api.py. Do not edit by hand.
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClient } from '../api-client';
import { PagedResult } from '../api-types';
import { ApplyDiscountRequest, CancelInvoiceRequest, ChargeDto, CreateChargeRequest, DecideRefundRequest, GenerateInvoiceRequest, InvoiceDetailsDto, InvoiceDto, InvoiceLineDto, PaymentDto, RecordPaymentRequest, RefundDto, RequestRefundRequest } from '../models/billing';

@Injectable({ providedIn: 'root' })
export class BillingClient {
  private readonly api = inject(ApiClient);

  /** POST /api/v1/payments/{id}/refunds */
  requestRefund(id: string, body: RequestRefundRequest): Observable<RefundDto> {
    return this.api.post<RefundDto>(`/api/v1/payments/${encodeURIComponent(id)}/refunds`, body);
  }

  /** POST /api/v1/refunds/{id}/decision - Approve or reject a refund (maker-checker: not by the person who requested it) */
  decideRefund(id: string, body: DecideRefundRequest): Observable<RefundDto> {
    return this.api.post<RefundDto>(`/api/v1/refunds/${encodeURIComponent(id)}/decision`, body);
  }

  /** GET /api/v1/charges - List charge records (paged, searchable, sortable) */
  listCharges(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; patientId?: string; encounterType?: string; encounterId?: string; serviceDateFrom?: string; serviceDateTo?: string; status?: string } = {}): Observable<PagedResult<ChargeDto>> {
    return this.api.get<PagedResult<ChargeDto>>(`/api/v1/charges`, query);
  }

  /** POST /api/v1/charges */
  createCharge(body: CreateChargeRequest): Observable<ChargeDto> {
    return this.api.post<ChargeDto>(`/api/v1/charges`, body);
  }

  /** GET /api/v1/charges/{id} */
  getChargeById(id: string): Observable<ChargeDto> {
    return this.api.get<ChargeDto>(`/api/v1/charges/${encodeURIComponent(id)}`);
  }

  /** DELETE /api/v1/charges/{id} - Soft-delete a charge */
  deleteCharge(id: string): Observable<void> {
    return this.api.delete<void>(`/api/v1/charges/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/invoices - List invoice records (paged, searchable, sortable) */
  listInvoices(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; patientId?: string; invoiceType?: string; encounterId?: string; invoiceDateFrom?: string; invoiceDateTo?: string; status?: string } = {}): Observable<PagedResult<InvoiceDto>> {
    return this.api.get<PagedResult<InvoiceDto>>(`/api/v1/invoices`, query);
  }

  /** GET /api/v1/invoices/{id} */
  getInvoiceById(id: string): Observable<InvoiceDto> {
    return this.api.get<InvoiceDto>(`/api/v1/invoices/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/invoices/{invoiceId}/lines */
  listInvoiceLines(invoiceId: string): Observable<InvoiceLineDto[]> {
    return this.api.get<InvoiceLineDto[]>(`/api/v1/invoices/${encodeURIComponent(invoiceId)}/lines`);
  }

  /** GET /api/v1/invoices/{invoiceId}/lines/{id} */
  getInvoiceLineById(invoiceId: string, id: string): Observable<InvoiceLineDto> {
    return this.api.get<InvoiceLineDto>(`/api/v1/invoices/${encodeURIComponent(invoiceId)}/lines/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/payments - List payment records (paged, searchable, sortable) */
  listPayments(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; invoiceId?: string; patientId?: string; method?: string; paidAtFrom?: string; paidAtTo?: string } = {}): Observable<PagedResult<PaymentDto>> {
    return this.api.get<PagedResult<PaymentDto>>(`/api/v1/payments`, query);
  }

  /** GET /api/v1/payments/{id} */
  getPaymentById(id: string): Observable<PaymentDto> {
    return this.api.get<PaymentDto>(`/api/v1/payments/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/refunds - List refund records (paged, searchable, sortable) */
  listRefunds(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; paymentId?: string; patientId?: string; status?: string } = {}): Observable<PagedResult<RefundDto>> {
    return this.api.get<PagedResult<RefundDto>>(`/api/v1/refunds`, query);
  }

  /** GET /api/v1/refunds/{id} */
  getRefundById(id: string): Observable<RefundDto> {
    return this.api.get<RefundDto>(`/api/v1/refunds/${encodeURIComponent(id)}`);
  }

  /** POST /api/v1/invoices/generate */
  generateInvoice(body: GenerateInvoiceRequest): Observable<InvoiceDto> {
    return this.api.post<InvoiceDto>(`/api/v1/invoices/generate`, body);
  }

  /** GET /api/v1/invoices/{id}/details - Invoice with lines and payments (patients: own invoices only) */
  getInvoiceDetails(id: string): Observable<InvoiceDetailsDto> {
    return this.api.get<InvoiceDetailsDto>(`/api/v1/invoices/${encodeURIComponent(id)}/details`);
  }

  /** POST /api/v1/invoices/{id}/discount */
  applyInvoiceDiscount(id: string, body: ApplyDiscountRequest): Observable<InvoiceDto> {
    return this.api.post<InvoiceDto>(`/api/v1/invoices/${encodeURIComponent(id)}/discount`, body);
  }

  /** POST /api/v1/invoices/{id}/payments - Take a payment; publishes PaymentCompleted (which clears IPD discharge when the balance is zero) */
  recordPayment(id: string, body: RecordPaymentRequest): Observable<PaymentDto> {
    return this.api.post<PaymentDto>(`/api/v1/invoices/${encodeURIComponent(id)}/payments`, body);
  }

  /** POST /api/v1/invoices/{id}/cancel */
  cancelInvoice(id: string, body: CancelInvoiceRequest): Observable<InvoiceDto> {
    return this.api.post<InvoiceDto>(`/api/v1/invoices/${encodeURIComponent(id)}/cancel`, body);
  }
}
