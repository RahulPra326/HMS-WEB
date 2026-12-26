// Generated from the service's OpenAPI document by tools/generate-api.py. Do not edit by hand.
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClient } from '../api-client';
import { PagedResult } from '../api-types';
import { AuditLogDto, AuthTokensDto, AuthenticatedUser, ChangePasswordRequest, ConfirmEmailRequest, CreateRoleRequest, CreateUserRequest, DisableTwoFactorRequest, EnableTwoFactorRequest, ForgotPasswordRequest, HospitalSettingsDto, LoginAttemptDto, LoginRequest, LoginResultDto, PermissionDto, RecoveryCodesDto, RefreshTokenRequest, RegisterRequest, ResendConfirmationRequest, ResetPasswordRequest, RoleDto, SetUserRolesRequest, TwoFactorLoginRequest, TwoFactorSetupDto, UpdateHospitalSettingsRequest, UpdateRoleRequest, UpdateUserRequest, UserDto } from '../models/identity';

@Injectable({ providedIn: 'root' })
export class IdentityClient {
  private readonly api = inject(ApiClient);

  /** POST /api/v1/auth/login - Sign in with user name or email and password. With two-factor on, answers requiresTwoFactor plus a ticket for /login/two-factor */
  login(body: LoginRequest): Observable<LoginResultDto> {
    return this.api.post<LoginResultDto>(`/api/v1/auth/login`, body);
  }

  /** POST /api/v1/auth/login/two-factor - Second sign-in step: the ticket from /login plus an authenticator code or a recovery code */
  loginTwoFactor(body: TwoFactorLoginRequest): Observable<AuthTokensDto> {
    return this.api.post<AuthTokensDto>(`/api/v1/auth/login/two-factor`, body);
  }

  /** POST /api/v1/auth/refresh - Exchange a refresh token for a new access and refresh token (rotation) */
  refresh(body: RefreshTokenRequest): Observable<AuthTokensDto> {
    return this.api.post<AuthTokensDto>(`/api/v1/auth/refresh`, body);
  }

  /** POST /api/v1/auth/logout - Revoke the refresh token family of this login */
  logout(body: RefreshTokenRequest): Observable<void> {
    return this.api.post<void>(`/api/v1/auth/logout`, body);
  }

  /** POST /api/v1/auth/register - Self-registration for the patient portal (Patient role) */
  register(body: RegisterRequest): Observable<UserDto> {
    return this.api.post<UserDto>(`/api/v1/auth/register`, body);
  }

  /** POST /api/v1/auth/confirm-email - Confirm the email address with the user id and token from the confirmation email */
  confirmEmail(body: ConfirmEmailRequest): Observable<void> {
    return this.api.post<void>(`/api/v1/auth/confirm-email`, body);
  }

  /** POST /api/v1/auth/resend-confirmation - Send the confirmation email again */
  resendConfirmation(body: ResendConfirmationRequest): Observable<void> {
    return this.api.post<void>(`/api/v1/auth/resend-confirmation`, body);
  }

  /** POST /api/v1/auth/forgot-password - Email a one-time password reset link */
  forgotPassword(body: ForgotPasswordRequest): Observable<void> {
    return this.api.post<void>(`/api/v1/auth/forgot-password`, body);
  }

  /** POST /api/v1/auth/reset-password - Set a new password with the email and token from the reset link */
  resetPassword(body: ResetPasswordRequest): Observable<void> {
    return this.api.post<void>(`/api/v1/auth/reset-password`, body);
  }

  /** POST /api/v1/auth/change-password - Change the signed-in user's password */
  changePassword(body: ChangePasswordRequest): Observable<void> {
    return this.api.post<void>(`/api/v1/auth/change-password`, body);
  }

  /** GET /api/v1/auth/me - The signed-in user with roles and permissions */
  me(): Observable<AuthenticatedUser> {
    return this.api.get<AuthenticatedUser>(`/api/v1/auth/me`);
  }

  /** GET /api/v1/auth/two-factor - Shared key and otpauth:// URI (show as a QR code) for an authenticator app */
  getTwoFactorSetup(): Observable<TwoFactorSetupDto> {
    return this.api.get<TwoFactorSetupDto>(`/api/v1/auth/two-factor`);
  }

  /** POST /api/v1/auth/two-factor/enable - Turn two-factor on with a code from the app; returns 10 one-time recovery codes */
  enableTwoFactor(body: EnableTwoFactorRequest): Observable<RecoveryCodesDto> {
    return this.api.post<RecoveryCodesDto>(`/api/v1/auth/two-factor/enable`, body);
  }

  /** POST /api/v1/auth/two-factor/disable - Turn two-factor off (needs the current password) */
  disableTwoFactor(body: DisableTwoFactorRequest): Observable<void> {
    return this.api.post<void>(`/api/v1/auth/two-factor/disable`, body);
  }

  /** POST /api/v1/auth/two-factor/recovery-codes - Replace the recovery codes (needs a current authenticator code) */
  regenerateRecoveryCodes(body: EnableTwoFactorRequest): Observable<RecoveryCodesDto> {
    return this.api.post<RecoveryCodesDto>(`/api/v1/auth/two-factor/recovery-codes`, body);
  }

  /** GET /api/v1/users - List users (paged; search by name, user name or email; filter by role and status) */
  listUsers(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; role?: string; isActive?: boolean } = {}): Observable<PagedResult<UserDto>> {
    return this.api.get<PagedResult<UserDto>>(`/api/v1/users`, query);
  }

  /** POST /api/v1/users - Create a staff user with one or more roles */
  createUser(body: CreateUserRequest): Observable<UserDto> {
    return this.api.post<UserDto>(`/api/v1/users`, body);
  }

  /** GET /api/v1/users/{id} */
  getUserById(id: string): Observable<UserDto> {
    return this.api.get<UserDto>(`/api/v1/users/${encodeURIComponent(id)}`);
  }

  /** PUT /api/v1/users/{id} - Update profile and active status (send the rowVersion you read) */
  updateUser(id: string, body: UpdateUserRequest): Observable<UserDto> {
    return this.api.put<UserDto>(`/api/v1/users/${encodeURIComponent(id)}`, body);
  }

  /** DELETE /api/v1/users/{id} - Soft-delete a user and revoke their sessions */
  deleteUser(id: string): Observable<void> {
    return this.api.delete<void>(`/api/v1/users/${encodeURIComponent(id)}`);
  }

  /** PUT /api/v1/users/{id}/roles - Replace the user's roles */
  setUserRoles(id: string, body: SetUserRolesRequest): Observable<UserDto> {
    return this.api.put<UserDto>(`/api/v1/users/${encodeURIComponent(id)}/roles`, body);
  }

  /** POST /api/v1/users/{id}/unlock - Clear a lockout after too many failed logins */
  unlockUser(id: string): Observable<void> {
    return this.api.post<void>(`/api/v1/users/${encodeURIComponent(id)}/unlock`, {});
  }

  /** POST /api/v1/users/{id}/revoke-sessions - Sign the user out of every device */
  revokeUserSessions(id: string): Observable<void> {
    return this.api.post<void>(`/api/v1/users/${encodeURIComponent(id)}/revoke-sessions`, {});
  }

  /** GET /api/v1/roles */
  listRoles(): Observable<RoleDto[]> {
    return this.api.get<RoleDto[]>(`/api/v1/roles`);
  }

  /** POST /api/v1/roles */
  createRole(body: CreateRoleRequest): Observable<RoleDto> {
    return this.api.post<RoleDto>(`/api/v1/roles`, body);
  }

  /** GET /api/v1/roles/{id} */
  getRoleById(id: string): Observable<RoleDto> {
    return this.api.get<RoleDto>(`/api/v1/roles/${encodeURIComponent(id)}`);
  }

  /** PUT /api/v1/roles/{id} - Rename a custom role and replace its permissions */
  updateRole(id: string, body: UpdateRoleRequest): Observable<RoleDto> {
    return this.api.put<RoleDto>(`/api/v1/roles/${encodeURIComponent(id)}`, body);
  }

  /** DELETE /api/v1/roles/{id} */
  deleteRole(id: string): Observable<void> {
    return this.api.delete<void>(`/api/v1/roles/${encodeURIComponent(id)}`);
  }

  /** GET /api/v1/permissions */
  listPermissions(): Observable<PermissionDto[]> {
    return this.api.get<PermissionDto[]>(`/api/v1/permissions`);
  }

  /** GET /api/v1/settings/hospital - Hospital name, address and tax number, for invoices and the page header (any signed-in user) */
  getHospitalSettings(): Observable<HospitalSettingsDto> {
    return this.api.get<HospitalSettingsDto>(`/api/v1/settings/hospital`);
  }

  /** PUT /api/v1/settings/hospital */
  updateHospitalSettings(body: UpdateHospitalSettingsRequest): Observable<HospitalSettingsDto> {
    return this.api.put<HospitalSettingsDto>(`/api/v1/settings/hospital`, body);
  }

  /** GET /api/v1/audit-logs - Who changed what, who opened which medical record, and refused requests; newest first */
  listAuditLogs(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; userId?: string; service?: string; entityId?: string; fromUtc?: string; toUtc?: string; failedOnly?: boolean } = {}): Observable<PagedResult<AuditLogDto>> {
    return this.api.get<PagedResult<AuditLogDto>>(`/api/v1/audit-logs`, query);
  }

  /** GET /api/v1/login-attempts - Successful and failed sign-ins; newest first */
  listLoginAttempts(query: { pageNumber?: number; pageSize?: number; sortBy?: string; sortDirection?: string; search?: string; succeeded?: boolean } = {}): Observable<PagedResult<LoginAttemptDto>> {
    return this.api.get<PagedResult<LoginAttemptDto>>(`/api/v1/login-attempts`, query);
  }
}
