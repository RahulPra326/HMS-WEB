// Generated from the service's OpenAPI document by tools/generate-api.py. Do not edit by hand.
import { PagedResult } from '../api-types';

export interface CreateMedicineBatchRequest {
  batchNumber: string;
  expiryDate: string;
  quantityReceived: number;
  unitCost: number | null;
}

export interface CreateMedicineRequest {
  code: string;
  name: string;
  genericName: string | null;
  manufacturer: string | null;
  form: string;
  strength: string | null;
  unit: string;
  category: string | null;
  unitPrice: number;
  taxPercent: number;
  reorderLevel: number;
  requiresPrescription: boolean;
  inventoryItemId: string | null;
}

export interface DispenseDto {
  id: string;
  dispenseNumber: string;
  saleType: string;
  prescriptionId: string | null;
  admissionId: string | null;
  patientId: string | null;
  patientName: string | null;
  subTotal: number;
  taxAmount: number;
  totalAmount: number;
  dispensedAt: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface DispenseItemDto {
  id: string;
  dispenseId: string;
  medicineId: string;
  medicineName: string;
  batchId: string;
  batchNumber: string;
  quantity: number;
  unitPrice: number;
  taxPercent: number;
  lineTotal: number;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface DispenseLineRequest {
  medicineId: string;
  quantity: number;
}

export interface DispenseRequest {
  saleType: string;
  prescriptionId: string | null;
  admissionId: string | null;
  patientId: string | null;
  patientName: string | null;
  notes: string | null;
  items: DispenseLineRequest[];
}

export interface MedicineBatchDto {
  id: string;
  medicineId: string;
  batchNumber: string;
  expiryDate: string;
  quantityReceived: number;
  quantityAvailable: number;
  unitCost: number | null;
  receivedDate: string;
  source: string;
  goodsReceiptId: string | null;
  isExpired: boolean;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface MedicineDto {
  id: string;
  code: string;
  name: string;
  genericName: string | null;
  manufacturer: string | null;
  form: string;
  strength: string | null;
  unit: string;
  category: string | null;
  unitPrice: number;
  taxPercent: number;
  reorderLevel: number;
  requiresPrescription: boolean;
  inventoryItemId: string | null;
  isActive: boolean;
  quantityOnHand: number;
  nearestExpiry: string | null;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface PendingPrescriptionDto {
  id: string;
  prescriptionId: string;
  visitId: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  itemsJson: string;
  itemCount: number;
  status: string;
  dispenseId: string | null;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface StockAdjustmentRequest {
  batchId: string;
  quantityChange: number;
  reason: string;
  notes: string | null;
}

export interface UpdateMedicineRequest {
  code: string;
  name: string;
  genericName: string | null;
  manufacturer: string | null;
  form: string;
  strength: string | null;
  unit: string;
  category: string | null;
  unitPrice: number;
  taxPercent: number;
  reorderLevel: number;
  requiresPrescription: boolean;
  inventoryItemId: string | null;
  isActive: boolean;
  rowVersion: string;
}
