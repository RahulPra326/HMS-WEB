// Generated from the service's OpenAPI document by tools/generate-api.py. Do not edit by hand.
import { PagedResult } from '../api-types';

export interface AppointmentsByDoctorReportDto {
  from: string;
  to: string;
  doctors: DoctorAppointmentStatsDto[];
}

export interface DashboardDto {
  date: string;
  appointmentsToday: number;
  checkedInToday: number;
  consultationsToday: number;
  newPatientsToday: number;
  currentInpatients: number;
  admissionsToday: number;
  dischargesToday: number;
  pendingLabOrders: number;
  collectionsToday: number | null;
  refundsToday: number | null;
  outstandingBalance: number | null;
  asOf: string;
}

export interface DoctorAppointmentStatsDto {
  doctorId: string;
  doctorName: string;
  booked: number;
  cancelled: number;
  checkedIn: number;
  completed: number;
  noShow: number;
  completionRate: number | null;
  avgWaitMinutes: number | null;
}

export interface LabTurnaroundDayDto {
  date: string;
  orders: number;
  completed: number;
  avgHours: number | null;
}

export interface LabTurnaroundReportDto {
  from: string;
  to: string;
  summary: LabTurnaroundSummaryDto;
  days: LabTurnaroundDayDto[];
}

export interface LabTurnaroundSummaryDto {
  orders: number;
  completed: number;
  pending: number;
  avgHours: number | null;
  medianHours: number | null;
  p90Hours: number | null;
}

export interface OccupancyDayDto {
  date: string;
  admissions: number;
  discharges: number;
  census: number;
}

export interface OccupancyReportDto {
  from: string;
  to: string;
  currentInpatients: number;
  currentByWard: WardCensusDto[];
  days: OccupancyDayDto[];
  discharges: number;
  avgLengthOfStayDays: number | null;
}

export interface RevenueByMethodDto {
  method: string;
  payments: number;
  amount: number;
}

export interface RevenueByTypeDto {
  invoiceType: string;
  invoices: number;
  amount: number;
}

export interface RevenuePeriodDto {
  period: string;
  invoiced: number;
  collected: number;
  refunded: number;
  netCollected: number;
}

export interface RevenueReportDto {
  from: string;
  to: string;
  groupBy: string;
  totalInvoiced: number;
  totalCollected: number;
  totalRefunded: number;
  periods: RevenuePeriodDto[];
  byInvoiceType: RevenueByTypeDto[];
  byPaymentMethod: RevenueByMethodDto[];
}

export interface WardCensusDto {
  wardName: string;
  inpatients: number;
}
