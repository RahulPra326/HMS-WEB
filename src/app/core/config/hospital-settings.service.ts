import { Injectable, computed, inject, signal } from '@angular/core';
import { IdentityClient } from '../../api/clients/identity.client';
import { HospitalSettingsDto } from '../../api/models/identity';
import { AppConfigService } from './app-config.service';

/** The hospital's name, address and tax number, kept on the server and shown in the header and on printed papers. */
@Injectable({ providedIn: 'root' })
export class HospitalSettingsService {
  private readonly client = inject(IdentityClient);
  private readonly fallback = inject(AppConfigService);
  private readonly current = signal<HospitalSettingsDto | null>(null);
  readonly settings = this.current.asReadonly();
  /** Until the settings arrive (or before sign-in) the name from config.json is used. */
  readonly name = computed(() => this.current()?.hospitalName ?? this.fallback.hospitalName);

  load(): void {
    this.client.getHospitalSettings().subscribe({ next: (s) => this.current.set(s), error: () => undefined });
  }

  set(settings: HospitalSettingsDto): void {
    this.current.set(settings);
  }
}
