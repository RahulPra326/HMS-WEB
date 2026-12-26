// Generated from the service's OpenAPI document by tools/generate-api.py. Do not edit by hand.
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClient } from '../api-client';
import { PagedResult } from '../api-types';
import { CreateDepartmentRequest, CreateDoctorLeaveRequest, CreateDoctorRequest, CreateDoctorScheduleRequest, CreateSpecializationRequest, DepartmentDto, DoctorAvailabilityDto, DoctorDto, DoctorLeaveDto, DoctorScheduleDto, SpecializationDto, UpdateDepartmentRequest, UpdateDoctorLeaveRequest, UpdateDoctorRequest, UpdateDoctorScheduleRequest, UpdateSpecializationRequest } from '../models/doctor';

@Injectable({ providedIn: 'root' })
export class DoctorClient {
  private readonly api = inject(ApiClient);

  /** GET /api/v1/departments - List department records (paged, searchable, sortable) */
  listDepartments(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; isActive?: boolean } = {}): Observable<PagedResult<DepartmentDto>> {
    return this.api.get<PagedResult<DepartmentDto>>(`/api/v1/departments`, query);
  }

  /** POST /api/v1/departments */
  createDepartment(body: CreateDepartmentRequest): Observable<DepartmentDto> {
    return this.api.post<DepartmentDto>(`/api/v1/departments`, body);
  }

  /** GET /api/v1/departments/{id} */
  getDepartmentById(id: string): Observable<DepartmentDto> {
    return this.api.get<DepartmentDto>(`/api/v1/departments/${encodeURIComponent(id)}`);
  }

  /** PUT /api/v1/departments/{id} - Update a department (send the rowVersion you read) */
  updateDepartment(id: string, body: UpdateDepartmentRequest): Observable<DepartmentDto> {
    return this.api.put<DepartmentDto>(`/api/v1/departments/${encodeURIComponent(id)}`, body);
  }

  /** DELETE /api/v1/departments/{id} - Soft-delete a department */
  deleteDepartment(id: string): Observable<void> {
    return this.api.delete<void>(`/api/v1/departments/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/doctors - List doctor records (paged, searchable, sortable) */
  listDoctors(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; departmentId?: string; specialization?: string; isActive?: boolean } = {}): Observable<PagedResult<DoctorDto>> {
    return this.api.get<PagedResult<DoctorDto>>(`/api/v1/doctors`, query);
  }

  /** POST /api/v1/doctors */
  createDoctor(body: CreateDoctorRequest): Observable<DoctorDto> {
    return this.api.post<DoctorDto>(`/api/v1/doctors`, body);
  }

  /** GET /api/v1/doctors/{id} */
  getDoctorById(id: string): Observable<DoctorDto> {
    return this.api.get<DoctorDto>(`/api/v1/doctors/${encodeURIComponent(id)}`);
  }

  /** PUT /api/v1/doctors/{id} - Update a doctor (send the rowVersion you read) */
  updateDoctor(id: string, body: UpdateDoctorRequest): Observable<DoctorDto> {
    return this.api.put<DoctorDto>(`/api/v1/doctors/${encodeURIComponent(id)}`, body);
  }

  /** DELETE /api/v1/doctors/{id} - Soft-delete a doctor */
  deleteDoctor(id: string): Observable<void> {
    return this.api.delete<void>(`/api/v1/doctors/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/doctors/{doctorId}/schedules */
  listDoctorSchedules(doctorId: string): Observable<DoctorScheduleDto[]> {
    return this.api.get<DoctorScheduleDto[]>(`/api/v1/doctors/${encodeURIComponent(doctorId)}/schedules`);
  }

  /** POST /api/v1/doctors/{doctorId}/schedules */
  createDoctorSchedule(doctorId: string, body: CreateDoctorScheduleRequest): Observable<DoctorScheduleDto> {
    return this.api.post<DoctorScheduleDto>(`/api/v1/doctors/${encodeURIComponent(doctorId)}/schedules`, body);
  }

  /** GET /api/v1/doctors/{doctorId}/schedules/{id} */
  getDoctorScheduleById(doctorId: string, id: string): Observable<DoctorScheduleDto> {
    return this.api.get<DoctorScheduleDto>(`/api/v1/doctors/${encodeURIComponent(doctorId)}/schedules/${encodeURIComponent(id)}`);
  }

  /** PUT /api/v1/doctors/{doctorId}/schedules/{id} - Update a schedule (send the rowVersion you read) */
  updateDoctorSchedule(doctorId: string, id: string, body: UpdateDoctorScheduleRequest): Observable<DoctorScheduleDto> {
    return this.api.put<DoctorScheduleDto>(`/api/v1/doctors/${encodeURIComponent(doctorId)}/schedules/${encodeURIComponent(id)}`, body);
  }

  /** DELETE /api/v1/doctors/{doctorId}/schedules/{id} - Soft-delete a schedule */
  deleteDoctorSchedule(doctorId: string, id: string): Observable<void> {
    return this.api.delete<void>(`/api/v1/doctors/${encodeURIComponent(doctorId)}/schedules/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/doctors/{doctorId}/leaves */
  listDoctorLeaves(doctorId: string): Observable<DoctorLeaveDto[]> {
    return this.api.get<DoctorLeaveDto[]>(`/api/v1/doctors/${encodeURIComponent(doctorId)}/leaves`);
  }

  /** POST /api/v1/doctors/{doctorId}/leaves */
  createDoctorLeave(doctorId: string, body: CreateDoctorLeaveRequest): Observable<DoctorLeaveDto> {
    return this.api.post<DoctorLeaveDto>(`/api/v1/doctors/${encodeURIComponent(doctorId)}/leaves`, body);
  }

  /** GET /api/v1/doctors/{doctorId}/leaves/{id} */
  getDoctorLeaveById(doctorId: string, id: string): Observable<DoctorLeaveDto> {
    return this.api.get<DoctorLeaveDto>(`/api/v1/doctors/${encodeURIComponent(doctorId)}/leaves/${encodeURIComponent(id)}`);
  }

  /** PUT /api/v1/doctors/{doctorId}/leaves/{id} - Update a leave (send the rowVersion you read) */
  updateDoctorLeave(doctorId: string, id: string, body: UpdateDoctorLeaveRequest): Observable<DoctorLeaveDto> {
    return this.api.put<DoctorLeaveDto>(`/api/v1/doctors/${encodeURIComponent(doctorId)}/leaves/${encodeURIComponent(id)}`, body);
  }

  /** DELETE /api/v1/doctors/{doctorId}/leaves/{id} - Soft-delete a leave */
  deleteDoctorLeave(doctorId: string, id: string): Observable<void> {
    return this.api.delete<void>(`/api/v1/doctors/${encodeURIComponent(doctorId)}/leaves/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/specializations - List specialization records (paged, searchable, sortable) */
  listSpecializations(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; isActive?: boolean } = {}): Observable<PagedResult<SpecializationDto>> {
    return this.api.get<PagedResult<SpecializationDto>>(`/api/v1/specializations`, query);
  }

  /** POST /api/v1/specializations */
  createSpecialization(body: CreateSpecializationRequest): Observable<SpecializationDto> {
    return this.api.post<SpecializationDto>(`/api/v1/specializations`, body);
  }

  /** GET /api/v1/specializations/{id} */
  getSpecializationById(id: string): Observable<SpecializationDto> {
    return this.api.get<SpecializationDto>(`/api/v1/specializations/${encodeURIComponent(id)}`);
  }

  /** PUT /api/v1/specializations/{id} - Update a specialization (send the rowVersion you read) */
  updateSpecialization(id: string, body: UpdateSpecializationRequest): Observable<SpecializationDto> {
    return this.api.put<SpecializationDto>(`/api/v1/specializations/${encodeURIComponent(id)}`, body);
  }

  /** DELETE /api/v1/specializations/{id} - Soft-delete a specialization */
  deleteSpecialization(id: string): Observable<void> {
    return this.api.delete<void>(`/api/v1/specializations/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/doctors/{id}/slots - Schedule slots for a date (?date=2026-12-10). Appointment service removes booked slots. */
  getDoctorSlots(id: string, query: { date?: string } = {}): Observable<DoctorAvailabilityDto> {
    return this.api.get<DoctorAvailabilityDto>(`/api/v1/doctors/${encodeURIComponent(id)}/slots`, query);
  }

  /** GET /api/v1/doctors/me - The signed-in doctor's own profile */
  getMyDoctorProfile(): Observable<DoctorDto> {
    return this.api.get<DoctorDto>(`/api/v1/doctors/me`);
  }
}
