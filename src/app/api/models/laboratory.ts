// Generated from the service's OpenAPI document by tools/generate-api.py. Do not edit by hand.
import { PagedResult } from '../api-types';

export interface CancelLabOrderRequest {
  reason: string;
}

export interface CreateLabOrderRequest {
  patientId: string;
  doctorId: string | null;
  sourceType: string;
  sourceId: string | null;
  priority: string;
  clinicalNotes: string | null;
  testIds: string[];
}

export interface CreateLabTestRequest {
  code: string;
  name: string;
  category: string;
  sampleType: string;
  price: number;
  turnaroundHours: number | null;
  referenceRange: string | null;
  resultUnit: string | null;
  instructions: string | null;
}

export interface LabOrderDto {
  id: string;
  labOrderNumber: string;
  requestId: string | null;
  patientId: string;
  patientName: string;
  patientPhone: string | null;
  patientEmail: string | null;
  doctorId: string | null;
  sourceType: string;
  sourceId: string | null;
  priority: string;
  status: string;
  clinicalNotes: string | null;
  orderedAt: string;
  sampleCollectedAt: string | null;
  completedAt: string | null;
  approvedBy: string | null;
  cancelReason: string | null;
  totalAmount: number;
  testCount: number;
  completedTestCount: number;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface LabOrderItemDto {
  id: string;
  labOrderId: string;
  testId: string;
  testCode: string;
  testName: string;
  sampleType: string;
  price: number;
  status: string;
  resultValue: string | null;
  resultUnit: string | null;
  referenceRange: string | null;
  flag: string | null;
  remarks: string | null;
  resultEnteredAt: string | null;
  resultEnteredBy: string | null;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface LabReportDto {
  order: LabOrderDto;
  results: LabOrderItemDto[];
}

export interface LabTestDto {
  id: string;
  code: string;
  name: string;
  category: string;
  sampleType: string;
  price: number;
  turnaroundHours: number | null;
  referenceRange: string | null;
  resultUnit: string | null;
  instructions: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface RecordResultRequest {
  resultValue: string;
  resultUnit: string | null;
  referenceRange: string | null;
  flag: string;
  remarks: string | null;
}

export interface UpdateLabTestRequest {
  code: string;
  name: string;
  category: string;
  sampleType: string;
  price: number;
  turnaroundHours: number | null;
  referenceRange: string | null;
  resultUnit: string | null;
  instructions: string | null;
  isActive: boolean;
  rowVersion: string;
}
