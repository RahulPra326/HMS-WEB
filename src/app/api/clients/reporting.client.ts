// Generated from the service's OpenAPI document by tools/generate-api.py. Do not edit by hand.
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClient } from '../api-client';
import { PagedResult } from '../api-types';
import { AppointmentsByDoctorReportDto, DashboardDto, DoctorPerformanceReportDto, LabTurnaroundReportDto, OccupancyReportDto, PatientReportDto, RevenueReportDto } from '../models/reporting';

@Injectable({ providedIn: 'root' })
export class ReportingClient {
  private readonly api = inject(ApiClient);

  /** GET /api/v1/reports/dashboard - Today's activity; money figures only with the financial-reports permission */
  getDashboard(): Observable<DashboardDto> {
    return this.api.get<DashboardDto>(`/api/v1/reports/dashboard`);
  }

  /** GET /api/v1/reports/revenue - Invoiced, collected and refunded by day or month (default: last 30 days) */
  getRevenueReport(query: { from?: string; to?: string; groupBy?: string } = {}): Observable<RevenueReportDto> {
    return this.api.get<RevenueReportDto>(`/api/v1/reports/revenue`, query);
  }

  /** GET /api/v1/reports/appointments-by-doctor - Booked, cancelled, completed and no-show counts per doctor */
  getAppointmentsByDoctor(query: { from?: string; to?: string } = {}): Observable<AppointmentsByDoctorReportDto> {
    return this.api.get<AppointmentsByDoctorReportDto>(`/api/v1/reports/appointments-by-doctor`, query);
  }

  /** GET /api/v1/reports/occupancy - Inpatients by ward now, daily census, admissions, discharges and average length of stay */
  getOccupancyReport(query: { from?: string; to?: string } = {}): Observable<OccupancyReportDto> {
    return this.api.get<OccupancyReportDto>(`/api/v1/reports/occupancy`, query);
  }

  /** GET /api/v1/reports/patients - New, seen and returning patients, consultations and admissions, in total and per day */
  getPatientReport(query: { from?: string; to?: string } = {}): Observable<PatientReportDto> {
    return this.api.get<PatientReportDto>(`/api/v1/reports/patients`, query);
  }

  /** GET /api/v1/reports/doctor-performance - Consultations, patients, walk-ins, no-shows and waiting time per doctor; revenue only with the financial-reports permission */
  getDoctorPerformanceReport(query: { from?: string; to?: string } = {}): Observable<DoctorPerformanceReportDto> {
    return this.api.get<DoctorPerformanceReportDto>(`/api/v1/reports/doctor-performance`, query);
  }

  /** GET /api/v1/reports/lab-turnaround - Order-to-report hours: average, median and 90th percentile, and per day */
  getLabTurnaroundReport(query: { from?: string; to?: string } = {}): Observable<LabTurnaroundReportDto> {
    return this.api.get<LabTurnaroundReportDto>(`/api/v1/reports/lab-turnaround`, query);
  }
}
