// Generated from the service's OpenAPI document by tools/generate-api.py. Do not edit by hand.
import { PagedResult } from '../api-types';

export interface ApplyDiscountRequest {
  amount: number;
  reason: string;
  rowVersion: string;
}

export interface CancelInvoiceRequest {
  reason: string;
}

export interface ChargeDto {
  id: string;
  patientId: string;
  encounterType: string;
  encounterId: string | null;
  sourceType: string;
  sourceKey: string | null;
  description: string;
  quantity: number;
  unitPrice: number;
  taxPercent: number;
  serviceDate: string;
  status: string;
  invoiceId: string | null;
  amount: number;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface CreateChargeRequest {
  patientId: string;
  encounterType: string;
  encounterId: string | null;
  sourceType: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxPercent: number;
  serviceDate: string;
}

export interface DecideRefundRequest {
  approve: boolean;
  note: string | null;
}

export interface GenerateInvoiceRequest {
  patientId: string;
  invoiceType: string;
  encounterId: string | null;
  chargeIds: string[] | null;
  dueDate: string | null;
  notes: string | null;
}

export interface InvoiceDetailsDto {
  invoice: InvoiceDto;
  lines: InvoiceLineDto[];
  payments: PaymentDto[];
}

export interface InvoiceDto {
  id: string;
  invoiceNumber: string;
  patientId: string;
  patientName: string;
  invoiceType: string;
  encounterId: string | null;
  invoiceDate: string;
  dueDate: string | null;
  subTotal: number;
  taxAmount: number;
  discountAmount: number;
  discountReason: string | null;
  totalAmount: number;
  paidAmount: number;
  refundedAmount: number;
  status: string;
  notes: string | null;
  cancelReason: string | null;
  balanceDue: number;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface InvoiceLineDto {
  id: string;
  invoiceId: string;
  chargeId: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxPercent: number;
  taxAmount: number;
  amount: number;
  serviceDate: string;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface PaymentDto {
  id: string;
  receiptNumber: string;
  invoiceId: string;
  patientId: string;
  amount: number;
  method: string;
  reference: string | null;
  paidAt: string;
  refundedAmount: number;
  invoiceNumber: string;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface RecordPaymentRequest {
  amount: number;
  method: string;
  reference: string | null;
}

export interface RefundDto {
  id: string;
  refundNumber: string;
  paymentId: string;
  invoiceId: string;
  patientId: string;
  amount: number;
  reason: string;
  status: string;
  decidedBy: string | null;
  decidedAt: string | null;
  decisionNote: string | null;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface RequestRefundRequest {
  amount: number;
  reason: string;
}
