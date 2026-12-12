import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark' | 'system';

const KEY = 'hms.theme';
const SIDEBAR_KEY = 'hms.sidebar.collapsed';

/** Light / dark / system colour mode and the collapsed sidebar, remembered in localStorage. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly doc = inject(DOCUMENT);
  readonly mode = signal<ThemeMode>(this.read(KEY, 'system') as ThemeMode);
  readonly sidebarCollapsed = signal(this.read(SIDEBAR_KEY, 'false') === 'true');

  constructor() {
    effect(() => {
      const mode = this.mode();
      this.doc.documentElement.style.colorScheme = mode === 'system' ? 'light dark' : mode;
      this.write(KEY, mode);
    });
    effect(() => this.write(SIDEBAR_KEY, String(this.sidebarCollapsed())));
  }

  /** light -> dark -> system -> light */
  cycle(): void {
    this.mode.update((m) => (m === 'light' ? 'dark' : m === 'dark' ? 'system' : 'light'));
  }

  icon(): string {
    return { light: 'light_mode', dark: 'dark_mode', system: 'brightness_auto' }[this.mode()];
  }

  private read(key: string, fallback: string): string {
    try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
  }

  private write(key: string, value: string): void {
    try { localStorage.setItem(key, value); } catch { /* private mode */ }
  }
}

/** Two-letter initials for an avatar. */
export function initials(name: string | null | undefined): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return ((parts[0][0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}
