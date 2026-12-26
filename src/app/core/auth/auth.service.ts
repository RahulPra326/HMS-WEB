import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, finalize, map, of, shareReplay, tap, catchError, retry, throwError, timer } from 'rxjs';
import { ApiProblem } from '../../api/api-types';
import { IdentityClient } from '../../api/clients/identity.client';
import { AuthTokensDto, AuthenticatedUser } from '../../api/models/identity';

const REFRESH_KEY = 'hms.rt';
const REFRESH_RETRIES = 3;
/** Too many requests, or a gateway without a service behind it for the moment. */
const TRANSIENT = new Set([429, 502, 503, 504]);

export type LoginOutcome =
  | { kind: 'signedIn' }
  | { kind: 'twoFactor'; userId: string; ticket: string };

/**
 * Holds the session. The access token lives only in memory; the refresh token is kept in
 * sessionStorage so a page reload in the same tab keeps the user signed in, while closing the tab
 * ends the session. Every refresh rotates the refresh token (the server detects reuse).
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly identity = inject(IdentityClient);
  private readonly router = inject(Router);

  private accessToken: string | null = null;
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;
  private refreshInFlight: Observable<boolean> | null = null;

  private readonly currentUser = signal<AuthenticatedUser | null>(null);
  readonly user = this.currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this.currentUser() !== null);
  readonly permissions = computed(() => new Set(this.currentUser()?.permissions ?? []));
  readonly roles = computed(() => new Set(this.currentUser()?.roles ?? []));
  readonly isPatient = computed(() => this.roles().has('Patient'));

  get token(): string | null {
    return this.accessToken;
  }

  hasPermission(permission: string): boolean {
    return this.permissions().has(permission);
  }

  hasAny(permissions: readonly string[]): boolean {
    return permissions.length === 0 || permissions.some((p) => this.permissions().has(p));
  }

  login(userNameOrEmail: string, password: string): Observable<LoginOutcome> {
    return this.identity.login({ userNameOrEmail, password }).pipe(
      map((result) => {
        if (result.requiresTwoFactor && result.userId && result.twoFactorTicket) {
          return { kind: 'twoFactor', userId: result.userId, ticket: result.twoFactorTicket } as const;
        }
        this.startSession(result.tokens);
        return { kind: 'signedIn' } as const;
      }),
    );
  }

  completeTwoFactor(userId: string, ticket: string, code: string, useRecoveryCode: boolean): Observable<void> {
    return this.identity.loginTwoFactor({ userId, ticket, code: code.replace(/\s+/g, ''), useRecoveryCode }).pipe(
      map((tokens) => this.startSession(tokens)),
    );
  }

  /** Called once at start-up: turns a stored refresh token back into a session. */
  restore(): Observable<boolean> {
    return sessionStorage.getItem(REFRESH_KEY) ? this.refresh() : of(false);
  }

  /** Rotates the refresh token. Concurrent callers share one request. */
  refresh(): Observable<boolean> {
    const refreshToken = sessionStorage.getItem(REFRESH_KEY);
    if (!refreshToken) {
      return of(false);
    }
    this.refreshInFlight ??= this.identity.refresh({ refreshToken }).pipe(
      // A busy or restarting server is no reason to sign the user out.
      retry({ count: REFRESH_RETRIES, delay: (e: unknown, attempt) => (e instanceof ApiProblem && TRANSIENT.has(e.status) ? timer(attempt * 2_000) : throwError(() => e)) }),
      map((tokens) => {
        this.startSession(tokens);
        return true;
      }),
      catchError(() => {
        this.clear();
        return of(false);
      }),
      finalize(() => (this.refreshInFlight = null)),
      shareReplay(1),
    );
    return this.refreshInFlight;
  }

  logout(reason?: 'expired' | 'idle'): void {
    const refreshToken = sessionStorage.getItem(REFRESH_KEY);
    if (refreshToken && this.accessToken) {
      // Best effort: revoke the refresh-token family on the server.
      this.identity.logout({ refreshToken }).pipe(catchError(() => of(undefined))).subscribe();
    }
    this.clear();
    void this.router.navigate(['/login'], { queryParams: reason ? { reason } : {} });
  }

  /** Session ended by the server (refresh failed): go to login and come back afterwards. */
  expire(returnUrl: string): void {
    this.clear();
    void this.router.navigate(['/login'], { queryParams: { reason: 'expired', returnUrl } });
  }

  private startSession(tokens: AuthTokensDto): void {
    this.accessToken = tokens.accessToken;
    sessionStorage.setItem(REFRESH_KEY, tokens.refreshToken);
    this.currentUser.set(tokens.user);
    this.scheduleRefresh(tokens.accessTokenExpiresAt);
  }

  private scheduleRefresh(expiresAt: string): void {
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
    }
    // Refresh one minute before the access token expires.
    const delay = Math.max(5_000, new Date(expiresAt).getTime() - Date.now() - 60_000);
    this.refreshTimer = setTimeout(() => this.refresh().pipe(tap((ok) => !ok && this.expire(this.router.url))).subscribe(), delay);
  }

  private clear(): void {
    this.accessToken = null;
    sessionStorage.removeItem(REFRESH_KEY);
    this.currentUser.set(null);
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
  }
}
