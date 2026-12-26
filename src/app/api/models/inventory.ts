// Generated from the service's OpenAPI document by tools/generate-api.py. Do not edit by hand.
import { PagedResult } from '../api-types';

export interface AdjustStockRequest {
  quantityChange: number;
  reason: string;
  notes: string | null;
}

export interface CreateEquipmentMaintenanceRequest {
  maintenanceType: string;
  performedOn: string;
  performedBy: string;
  cost: number | null;
  nextDueOn: string | null;
  outcome: string;
  description: string | null;
}

export interface CreateEquipmentRequest {
  assetTag: string;
  name: string;
  category: string | null;
  manufacturer: string | null;
  model: string | null;
  serialNumber: string | null;
  departmentName: string | null;
  location: string | null;
  vendorId: string | null;
  purchaseDate: string | null;
  purchaseCost: number | null;
  warrantyUntil: string | null;
  maintenanceIntervalDays: number | null;
  status: string;
  notes: string | null;
}

export interface CreateItemRequest {
  code: string;
  name: string;
  category: string;
  unit: string;
  isMedicine: boolean;
  reorderLevel: number;
  unitCost: number | null;
  location: string | null;
}

export interface CreatePurchaseOrderLineRequest {
  itemId: string;
  quantity: number;
  unitCost: number;
  taxPercent: number;
}

export interface CreatePurchaseOrderRequest {
  vendorId: string;
  orderDate: string;
  expectedDate: string | null;
  notes: string | null;
}

export interface CreateVendorRequest {
  code: string;
  name: string;
  contactPerson: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  taxNumber: string | null;
  paymentTermsDays: number | null;
}

export interface EquipmentDto {
  id: string;
  assetTag: string;
  name: string;
  category: string | null;
  manufacturer: string | null;
  model: string | null;
  serialNumber: string | null;
  departmentName: string | null;
  location: string | null;
  vendorId: string | null;
  purchaseDate: string | null;
  purchaseCost: number | null;
  warrantyUntil: string | null;
  maintenanceIntervalDays: number | null;
  status: string;
  notes: string | null;
  vendorName: string | null;
  lastServicedOn: string | null;
  nextServiceDue: string | null;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface EquipmentMaintenanceDto {
  id: string;
  equipmentId: string;
  maintenanceType: string;
  performedOn: string;
  performedBy: string;
  cost: number | null;
  nextDueOn: string | null;
  outcome: string;
  description: string | null;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface GoodsReceiptDto {
  id: string;
  receiptNumber: string;
  purchaseOrderId: string;
  vendorId: string;
  vendorInvoiceNumber: string | null;
  receivedAt: string;
  totalValue: number;
  notes: string | null;
  orderNumber: string;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface IssueStockRequest {
  quantity: number;
  department: string;
  reference: string | null;
  notes: string | null;
}

export interface ItemDto {
  id: string;
  code: string;
  name: string;
  category: string;
  unit: string;
  isMedicine: boolean;
  reorderLevel: number;
  unitCost: number | null;
  location: string | null;
  quantityOnHand: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface PurchaseOrderDto {
  id: string;
  orderNumber: string;
  vendorId: string;
  orderDate: string;
  expectedDate: string | null;
  status: string;
  notes: string | null;
  approvedBy: string | null;
  approvedAt: string | null;
  vendorName: string;
  totalAmount: number;
  lineCount: number;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface PurchaseOrderLineDto {
  id: string;
  purchaseOrderId: string;
  itemId: string;
  quantity: number;
  unitCost: number;
  taxPercent: number;
  quantityReceived: number;
  itemCode: string;
  itemName: string;
  lineTotal: number;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface ReceiveGoodsRequest {
  vendorInvoiceNumber: string | null;
  notes: string | null;
  lines: ReceiveLineRequest[];
}

export interface ReceiveLineRequest {
  lineId: string;
  quantity: number;
  batchNumber: string | null;
  expiryDate: string | null;
}

export interface StockMovementDto {
  id: string;
  itemId: string;
  movementType: string;
  quantity: number;
  balanceAfter: number;
  reference: string | null;
  department: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface UpdateEquipmentMaintenanceRequest {
  maintenanceType: string;
  performedOn: string;
  performedBy: string;
  cost: number | null;
  nextDueOn: string | null;
  outcome: string;
  description: string | null;
  rowVersion: string;
}

export interface UpdateEquipmentRequest {
  assetTag: string;
  name: string;
  category: string | null;
  manufacturer: string | null;
  model: string | null;
  serialNumber: string | null;
  departmentName: string | null;
  location: string | null;
  vendorId: string | null;
  purchaseDate: string | null;
  purchaseCost: number | null;
  warrantyUntil: string | null;
  maintenanceIntervalDays: number | null;
  status: string;
  notes: string | null;
  rowVersion: string;
}

export interface UpdateItemRequest {
  code: string;
  name: string;
  category: string;
  unit: string;
  isMedicine: boolean;
  reorderLevel: number;
  unitCost: number | null;
  location: string | null;
  isActive: boolean;
  rowVersion: string;
}

export interface UpdatePurchaseOrderLineRequest {
  itemId: string;
  quantity: number;
  unitCost: number;
  taxPercent: number;
  rowVersion: string;
}

export interface UpdatePurchaseOrderRequest {
  vendorId: string;
  orderDate: string;
  expectedDate: string | null;
  notes: string | null;
  rowVersion: string;
}

export interface UpdateVendorRequest {
  code: string;
  name: string;
  contactPerson: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  taxNumber: string | null;
  paymentTermsDays: number | null;
  isActive: boolean;
  rowVersion: string;
}

export interface VendorDto {
  id: string;
  code: string;
  name: string;
  contactPerson: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  taxNumber: string | null;
  paymentTermsDays: number | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}
