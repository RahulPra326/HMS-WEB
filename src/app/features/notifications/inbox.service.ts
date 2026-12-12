import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { NotificationClient } from '../../api/clients/notification.client';
import { InboxItemDto } from '../../api/models/notification';
import { AuthService } from '../../core/auth/auth.service';

/** The signed-in user's in-app messages, polled every minute for the toolbar badge. */
@Injectable({ providedIn: 'root' })
export class InboxService {
  private readonly client = inject(NotificationClient);
  private readonly auth = inject(AuthService);
  private timer: ReturnType<typeof setInterval> | null = null;

  readonly items = signal<InboxItemDto[]>([]);
  readonly unread = signal(0);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  start(): void {
    if (this.timer) return;
    this.reload();
    this.timer = setInterval(() => this.auth.isAuthenticated() ? this.reload() : this.stop(), 60_000);
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  reload(): void {
    this.client.getMyNotifications({ pageSize: 50 }).subscribe({
      next: (page) => {
        this.items.set(page.items);
        this.unread.set(page.items.filter((i) => !i.readAt).length);
      },
      error: () => undefined,
    });
  }

  markRead(id: string): void {
    this.client.markNotificationRead(id).subscribe(() => this.reload());
  }
}
