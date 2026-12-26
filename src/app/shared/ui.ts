import { Component, Directive, TemplateRef, ViewContainerRef, computed, effect, inject, input } from '@angular/core';
import { CurrencyPipe, DatePipe, registerLocaleData } from '@angular/common';
import localeEnIn from '@angular/common/locales/en-IN';
import { AuthService } from '../core/auth/auth.service';

/** Page title row with optional action buttons projected on the right. */
@Component({
  selector: 'app-page-header',
  template: `
    <header class="page-header">
      <div>
        <h1>{{ title() }}</h1>
        @if (subtitle()) { <p class="subtitle">{{ subtitle() }}</p> }
      </div>
      <div class="actions"><ng-content /></div>
    </header>
  `,
})
export class PageHeader {
  readonly title = input.required<string>();
  readonly subtitle = input<string | null | undefined>();
}

const STATUS_TONES: Record<string, string> = {
  active: 'ok', available: 'ok', completed: 'ok', paid: 'ok', approved: 'ok', sent: 'ok', checkedin: 'ok', discharged: 'ok', received: 'ok', dispensed: 'ok', working: 'ok', normal: 'ok', confirmed: 'ok', healthy: 'ok',
  booked: 'info', scheduled: 'info', waiting: 'info', inprogress: 'info', admitted: 'info', submitted: 'info', samplecollected: 'info', partiallypaid: 'info', partiallyreceived: 'info', pending: 'info', queued: 'info', reserved: 'info', draft: 'muted', occupied: 'info',
  ordered: 'info', issued: 'info', requested: 'info', inconsultation: 'info', inuse: 'info', undermaintenance: 'warn', needsfollowup: 'warn', duesoon: 'warn', outofservice: 'bad', retired: 'muted',
  dischargeinitiated: 'warn', cleaning: 'warn', maintenance: 'warn', low: 'warn', high: 'warn', abnormal: 'warn', unpaid: 'warn', overdue: 'warn', urgent: 'warn', degraded: 'warn', retrying: 'warn',
  cancelled: 'bad', noshow: 'bad', rejected: 'bad', failed: 'bad', critical: 'bad', expired: 'bad', inactive: 'muted', unhealthy: 'bad', lockedout: 'bad',
};

/** Coloured status label; the colour comes from the status text so every module looks the same. */
@Component({
  selector: 'app-status',
  template: `<span class="status-chip" [attr.data-tone]="tone()">{{ label() }}</span>`,
})
export class StatusChip {
  readonly value = input<string | null | undefined>();
  protected readonly label = computed(() => (this.value() ?? '-').replace(/([a-z])([A-Z])/g, '$1 $2'));
  protected readonly tone = computed(() => STATUS_TONES[(this.value() ?? '').toLowerCase().replace(/[^a-z]/g, '')] ?? 'muted');
}

/**
 * Renders its content only when the user holds one of the permissions:
 * <button *appCan="P.patients.write">. The API still enforces every permission.
 */
@Directive({ selector: '[appCan]' })
export class CanDirective {
  private readonly auth = inject(AuthService);
  private readonly template = inject(TemplateRef<unknown>);
  private readonly view = inject(ViewContainerRef);
  readonly appCan = input.required<string | readonly string[]>();
  private shown = false;

  constructor() {
    effect(() => {
      const needed = this.appCan();
      const allowed = this.auth.hasAny(typeof needed === 'string' ? [needed] : needed);
      if (allowed && !this.shown) {
        this.view.createEmbeddedView(this.template);
        this.shown = true;
      } else if (!allowed && this.shown) {
        this.view.clear();
        this.shown = false;
      }
    });
  }
}

/** Formats a value for display according to a column/field type. */
export type DisplayType = 'text' | 'date' | 'datetime' | 'time' | 'money' | 'number' | 'bool' | 'status';

registerLocaleData(localeEnIn, 'en-IN');
const datePipe = new DatePipe('en-IN');
const currencyPipe = new CurrencyPipe('en-IN');

export function formatValue(value: unknown, type: DisplayType = 'text', currency = 'INR'): string {
  if (value === null || value === undefined || value === '') {
    return '-';
  }
  switch (type) {
    case 'date': return datePipe.transform(value as string, 'dd MMM yyyy') ?? '-';
    case 'datetime': return datePipe.transform(value as string, 'dd MMM yyyy, HH:mm') ?? '-';
    case 'time': return String(value).slice(0, 5);
    case 'money': return currencyPipe.transform(value as number, currency, 'symbol', '1.2-2') ?? '-';
    case 'number': return Number(value).toLocaleString('en-IN');
    case 'bool': return value ? 'Yes' : 'No';
    default: return String(value);
  }
}

/** Today's date as yyyy-MM-dd in the browser's time zone (the hospital's local date). */
export function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function addDays(date: string, days: number): string {
  const d = new Date(date + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
