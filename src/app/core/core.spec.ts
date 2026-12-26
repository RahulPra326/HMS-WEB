import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiClient } from '../api/api-client';
import { ApiProblem } from '../api/api-types';
import { AuthService } from './auth/auth.service';
import { authInterceptor, correlationInterceptor } from './http/interceptors';
import { permissionGuard } from './auth/auth.guards';
import { AuthTokensDto } from '../api/models/identity';
import { strongPassword } from '../features/auth/auth-pages';
import { FormControl } from '@angular/forms';
import { formatValue } from '../shared/ui';

function tokens(permissions: string[] = ['patients.read'], refreshToken = 'rt-1'): AuthTokensDto {
  return {
    accessToken: 'access-' + refreshToken,
    accessTokenExpiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
    refreshToken,
    refreshTokenExpiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
    tokenType: 'Bearer',
    user: { id: 'u1', userName: 'reception', email: 'r@example.org', fullName: 'Front Desk', patientId: null, doctorId: null, roles: ['Receptionist'], permissions },
  };
}

function ok<T>(data: T) {
  return { success: true, message: 'ok', data, errors: [] };
}

describe('HMS core', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([correlationInterceptor, authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  describe('ApiClient', () => {
    it('unwraps the data of a successful envelope', async () => {
      const result = firstValueFrom(TestBed.inject(ApiClient).get<{ id: string }>('/api/v1/patients/1'));
      http.expectOne('/api/v1/patients/1').flush(ok({ id: '1' }));
      expect(await result).toEqual({ id: '1' });
    });

    it('drops empty query values', () => {
      TestBed.inject(ApiClient).get('/api/v1/patients', { search: '', pageNumber: 1, gender: undefined, isActive: false }).subscribe();
      const req = http.expectOne((r) => r.url === '/api/v1/patients');
      expect(req.request.params.keys().sort()).toEqual(['isActive', 'pageNumber']);
      req.flush(ok({ items: [], totalCount: 0 }));
    });

    it('turns a validation error into an ApiProblem with field errors', async () => {
      const result = firstValueFrom(TestBed.inject(ApiClient).post('/api/v1/patients', {}));
      http.expectOne('/api/v1/patients').flush(
        { success: false, message: 'Invalid', data: null, errors: [{ code: 'Validation', message: 'Phone is required', field: 'Phone' }] },
        { status: 400, statusText: 'Bad Request' },
      );
      const error = await result.catch((e: unknown) => e);
      expect(error).toBeInstanceOf(ApiProblem);
      expect((error as ApiProblem).status).toBe(400);
      expect((error as ApiProblem).fieldErrors()).toEqual({ phone: 'Phone is required' });
    });

    it('explains a network failure', async () => {
      const result = firstValueFrom(TestBed.inject(ApiClient).get('/api/v1/doctors'));
      http.expectOne('/api/v1/doctors').error(new ProgressEvent('error'), { status: 0 });
      const error = (await result.catch((e: unknown) => e)) as ApiProblem;
      expect(error.status).toBe(0);
      expect(error.message).toContain('Cannot reach the server');
    });
  });

  describe('AuthService', () => {
    it('starts a session on sign-in and keeps only the refresh token in session storage', async () => {
      const auth = TestBed.inject(AuthService);
      const outcome = firstValueFrom(auth.login('reception', 'Secret#123'));
      http.expectOne('/api/v1/auth/login').flush(ok({ requiresTwoFactor: false, userId: null, twoFactorTicket: null, tokens: tokens() }));

      expect(await outcome).toEqual({ kind: 'signedIn' });
      expect(auth.isAuthenticated()).toBe(true);
      expect(auth.token).toBe('access-rt-1');
      expect(sessionStorage.getItem('hms.rt')).toBe('rt-1');
      expect(JSON.stringify(sessionStorage)).not.toContain('access-rt-1');
      expect(auth.hasPermission('patients.read')).toBe(true);
      expect(auth.hasPermission('billing.read')).toBe(false);
    });

    it('asks for the second factor when two-factor sign-in is on', async () => {
      const auth = TestBed.inject(AuthService);
      const outcome = firstValueFrom(auth.login('doctor', 'Secret#123'));
      http.expectOne('/api/v1/auth/login').flush(ok({ requiresTwoFactor: true, userId: 'u2', twoFactorTicket: 'ticket', tokens: null }));

      expect(await outcome).toEqual({ kind: 'twoFactor', userId: 'u2', ticket: 'ticket' });
      expect(auth.isAuthenticated()).toBe(false);

      const done = firstValueFrom(auth.completeTwoFactor('u2', 'ticket', '123 456', false));
      const req = http.expectOne('/api/v1/auth/login/two-factor');
      expect(req.request.body).toEqual({ userId: 'u2', ticket: 'ticket', code: '123456', useRecoveryCode: false });
      req.flush(ok(tokens()));
      await done;
      expect(auth.isAuthenticated()).toBe(true);
    });

    it('keeps the session when the server is busy during a refresh', async () => {
      vi.useFakeTimers();
      try {
        const auth = TestBed.inject(AuthService);
        sessionStorage.setItem('hms.rt', 'old');
        const result = firstValueFrom(auth.refresh());
        http.expectOne('/api/v1/auth/refresh').flush(null, { status: 429, statusText: 'Too Many Requests' });
        expect(sessionStorage.getItem('hms.rt')).toBe('old');
        await vi.advanceTimersByTimeAsync(2_000);
        http.expectOne('/api/v1/auth/refresh').flush(ok(tokens(['patients.read'], 'new')));
        expect(await result).toBe(true);
        expect(sessionStorage.getItem('hms.rt')).toBe('new');
      } finally {
        vi.useRealTimers();
      }
    });

    it('shares one refresh call between concurrent callers and rotates the stored token', async () => {
      sessionStorage.setItem('hms.rt', 'old');
      const auth = TestBed.inject(AuthService);
      const a = firstValueFrom(auth.refresh());
      const b = firstValueFrom(auth.refresh());
      const req = http.expectOne('/api/v1/auth/refresh');
      expect(req.request.body).toEqual({ refreshToken: 'old' });
      req.flush(ok(tokens(['patients.read'], 'new')));

      expect(await a).toBe(true);
      expect(await b).toBe(true);
      expect(sessionStorage.getItem('hms.rt')).toBe('new');
    });

    it('clears the session when the refresh token is rejected', async () => {
      sessionStorage.setItem('hms.rt', 'stolen');
      const auth = TestBed.inject(AuthService);
      const result = firstValueFrom(auth.refresh());
      http.expectOne('/api/v1/auth/refresh').flush({ success: false, message: 'Invalid', errors: [] }, { status: 401, statusText: 'Unauthorized' });

      expect(await result).toBe(false);
      expect(auth.isAuthenticated()).toBe(false);
      expect(sessionStorage.getItem('hms.rt')).toBeNull();
    });
  });

  describe('authInterceptor', () => {
    async function signIn(): Promise<AuthService> {
      const auth = TestBed.inject(AuthService);
      const done = firstValueFrom(auth.login('reception', 'Secret#123'));
      http.expectOne('/api/v1/auth/login').flush(ok({ requiresTwoFactor: false, userId: null, twoFactorTicket: null, tokens: tokens() }));
      await done;
      return auth;
    }

    it('sends the bearer token and a correlation id to the API', async () => {
      await signIn();
      TestBed.inject(HttpClient).get('/api/v1/patients').subscribe();
      const req = http.expectOne('/api/v1/patients');
      expect(req.request.headers.get('Authorization')).toBe('Bearer access-rt-1');
      expect(req.request.headers.get('X-Correlation-ID')).toMatch(/^[0-9a-f]{32}$/);
      req.flush(ok([]));
    });

    it('never sends the token to other hosts', async () => {
      await signIn();
      TestBed.inject(HttpClient).get('https://example.org/api/v1/x').subscribe();
      const req = http.expectOne('https://example.org/api/v1/x');
      expect(req.request.headers.has('Authorization')).toBe(false);
      req.flush({});
    });

    it('refreshes once on 401 and retries with the new token', async () => {
      await signIn();
      const result = firstValueFrom(TestBed.inject(HttpClient).get('/api/v1/invoices'));
      http.expectOne('/api/v1/invoices').flush(null, { status: 401, statusText: 'Unauthorized' });
      http.expectOne('/api/v1/auth/refresh').flush(ok(tokens(['billing.read'], 'rt-2')));
      const retry = http.expectOne('/api/v1/invoices');
      expect(retry.request.headers.get('Authorization')).toBe('Bearer access-rt-2');
      retry.flush(ok([]));
      await result;
    });

    it('sends the user to sign-in when the refresh fails', async () => {
      await signIn();
      const router = TestBed.inject(Router);
      const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
      const result = firstValueFrom(TestBed.inject(HttpClient).get('/api/v1/visits')).catch((e: unknown) => e);
      http.expectOne('/api/v1/visits').flush(null, { status: 401, statusText: 'Unauthorized' });
      http.expectOne('/api/v1/auth/refresh').flush(null, { status: 401, statusText: 'Unauthorized' });
      await result;
      expect(navigate).toHaveBeenCalledWith(['/login'], expect.objectContaining({ queryParams: expect.objectContaining({ reason: 'expired' }) }));
    });
  });

  describe('permissionGuard', () => {
    it('lets a user with any listed permission in and sends others to /forbidden', async () => {
      const auth = TestBed.inject(AuthService);
      const done = firstValueFrom(auth.login('a', 'b'));
      http.expectOne('/api/v1/auth/login').flush(ok({ requiresTwoFactor: false, userId: null, twoFactorTicket: null, tokens: tokens(['opd.read']) }));
      await done;

      const allowed = TestBed.runInInjectionContext(() => permissionGuard({ data: { permissions: ['ipd.read', 'opd.read'] } }, [], {} as never));
      const denied = TestBed.runInInjectionContext(() => permissionGuard({ data: { permissions: ['billing.read'] } }, [], {} as never));
      expect(allowed).toBe(true);
      expect((denied as UrlTree).toString()).toBe('/forbidden');
    });
  });

  describe('helpers', () => {
    it('mirrors the server password rule', () => {
      expect(strongPassword(new FormControl('short1!A'))).toBeNull();
      expect(strongPassword(new FormControl('alllowercase1!'))).toEqual({ weak: true });
      expect(strongPassword(new FormControl('NoDigitsHere!'))).toEqual({ weak: true });
      expect(strongPassword(new FormControl('NoSymbols123'))).toEqual({ weak: true });
    });

    it('formats empty values as a dash and money in rupees', () => {
      expect(formatValue(null, 'money')).toBe('-');
      expect(formatValue(1234.5, 'money')).toContain('1,234.50');
      expect(formatValue('09:30:00', 'time')).toBe('09:30');
    });
  });
});
