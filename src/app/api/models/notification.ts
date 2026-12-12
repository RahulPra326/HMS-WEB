// Generated from the service's OpenAPI document by tools/generate-api.py. Do not edit by hand.
import { PagedResult } from '../api-types';

export interface CreateNotificationTemplateRequest {
  code: string;
  channel: string;
  subject: string | null;
  body: string;
  redactAfterSend: boolean;
}

export interface InboxItemDto {
  id: string;
  subject: string | null;
  body: string;
  eventType: string | null;
  createdAt: string;
  readAt: string | null;
}

export interface NotificationDto {
  id: string;
  templateCode: string | null;
  channel: string;
  recipient: string | null;
  userId: string | null;
  patientId: string | null;
  subject: string | null;
  body: string;
  status: string;
  attempts: number;
  nextAttemptAt: string;
  lockedUntil: string | null;
  lastError: string | null;
  sentAt: string | null;
  readAt: string | null;
  eventType: string | null;
  redactAfterSend: boolean;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface NotificationTemplateDto {
  id: string;
  code: string;
  channel: string;
  subject: string | null;
  body: string;
  redactAfterSend: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface SendNotificationRequest {
  templateCode: string | null;
  channel: string;
  recipient: string | null;
  userId: string | null;
  patientId: string | null;
  subject: string | null;
  body: string | null;
  values: Record<string, string> | null;
}

export interface UpdateNotificationTemplateRequest {
  code: string;
  channel: string;
  subject: string | null;
  body: string;
  redactAfterSend: boolean;
  isActive: boolean;
  rowVersion: string;
}
