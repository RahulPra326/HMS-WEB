// Generated from the service's OpenAPI document by tools/generate-api.py. Do not edit by hand.
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClient } from '../api-client';
import { PagedResult } from '../api-types';
import { AdjustStockRequest, CreateEquipmentMaintenanceRequest, CreateEquipmentRequest, CreateItemRequest, CreatePurchaseOrderLineRequest, CreatePurchaseOrderRequest, CreateVendorRequest, EquipmentDto, EquipmentMaintenanceDto, GoodsReceiptDto, IssueStockRequest, ItemDto, PurchaseOrderDto, PurchaseOrderLineDto, ReceiveGoodsRequest, StockMovementDto, UpdateEquipmentMaintenanceRequest, UpdateEquipmentRequest, UpdateItemRequest, UpdatePurchaseOrderLineRequest, UpdatePurchaseOrderRequest, UpdateVendorRequest, VendorDto } from '../models/inventory';

@Injectable({ providedIn: 'root' })
export class InventoryClient {
  private readonly api = inject(ApiClient);

  /** GET /api/v1/vendors - List vendor records (paged, searchable, sortable) */
  listVendors(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; isActive?: boolean } = {}): Observable<PagedResult<VendorDto>> {
    return this.api.get<PagedResult<VendorDto>>(`/api/v1/vendors`, query);
  }

  /** POST /api/v1/vendors */
  createVendor(body: CreateVendorRequest): Observable<VendorDto> {
    return this.api.post<VendorDto>(`/api/v1/vendors`, body);
  }

  /** GET /api/v1/vendors/{id} */
  getVendorById(id: string): Observable<VendorDto> {
    return this.api.get<VendorDto>(`/api/v1/vendors/${encodeURIComponent(id)}`);
  }

  /** PUT /api/v1/vendors/{id} - Update a vendor (send the rowVersion you read) */
  updateVendor(id: string, body: UpdateVendorRequest): Observable<VendorDto> {
    return this.api.put<VendorDto>(`/api/v1/vendors/${encodeURIComponent(id)}`, body);
  }

  /** DELETE /api/v1/vendors/{id} - Soft-delete a vendor */
  deleteVendor(id: string): Observable<void> {
    return this.api.delete<void>(`/api/v1/vendors/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/items - List item records (paged, searchable, sortable) */
  listItems(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; category?: string; isMedicine?: boolean; isActive?: boolean } = {}): Observable<PagedResult<ItemDto>> {
    return this.api.get<PagedResult<ItemDto>>(`/api/v1/items`, query);
  }

  /** POST /api/v1/items */
  createItem(body: CreateItemRequest): Observable<ItemDto> {
    return this.api.post<ItemDto>(`/api/v1/items`, body);
  }

  /** GET /api/v1/items/{id} */
  getItemById(id: string): Observable<ItemDto> {
    return this.api.get<ItemDto>(`/api/v1/items/${encodeURIComponent(id)}`);
  }

  /** PUT /api/v1/items/{id} - Update an item (send the rowVersion you read) */
  updateItem(id: string, body: UpdateItemRequest): Observable<ItemDto> {
    return this.api.put<ItemDto>(`/api/v1/items/${encodeURIComponent(id)}`, body);
  }

  /** DELETE /api/v1/items/{id} - Soft-delete an item */
  deleteItem(id: string): Observable<void> {
    return this.api.delete<void>(`/api/v1/items/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/purchase-orders - List purchase order records (paged, searchable, sortable) */
  listPurchaseOrders(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; vendorId?: string; orderDateFrom?: string; orderDateTo?: string; status?: string } = {}): Observable<PagedResult<PurchaseOrderDto>> {
    return this.api.get<PagedResult<PurchaseOrderDto>>(`/api/v1/purchase-orders`, query);
  }

  /** POST /api/v1/purchase-orders */
  createPurchaseOrder(body: CreatePurchaseOrderRequest): Observable<PurchaseOrderDto> {
    return this.api.post<PurchaseOrderDto>(`/api/v1/purchase-orders`, body);
  }

  /** GET /api/v1/purchase-orders/{id} */
  getPurchaseOrderById(id: string): Observable<PurchaseOrderDto> {
    return this.api.get<PurchaseOrderDto>(`/api/v1/purchase-orders/${encodeURIComponent(id)}`);
  }

  /** PUT /api/v1/purchase-orders/{id} - Update a purchase order (send the rowVersion you read) */
  updatePurchaseOrder(id: string, body: UpdatePurchaseOrderRequest): Observable<PurchaseOrderDto> {
    return this.api.put<PurchaseOrderDto>(`/api/v1/purchase-orders/${encodeURIComponent(id)}`, body);
  }

  /** DELETE /api/v1/purchase-orders/{id} - Soft-delete a purchase order */
  deletePurchaseOrder(id: string): Observable<void> {
    return this.api.delete<void>(`/api/v1/purchase-orders/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/purchase-orders/{purchaseOrderId}/lines */
  listPurchaseOrderLines(purchaseOrderId: string): Observable<PurchaseOrderLineDto[]> {
    return this.api.get<PurchaseOrderLineDto[]>(`/api/v1/purchase-orders/${encodeURIComponent(purchaseOrderId)}/lines`);
  }

  /** POST /api/v1/purchase-orders/{purchaseOrderId}/lines */
  createPurchaseOrderLine(purchaseOrderId: string, body: CreatePurchaseOrderLineRequest): Observable<PurchaseOrderLineDto> {
    return this.api.post<PurchaseOrderLineDto>(`/api/v1/purchase-orders/${encodeURIComponent(purchaseOrderId)}/lines`, body);
  }

  /** GET /api/v1/purchase-orders/{purchaseOrderId}/lines/{id} */
  getPurchaseOrderLineById(purchaseOrderId: string, id: string): Observable<PurchaseOrderLineDto> {
    return this.api.get<PurchaseOrderLineDto>(`/api/v1/purchase-orders/${encodeURIComponent(purchaseOrderId)}/lines/${encodeURIComponent(id)}`);
  }

  /** PUT /api/v1/purchase-orders/{purchaseOrderId}/lines/{id} - Update an order line (send the rowVersion you read) */
  updatePurchaseOrderLine(purchaseOrderId: string, id: string, body: UpdatePurchaseOrderLineRequest): Observable<PurchaseOrderLineDto> {
    return this.api.put<PurchaseOrderLineDto>(`/api/v1/purchase-orders/${encodeURIComponent(purchaseOrderId)}/lines/${encodeURIComponent(id)}`, body);
  }

  /** DELETE /api/v1/purchase-orders/{purchaseOrderId}/lines/{id} - Soft-delete an order line */
  deletePurchaseOrderLine(purchaseOrderId: string, id: string): Observable<void> {
    return this.api.delete<void>(`/api/v1/purchase-orders/${encodeURIComponent(purchaseOrderId)}/lines/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/goods-receipts - List goods receipt records (paged, searchable, sortable) */
  listGoodsReceipts(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; purchaseOrderId?: string; vendorId?: string; receivedAtFrom?: string; receivedAtTo?: string } = {}): Observable<PagedResult<GoodsReceiptDto>> {
    return this.api.get<PagedResult<GoodsReceiptDto>>(`/api/v1/goods-receipts`, query);
  }

  /** GET /api/v1/goods-receipts/{id} */
  getGoodsReceiptById(id: string): Observable<GoodsReceiptDto> {
    return this.api.get<GoodsReceiptDto>(`/api/v1/goods-receipts/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/items/{itemId}/movements */
  listStockMovements(itemId: string): Observable<StockMovementDto[]> {
    return this.api.get<StockMovementDto[]>(`/api/v1/items/${encodeURIComponent(itemId)}/movements`);
  }

  /** GET /api/v1/items/{itemId}/movements/{id} */
  getStockMovementById(itemId: string, id: string): Observable<StockMovementDto> {
    return this.api.get<StockMovementDto>(`/api/v1/items/${encodeURIComponent(itemId)}/movements/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/equipment - List equipment records (paged, searchable, sortable) */
  listEquipmentAssets(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; status?: string; category?: string } = {}): Observable<PagedResult<EquipmentDto>> {
    return this.api.get<PagedResult<EquipmentDto>>(`/api/v1/equipment`, query);
  }

  /** POST /api/v1/equipment */
  createEquipment(body: CreateEquipmentRequest): Observable<EquipmentDto> {
    return this.api.post<EquipmentDto>(`/api/v1/equipment`, body);
  }

  /** GET /api/v1/equipment/{id} */
  getEquipmentById(id: string): Observable<EquipmentDto> {
    return this.api.get<EquipmentDto>(`/api/v1/equipment/${encodeURIComponent(id)}`);
  }

  /** PUT /api/v1/equipment/{id} - Update an equipment (send the rowVersion you read) */
  updateEquipment(id: string, body: UpdateEquipmentRequest): Observable<EquipmentDto> {
    return this.api.put<EquipmentDto>(`/api/v1/equipment/${encodeURIComponent(id)}`, body);
  }

  /** DELETE /api/v1/equipment/{id} - Soft-delete an equipment */
  deleteEquipment(id: string): Observable<void> {
    return this.api.delete<void>(`/api/v1/equipment/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/equipment/{equipmentId}/maintenance */
  listEquipmentMaintenances(equipmentId: string): Observable<EquipmentMaintenanceDto[]> {
    return this.api.get<EquipmentMaintenanceDto[]>(`/api/v1/equipment/${encodeURIComponent(equipmentId)}/maintenance`);
  }

  /** POST /api/v1/equipment/{equipmentId}/maintenance */
  createEquipmentMaintenance(equipmentId: string, body: CreateEquipmentMaintenanceRequest): Observable<EquipmentMaintenanceDto> {
    return this.api.post<EquipmentMaintenanceDto>(`/api/v1/equipment/${encodeURIComponent(equipmentId)}/maintenance`, body);
  }

  /** GET /api/v1/equipment/{equipmentId}/maintenance/{id} */
  getEquipmentMaintenanceById(equipmentId: string, id: string): Observable<EquipmentMaintenanceDto> {
    return this.api.get<EquipmentMaintenanceDto>(`/api/v1/equipment/${encodeURIComponent(equipmentId)}/maintenance/${encodeURIComponent(id)}`);
  }

  /** PUT /api/v1/equipment/{equipmentId}/maintenance/{id} - Update a maintenance record (send the rowVersion you read) */
  updateEquipmentMaintenance(equipmentId: string, id: string, body: UpdateEquipmentMaintenanceRequest): Observable<EquipmentMaintenanceDto> {
    return this.api.put<EquipmentMaintenanceDto>(`/api/v1/equipment/${encodeURIComponent(equipmentId)}/maintenance/${encodeURIComponent(id)}`, body);
  }

  /** DELETE /api/v1/equipment/{equipmentId}/maintenance/{id} - Soft-delete a maintenance record */
  deleteEquipmentMaintenance(equipmentId: string, id: string): Observable<void> {
    return this.api.delete<void>(`/api/v1/equipment/${encodeURIComponent(equipmentId)}/maintenance/${encodeURIComponent(id)}`);
  }

  /** POST /api/v1/purchase-orders/{id}/submit */
  submitPurchaseOrder(id: string): Observable<PurchaseOrderDto> {
    return this.api.post<PurchaseOrderDto>(`/api/v1/purchase-orders/${encodeURIComponent(id)}/submit`, {});
  }

  /** POST /api/v1/purchase-orders/{id}/approve */
  approvePurchaseOrder(id: string): Observable<PurchaseOrderDto> {
    return this.api.post<PurchaseOrderDto>(`/api/v1/purchase-orders/${encodeURIComponent(id)}/approve`, {});
  }

  /** POST /api/v1/purchase-orders/{id}/cancel */
  cancelPurchaseOrder(id: string): Observable<PurchaseOrderDto> {
    return this.api.post<PurchaseOrderDto>(`/api/v1/purchase-orders/${encodeURIComponent(id)}/cancel`, {});
  }

  /** POST /api/v1/purchase-orders/{id}/receive - Record a delivery against an approved purchase order (partial deliveries allowed) */
  receiveGoods(id: string, body: ReceiveGoodsRequest): Observable<GoodsReceiptDto> {
    return this.api.post<GoodsReceiptDto>(`/api/v1/purchase-orders/${encodeURIComponent(id)}/receive`, body);
  }

  /** POST /api/v1/items/{id}/issue - Issue stock to a department (wards, OT, lab) */
  issueStock(id: string, body: IssueStockRequest): Observable<ItemDto> {
    return this.api.post<ItemDto>(`/api/v1/items/${encodeURIComponent(id)}/issue`, body);
  }

  /** POST /api/v1/items/{id}/adjust */
  adjustStock(id: string, body: AdjustStockRequest): Observable<ItemDto> {
    return this.api.post<ItemDto>(`/api/v1/items/${encodeURIComponent(id)}/adjust`, body);
  }

  /** GET /api/v1/items/low-stock */
  getLowStockItems(): Observable<ItemDto[]> {
    return this.api.get<ItemDto[]>(`/api/v1/items/low-stock`);
  }
}
