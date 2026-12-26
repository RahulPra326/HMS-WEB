// Generated from the service's OpenAPI document by tools/generate-api.py. Do not edit by hand.
import { PagedResult } from '../api-types';

export interface CreateDepartmentRequest {
  code: string;
  name: string;
  description: string | null;
  location: string | null;
}

export interface CreateDoctorLeaveRequest {
  fromDate: string;
  toDate: string;
  reason: string | null;
}

export interface CreateDoctorRequest {
  firstName: string;
  lastName: string;
  gender: string;
  departmentId: string;
  specialization: string;
  qualification: string;
  registrationNumber: string;
  email: string;
  phone: string;
  experienceYears: number | null;
  consultationFee: number;
  followUpFee: number | null;
  slotMinutes: number;
  languages: string | null;
  bio: string | null;
  userId: string | null;
}

export interface CreateDoctorScheduleRequest {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  roomNumber: string | null;
  maxPatients: number | null;
}

export interface CreateSpecializationRequest {
  name: string;
  description: string | null;
}

export interface DepartmentDto {
  id: string;
  code: string;
  name: string;
  description: string | null;
  location: string | null;
  isActive: boolean;
  doctorCount: number;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface DoctorAvailabilityDto {
  doctorId: string;
  fullName: string;
  departmentId: string;
  departmentName: string;
  specialization: string;
  consultationFee: number;
  followUpFee: number | null;
  slotMinutes: number;
  date: string;
  onLeave: boolean;
  isActive: boolean;
  slots: SlotDto[];
}

export interface DoctorDto {
  id: string;
  doctorCode: string;
  firstName: string;
  lastName: string;
  gender: string;
  departmentId: string;
  specialization: string;
  qualification: string;
  registrationNumber: string;
  email: string;
  phone: string;
  experienceYears: number | null;
  consultationFee: number;
  followUpFee: number | null;
  slotMinutes: number;
  languages: string | null;
  bio: string | null;
  userId: string | null;
  isActive: boolean;
  fullName: string;
  departmentName: string;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface DoctorLeaveDto {
  id: string;
  doctorId: string;
  fromDate: string;
  toDate: string;
  reason: string | null;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface DoctorScheduleDto {
  id: string;
  doctorId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  roomNumber: string | null;
  maxPatients: number | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface SlotDto {
  startTime: string;
  endTime: string;
  scheduleId: string;
  roomNumber: string | null;
  maxPatients: number | null;
}

export interface SpecializationDto {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  doctorCount: number;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface UpdateDepartmentRequest {
  code: string;
  name: string;
  description: string | null;
  location: string | null;
  isActive: boolean;
  rowVersion: string;
}

export interface UpdateDoctorLeaveRequest {
  fromDate: string;
  toDate: string;
  reason: string | null;
  rowVersion: string;
}

export interface UpdateDoctorRequest {
  firstName: string;
  lastName: string;
  gender: string;
  departmentId: string;
  specialization: string;
  qualification: string;
  registrationNumber: string;
  email: string;
  phone: string;
  experienceYears: number | null;
  consultationFee: number;
  followUpFee: number | null;
  slotMinutes: number;
  languages: string | null;
  bio: string | null;
  userId: string | null;
  isActive: boolean;
  rowVersion: string;
}

export interface UpdateDoctorScheduleRequest {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  roomNumber: string | null;
  maxPatients: number | null;
  isActive: boolean;
  rowVersion: string;
}

export interface UpdateSpecializationRequest {
  name: string;
  description: string | null;
  isActive: boolean;
  rowVersion: string;
}
