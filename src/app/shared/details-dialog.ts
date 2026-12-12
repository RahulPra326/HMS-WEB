import { Component, Injectable, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Observable } from 'rxjs';
import { DisplayType, StatusChip, formatValue } from './ui';

export interface DetailField<T> {
  label: string;
  key?: keyof T & string;
  value?: (row: T) => unknown;
  type?: DisplayType;
}

export interface DetailTable<T> {
  title: string;
  columns: { label: string; key: string; type?: DisplayType }[];
  load: (record: T) => Observable<unknown[]>;
  /** Opens one row (e.g. a fresh GET of that line). */
  open?: (row: any) => void;
}

export interface DetailsDialogData<T> {
  title: string;
  /** Loads the record fresh from the server (GET .../{id}). */
  load: () => Observable<T>;
  fields: DetailField<T>[];
  /** Optional child rows loaded after the record (lines, items...). */
  table?: DetailTable<T>;
}

/** Read-only record view that fetches the latest copy from the API, with optional child rows. */
@Component({
  selector: 'app-details-dialog',
  imports: [MatDialogModule, MatButtonModule, MatProgressBarModule, StatusChip],
  template: `
    <h2 mat-dialog-title>{{ data.title }}</h2>
    <mat-dialog-content>
      @if (loading()) { <mat-progress-bar mode="indeterminate" /> }
      @if (error()) { <p class="form-error" role="alert">{{ error() }}</p> }
      @if (record(); as r) {
        <dl class="details compact">
          @for (f of data.fields; track f.label) {
            <dt>{{ f.label }}</dt>
            <dd>
              @if (f.type === 'status') { <app-status [value]="$any(raw(r, f))" /> } @else { {{ show(r, f) }} }
            </dd>
          }
        </dl>
        @if (data.table; as t) {
          <h3 class="section-title">{{ t.title }}</h3>
          <div class="table-scroll">
            <table class="simple-table">
              <thead><tr>@for (c of t.columns; track c.key) { <th [class.num]="c.type === 'money' || c.type === 'number'">{{ c.label }}</th> }</tr></thead>
              <tbody>
                @for (row of rows(); track $index) {
                  <tr [class.clickable]="!!t.open" (click)="t.open?.(row)">@for (c of t.columns; track c.key) {
                    <td [class.num]="c.type === 'money' || c.type === 'number'">
                      @if (c.type === 'status') { <app-status [value]="$any(cell(row, c.key))" /> } @else { {{ fmt(cell(row, c.key), c.type) }} }
                    </td>
                  }</tr>
                } @empty { <tr><td class="empty" [attr.colspan]="t.columns.length">Nothing here.</td></tr> }
              </tbody>
            </table>
          </div>
        }
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="print()">Print</button>
      <button mat-flat-button mat-dialog-close>Close</button>
    </mat-dialog-actions>
  `,
})
export class DetailsDialog<T> {
  protected readonly data = inject<DetailsDialogData<T>>(MAT_DIALOG_DATA);
  protected readonly record = signal<T | null>(null);
  protected readonly rows = signal<unknown[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  constructor() {
    this.data.load().subscribe({
      next: (r) => {
        this.record.set(r);
        if (this.data.table) {
          this.data.table.load(r).subscribe({
            next: (rows) => { this.rows.set(rows); this.loading.set(false); },
            error: (e: { message?: string }) => { this.error.set(e?.message ?? 'Could not load the rows.'); this.loading.set(false); },
          });
        } else {
          this.loading.set(false);
        }
      },
      error: (e: { message?: string }) => { this.error.set(e?.message ?? 'Could not load the record.'); this.loading.set(false); },
    });
  }

  protected raw(r: T, f: DetailField<T>): unknown {
    return f.value ? f.value(r) : f.key ? (r as Record<string, unknown>)[f.key] : null;
  }

  protected show(r: T, f: DetailField<T>): string {
    return formatValue(this.raw(r, f), f.type);
  }

  protected cell(row: unknown, key: string): unknown {
    return (row as Record<string, unknown>)[key];
  }

  protected fmt(v: unknown, type?: DisplayType): string {
    return formatValue(v, type);
  }

  protected print(): void {
    window.print();
  }
}

@Injectable({ providedIn: 'root' })
export class DetailsDialogService {
  private readonly dialog = inject(MatDialog);

  open<T>(data: DetailsDialogData<T>, width = '760px'): void {
    this.dialog.open(DetailsDialog<T>, { data, width, maxWidth: '96vw' });
  }
}
