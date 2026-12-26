// Generated from the service's OpenAPI document by tools/generate-api.py. Do not edit by hand.
import { PagedResult } from '../api-types';

export interface AuditLogDto {
  auditId: string;
  occurredAt: string;
  service: string;
  userId: string;
  userName: string | null;
  action: string;
  method: string;
  path: string;
  entityId: string | null;
  httpStatus: number;
  ipAddress: string | null;
  correlationId: string | null;
}

export interface AuthTokensDto {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  tokenType: string;
  user: AuthenticatedUser;
}

export interface AuthenticatedUser {
  id: string;
  userName: string;
  email: string;
  fullName: string;
  patientId: string | null;
  doctorId: string | null;
  roles: string[];
  permissions: string[];
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface ConfirmEmailRequest {
  userId: string;
  token: string;
}

export interface CreateRoleRequest {
  name: string;
  description: string | null;
  permissions: string[];
}

export interface CreateUserRequest {
  userName: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phoneNumber: string | null;
  roles: string[];
  patientId: string | null;
  doctorId: string | null;
}

export interface DisableTwoFactorRequest {
  password: string;
}

export interface EnableTwoFactorRequest {
  code: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface HospitalSettingsDto {
  hospitalName: string;
  legalName: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  taxNumber: string | null;
  registrationNumber: string | null;
  invoiceFooter: string | null;
  updatedAt: string | null;
  rowVersion: string;
}

export interface LoginAttemptDto {
  id: number;
  userId: string | null;
  userName: string;
  succeeded: boolean;
  failureReason: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  attemptedAt: string;
}

export interface LoginRequest {
  userNameOrEmail: string;
  password: string;
}

export interface LoginResultDto {
  requiresTwoFactor: boolean;
  userId: string | null;
  twoFactorTicket: string | null;
  tokens: AuthTokensDto;
}

export interface PermissionDto {
  id: string;
  code: string;
  module: string;
  description: string | null;
}

export interface RecoveryCodesDto {
  codes: string[];
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface RegisterRequest {
  userName: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phoneNumber: string | null;
}

export interface ResendConfirmationRequest {
  email: string;
}

export interface ResetPasswordRequest {
  email: string;
  token: string;
  newPassword: string;
}

export interface RoleDto {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  userCount: number;
  permissions: string[];
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface SetUserRolesRequest {
  roles: string[];
}

export interface TwoFactorLoginRequest {
  userId: string;
  ticket: string;
  code: string;
  useRecoveryCode?: boolean;
}

export interface TwoFactorSetupDto {
  sharedKey: string;
  authenticatorUri: string;
  isEnabled: boolean;
}

export interface UpdateHospitalSettingsRequest {
  hospitalName: string;
  legalName: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  taxNumber: string | null;
  registrationNumber: string | null;
  invoiceFooter: string | null;
  rowVersion: string;
}

export interface UpdateRoleRequest {
  name: string;
  description: string | null;
  permissions: string[];
  rowVersion: string;
}

export interface UpdateUserRequest {
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber: string | null;
  isActive: boolean;
  rowVersion: string;
}

export interface UserDto {
  id: string;
  userName: string;
  email: string;
  emailConfirmed: boolean;
  twoFactorEnabled: boolean;
  firstName: string;
  lastName: string;
  phoneNumber: string | null;
  isActive: boolean;
  isLockedOut: boolean;
  lockoutEndUtc: string | null;
  lastLoginAt: string | null;
  patientId: string | null;
  doctorId: string | null;
  roles: string[];
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
  fullName?: string | null;
}
