import { DestroyRef, Injectable, effect, inject } from '@angular/core';
import { AuthService } from './auth.service';
import { AppConfigService } from '../config/app-config.service';

/**
 * Signs the user out after a period without keyboard, mouse or touch activity. Shared ward and
 * reception computers must not stay signed in with patient records on screen.
 */
@Injectable({ providedIn: 'root' })
export class IdleService {
  private readonly auth = inject(AuthService);
  private readonly config = inject(AppConfigService);
  private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly events = ['mousedown', 'keydown', 'touchstart', 'wheel'] as const;
  private readonly reset = () => this.arm();

  constructor() {
    effect(() => (this.auth.isAuthenticated() ? this.start() : this.stop()));
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  private start(): void {
    this.events.forEach((e) => window.addEventListener(e, this.reset, { passive: true }));
    this.arm();
  }

  private stop(): void {
    this.events.forEach((e) => window.removeEventListener(e, this.reset));
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private arm(): void {
    if (this.timer) {
      clearTimeout(this.timer);
    }
    this.timer = setTimeout(() => this.auth.logout('idle'), this.config.idleTimeoutMinutes * 60_000);
  }
}
