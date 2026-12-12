import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { AppConfigService } from '../config/app-config.service';
import { NotifyService } from '../../shared/notify.service';

const AUTH_PATHS = ['/api/v1/auth/login', '/api/v1/auth/refresh', '/api/v1/auth/register', '/api/v1/auth/forgot-password',
  '/api/v1/auth/reset-password', '/api/v1/auth/confirm-email', '/api/v1/auth/resend-confirmation'];

function isApi(req: HttpRequest<unknown>, base: string): boolean {
  return req.url.startsWith(base + '/api/') || req.url.startsWith(base + '/.well-known/');
}

function isAuthEndpoint(url: string): boolean {
  return AUTH_PATHS.some((p) => url.includes(p));
}

/** Adds a correlation id to every API call so a support request can be traced end to end. */
export const correlationInterceptor: HttpInterceptorFn = (req, next) => {
  const config = inject(AppConfigService);
  if (!isApi(req, config.apiBaseUrl) || req.headers.has('X-Correlation-ID')) {
    return next(req);
  }
  return next(req.clone({ setHeaders: { 'X-Correlation-ID': crypto.randomUUID().replace(/-/g, '') } }));
};

/**
 * Sends the access token to the gateway. On a 401 it rotates the refresh token once and retries;
 * if that fails the session is over and the user is sent to the login page.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const config = inject(AppConfigService);
  const router = inject(Router);

  if (!isApi(req, config.apiBaseUrl) || isAuthEndpoint(req.url)) {
    return next(req);
  }

  const withToken = (r: HttpRequest<unknown>) => (auth.token ? r.clone({ setHeaders: { Authorization: `Bearer ${auth.token}` } }) : r);

  return next(withToken(req)).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401 || !auth.isAuthenticated()) {
        return throwError(() => error);
      }
      return auth.refresh().pipe(
        switchMap((ok) => {
          if (!ok) {
            auth.expire(router.url);
            return throwError(() => error);
          }
          return next(withToken(req));
        }),
      );
    }),
  );
};

/** Shows a message for failures a screen cannot fix itself (offline, forbidden, throttled, server errors). */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const notify = inject(NotifyService);
  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        const message = (error.error as { message?: string } | null)?.message;
        if (error.status === 0) {
          notify.error('Cannot reach the server. Check your connection.');
        } else if (error.status === 403) {
          notify.error(message || 'You do not have permission to do that.');
        } else if (error.status === 429) {
          notify.error('Too many requests. Please wait a moment and try again.');
        } else if (error.status >= 500) {
          notify.error(message || 'The service is temporarily unavailable. Please try again shortly.');
        }
      }
      return throwError(() => error);
    }),
  );
};
