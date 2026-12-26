import { HttpBackend, HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ErrorHandler, Injectable, inject } from '@angular/core';
import { ApiProblem } from '../../api/api-types';
import { AppConfigService } from '../config/app-config.service';

const MAX_REPORTS = 10;

/**
 * Sends unexpected browser errors to the server log, so a problem on a user's screen is seen without their help.
 * The page address goes without its query string, and the server removes quoted text, emails and numbers.
 */
@Injectable()
export class ClientErrorHandler implements ErrorHandler {
  // HttpBackend skips the interceptors: a failed report must not raise messages or token refreshes.
  private readonly http = new HttpClient(inject(HttpBackend));
  private readonly config = inject(AppConfigService);
  private readonly sent = new Set<string>();

  handleError(error: unknown): void {
    console.error(error);
    const cause = (error as { rejection?: unknown } | null)?.rejection ?? error;
    // The API already logged its own failures.
    if (cause instanceof HttpErrorResponse || cause instanceof ApiProblem) return;
    const message = cause instanceof Error ? `${cause.name}: ${cause.message}` : String(cause);
    if (this.sent.has(message) || this.sent.size >= MAX_REPORTS) return;
    this.sent.add(message);
    const stack = cause instanceof Error ? (cause.stack ?? '').slice(0, 4000) : null;
    this.http.post(`${this.config.apiBaseUrl}/api/v1/client-errors`, { message: message.slice(0, 1000), stack, route: location.pathname, appVersion: null })
      .subscribe({ error: () => undefined });
  }
}
