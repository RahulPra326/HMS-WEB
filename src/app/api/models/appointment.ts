// Generated from the service's OpenAPI document by tools/generate-api.py. Do not edit by hand.
import { PagedResult } from '../api-types';

export interface AppointmentDto {
  id: string;
  appointmentNumber: string;
  patientId: string;
  patientName: string;
  patientPhone: string | null;
  patientEmail: string | null;
  doctorId: string;
  doctorName: string;
  departmentId: string | null;
  departmentName: string | null;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  visitType: string;
  status: string;
  source: string;
  reason: string | null;
  consultationFee: number;
  tokenNumber: number;
  roomNumber: string | null;
  checkedInAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  reminderSentAt: string | null;
  rescheduleCount: number;
  slotStart: string;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface AvailableSlotDto {
  startTime: string;
  endTime: string;
  isAvailable: boolean;
  roomNumber: string | null;
}

export interface BookAppointmentRequest {
  patientId: string | null;
  doctorId: string;
  appointmentDate: string;
  startTime: string;
  visitType: string;
  reason: string | null;
}

export interface CancelAppointmentRequest {
  reason: string;
}

export interface DoctorDayAvailabilityDto {
  doctorId: string;
  doctorName: string;
  departmentName: string;
  date: string;
  consultationFee: number;
  onLeave: boolean;
  slots: AvailableSlotDto[];
}

export interface RescheduleAppointmentRequest {
  appointmentDate: string;
  startTime: string;
  rowVersion: string;
}
