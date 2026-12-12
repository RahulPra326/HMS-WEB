import { HttpBackend, HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface AppConfig {
  /** Gateway origin, e.g. https://hms-api.example.org. Empty = same origin (dev proxy or IIS rewrite). */
  apiBaseUrl: string;
  hospitalName: string;
  /** Sign the user out after this many minutes without activity. */
  idleTimeoutMinutes: number;
}

const DEFAULTS: AppConfig = { apiBaseUrl: '', hospitalName: 'Hospital Management System', idleTimeoutMinutes: 30 };

/**
 * Runtime settings read from /config.json at start-up, so one build can be deployed to every
 * environment (Docker, IIS) by changing that file only.
 */
@Injectable({ providedIn: 'root' })
export class AppConfigService {
  // HttpBackend skips the interceptors: no token is needed (or available) yet.
  private readonly http = new HttpClient(inject(HttpBackend));
  private config: AppConfig = DEFAULTS;

  async load(): Promise<void> {
    try {
      const loaded = await firstValueFrom(this.http.get<Partial<AppConfig>>('config.json', { headers: { 'Cache-Control': 'no-cache' } }));
      this.config = { ...DEFAULTS, ...loaded, apiBaseUrl: (loaded.apiBaseUrl ?? '').replace(/\/+$/, '') };
    } catch {
      this.config = DEFAULTS;
    }
  }

  get apiBaseUrl(): string { return this.config.apiBaseUrl; }
  get hospitalName(): string { return this.config.hospitalName; }
  get idleTimeoutMinutes(): number { return this.config.idleTimeoutMinutes; }
}
