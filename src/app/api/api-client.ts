import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';
import { AppConfigService } from '../core/config/app-config.service';
import { ApiProblem, ApiResponse, QueryValue } from './api-types';

/**
 * Thin wrapper over HttpClient used by the generated service clients: prefixes the gateway URL,
 * unwraps the { success, data } envelope and turns every failure into an {@link ApiProblem}.
 */
@Injectable({ providedIn: 'root' })
export class ApiClient {
  private readonly http = inject(HttpClient);
  private readonly config = inject(AppConfigService);

  get<T>(path: string, query?: object): Observable<T> {
    return this.unwrap(this.http.get<ApiResponse<T>>(this.url(path), { params: toParams(query) }));
  }

  post<T>(path: string, body: unknown, query?: object): Observable<T> {
    return this.unwrap(this.http.post<ApiResponse<T>>(this.url(path), body, { params: toParams(query) }));
  }

  put<T>(path: string, body: unknown, query?: object): Observable<T> {
    return this.unwrap(this.http.put<ApiResponse<T>>(this.url(path), body, { params: toParams(query) }));
  }

  patch<T>(path: string, body: unknown, query?: object): Observable<T> {
    return this.unwrap(this.http.patch<ApiResponse<T>>(this.url(path), body, { params: toParams(query) }));
  }

  delete<T>(path: string, query?: object): Observable<T> {
    return this.unwrap(this.http.delete<ApiResponse<T>>(this.url(path), { params: toParams(query) }));
  }

  /** Fetches a file; the body is the file itself, not the usual envelope. */
  download(path: string): Observable<Blob> {
    return this.http.get(this.url(path), { responseType: 'blob' }).pipe(catchError((error: unknown) => throwError(() => toProblem(error))));
  }

  url(path: string): string {
    return this.config.apiBaseUrl + path;
  }

  private unwrap<T>(source: Observable<ApiResponse<T> | null>): Observable<T> {
    return source.pipe(
      map((response) => {
        if (response && response.success === false) {
          throw new ApiProblem(200, response.message, response.errors ?? [], response.traceId ?? null);
        }
        // 204 No Content has no body.
        return (response?.data ?? undefined) as T;
      }),
      catchError((error: unknown) => throwError(() => toProblem(error))),
    );
  }
}

export function toProblem(error: unknown): ApiProblem {
  if (error instanceof ApiProblem) {
    return error;
  }
  if (error instanceof HttpErrorResponse) {
    const body = error.error as Partial<ApiResponse<unknown>> & { title?: string; errors?: unknown } | null;
    if (error.status === 0) {
      return new ApiProblem(0, 'Cannot reach the server. Check your connection and try again.');
    }
    if (body && typeof body === 'object' && Array.isArray(body.errors)) {
      return new ApiProblem(error.status, body.message || defaultMessage(error.status), body.errors, body.traceId ?? null);
    }
    if (body && typeof body === 'object' && body.errors && typeof body.errors === 'object') {
      // ASP.NET validation problem details: { errors: { Field: [messages] } }
      const items = Object.entries(body.errors as unknown as Record<string, string[]>).flatMap(([field, messages]) =>
        messages.map((message) => ({ code: 'Validation', message, field })),
      );
      return new ApiProblem(error.status, body.title || 'One or more validation errors occurred.', items);
    }
    return new ApiProblem(error.status, defaultMessage(error.status));
  }
  return new ApiProblem(-1, error instanceof Error ? error.message : 'Something went wrong.');
}

function defaultMessage(status: number): string {
  switch (status) {
    case 400: return 'The request is not valid.';
    case 401: return 'Your session has ended. Please sign in again.';
    case 403: return 'You do not have permission to do that.';
    case 404: return 'The record was not found.';
    case 409: return 'The record was changed by someone else. Reload and try again.';
    case 429: return 'Too many requests. Please wait a moment and try again.';
    case 502: case 503: case 504: return 'The service is temporarily unavailable. Please try again shortly.';
    default: return 'Something went wrong. Please try again.';
  }
}

function toParams(query?: object): HttpParams | undefined {
  if (!query) {
    return undefined;
  }
  let params = new HttpParams();
  for (const [key, value] of Object.entries(query as Record<string, QueryValue>)) {
    if (value !== null && value !== undefined && value !== '') {
      params = params.set(key, String(value));
    }
  }
  return params;
}
