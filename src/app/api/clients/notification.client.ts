// Generated from the service's OpenAPI document by tools/generate-api.py. Do not edit by hand.
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClient } from '../api-client';
import { PagedResult } from '../api-types';
import { CreateNotificationTemplateRequest, InboxItemDto, NotificationDto, NotificationTemplateDto, SendNotificationRequest, UpdateNotificationTemplateRequest } from '../models/notification';

@Injectable({ providedIn: 'root' })
export class NotificationClient {
  private readonly api = inject(ApiClient);

  /** GET /api/v1/notification-templates - List template records (paged, searchable, sortable) */
  listNotificationTemplates(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; channel?: string; isActive?: boolean } = {}): Observable<PagedResult<NotificationTemplateDto>> {
    return this.api.get<PagedResult<NotificationTemplateDto>>(`/api/v1/notification-templates`, query);
  }

  /** POST /api/v1/notification-templates */
  createNotificationTemplate(body: CreateNotificationTemplateRequest): Observable<NotificationTemplateDto> {
    return this.api.post<NotificationTemplateDto>(`/api/v1/notification-templates`, body);
  }

  /** GET /api/v1/notification-templates/{id} */
  getNotificationTemplateById(id: string): Observable<NotificationTemplateDto> {
    return this.api.get<NotificationTemplateDto>(`/api/v1/notification-templates/${encodeURIComponent(id)}`);
  }

  /** PUT /api/v1/notification-templates/{id} - Update a template (send the rowVersion you read) */
  updateNotificationTemplate(id: string, body: UpdateNotificationTemplateRequest): Observable<NotificationTemplateDto> {
    return this.api.put<NotificationTemplateDto>(`/api/v1/notification-templates/${encodeURIComponent(id)}`, body);
  }

  /** DELETE /api/v1/notification-templates/{id} - Soft-delete a template */
  deleteNotificationTemplate(id: string): Observable<void> {
    return this.api.delete<void>(`/api/v1/notification-templates/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/notifications - List notification records (paged, searchable, sortable) */
  listNotifications(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; templateCode?: string; channel?: string; userId?: string; patientId?: string; status?: string; eventType?: string } = {}): Observable<PagedResult<NotificationDto>> {
    return this.api.get<PagedResult<NotificationDto>>(`/api/v1/notifications`, query);
  }

  /** GET /api/v1/notifications/{id} */
  getNotificationById(id: string): Observable<NotificationDto> {
    return this.api.get<NotificationDto>(`/api/v1/notifications/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/notifications/me - In-app notifications for the signed-in user, newest first */
  getMyNotifications(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; unreadOnly?: boolean } = {}): Observable<PagedResult<InboxItemDto>> {
    return this.api.get<PagedResult<InboxItemDto>>(`/api/v1/notifications/me`, query);
  }

  /** POST /api/v1/notifications/{id}/read - Mark one of your own in-app notifications as read */
  markNotificationRead(id: string): Observable<void> {
    return this.api.post<void>(`/api/v1/notifications/${encodeURIComponent(id)}/read`, {});
  }

  /** POST /api/v1/notifications/send - Queue an email, SMS or in-app message from a template or free text */
  sendNotification(body: SendNotificationRequest): Observable<NotificationDto> {
    return this.api.post<NotificationDto>(`/api/v1/notifications/send`, body);
  }
}
