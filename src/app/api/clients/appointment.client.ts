// Generated from the service's OpenAPI document by tools/generate-api.py. Do not edit by hand.
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClient } from '../api-client';
import { PagedResult } from '../api-types';
import { AppointmentDto, BookAppointmentRequest, CancelAppointmentRequest, DoctorDayAvailabilityDto, RescheduleAppointmentRequest } from '../models/appointment';

@Injectable({ providedIn: 'root' })
export class AppointmentClient {
  private readonly api = inject(ApiClient);

  /** GET /api/v1/appointments - List appointment records (paged, searchable, sortable) */
  listAppointments(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; patientId?: string; doctorId?: string; departmentId?: string; appointmentDateFrom?: string; appointmentDateTo?: string; visitType?: string; status?: string } = {}): Observable<PagedResult<AppointmentDto>> {
    return this.api.get<PagedResult<AppointmentDto>>(`/api/v1/appointments`, query);
  }

  /** POST /api/v1/appointments - Book a slot (reception for any patient; patient portal for the signed-in patient) */
  bookAppointment(body: BookAppointmentRequest): Observable<AppointmentDto> {
    return this.api.post<AppointmentDto>(`/api/v1/appointments`, body);
  }

  /** GET /api/v1/appointments/{id} */
  getAppointmentById(id: string): Observable<AppointmentDto> {
    return this.api.get<AppointmentDto>(`/api/v1/appointments/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/appointments/availability - Slots of a doctor on a date with booked ones marked (?doctorId=...&date=2026-12-10) */
  getAvailability(query: { doctorId?: string; date?: string } = {}): Observable<DoctorDayAvailabilityDto> {
    return this.api.get<DoctorDayAvailabilityDto>(`/api/v1/appointments/availability`, query);
  }

  /** GET /api/v1/appointments/my - The signed-in patient's appointments */
  getMyAppointments(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string } = {}): Observable<PagedResult<AppointmentDto>> {
    return this.api.get<PagedResult<AppointmentDto>>(`/api/v1/appointments/my`, query);
  }

  /** POST /api/v1/appointments/{id}/reschedule */
  rescheduleAppointment(id: string, body: RescheduleAppointmentRequest): Observable<AppointmentDto> {
    return this.api.post<AppointmentDto>(`/api/v1/appointments/${encodeURIComponent(id)}/reschedule`, body);
  }

  /** POST /api/v1/appointments/{id}/cancel - Cancel (staff with appointments.cancel, or the patient for their own appointment) */
  cancelAppointment(id: string, body: CancelAppointmentRequest): Observable<AppointmentDto> {
    return this.api.post<AppointmentDto>(`/api/v1/appointments/${encodeURIComponent(id)}/cancel`, body);
  }

  /** POST /api/v1/appointments/{id}/check-in */
  checkInAppointment(id: string): Observable<AppointmentDto> {
    return this.api.post<AppointmentDto>(`/api/v1/appointments/${encodeURIComponent(id)}/check-in`, {});
  }

  /** POST /api/v1/appointments/{id}/no-show */
  markNoShow(id: string): Observable<AppointmentDto> {
    return this.api.post<AppointmentDto>(`/api/v1/appointments/${encodeURIComponent(id)}/no-show`, {});
  }

  /** GET /api/v1/appointments/queue - A doctor's appointments for a day in token order (?doctorId=...&date=...) */
  getDoctorQueue(query: { doctorId?: string; date?: string } = {}): Observable<AppointmentDto[]> {
    return this.api.get<AppointmentDto[]>(`/api/v1/appointments/queue`, query);
  }
}
