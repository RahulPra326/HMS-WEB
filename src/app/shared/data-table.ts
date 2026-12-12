import { Component, TemplateRef, computed, contentChild, effect, input, signal, untracked } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Observable, Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PagedResult } from '../api/api-types';
import { DisplayType, StatusChip, formatValue } from './ui';

export interface Column<T> {
  key: string;
  label: string;
  type?: DisplayType;
  /** Value to show; defaults to row[key]. */
  value?: (row: T) => unknown;
  sortable?: boolean;
}

export interface ListQuery {
  pageNumber: number;
  pageSize: number;
  search?: string;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
}

/** Loader for a paged list, or for a short list the table pages itself. */
export type ListLoader<T> = (query: ListQuery) => Observable<PagedResult<T> | T[]>;

/**
 * Server-paged, sortable, searchable table used by every module. Row actions come from an
 * <ng-template #rowActions let-row> in the content; filters can be projected next to the search box.
 */
@Component({
  selector: 'app-data-table',
  imports: [MatTableModule, MatPaginatorModule, MatSortModule, MatFormFieldModule, MatInputModule, MatIconModule, MatProgressBarModule, NgTemplateOutlet, StatusChip],
  template: `
    <div class="table-toolbar">
      @if (searchable()) {
        <mat-form-field appearance="outline" class="search" subscriptSizing="dynamic">
          <mat-icon matPrefix>search</mat-icon>
          <mat-label>{{ searchPlaceholder() }}</mat-label>
          <input matInput (input)="search$.next($any($event.target).value)" autocomplete="off" />
        </mat-form-field>
      }
      <ng-content select="[filters]" />
    </div>
    @if (loading()) { <mat-progress-bar mode="indeterminate" /> }
    @if (error()) { <p class="table-error" role="alert">{{ error() }}</p> }
    <div class="table-scroll">
      <table mat-table [dataSource]="rows()" matSort (matSortChange)="onSort($event)">
        @for (col of columns(); track col.key) {
          <ng-container [matColumnDef]="col.key">
            <th mat-header-cell *matHeaderCellDef [mat-sort-header]="col.key" [disabled]="col.sortable === false">{{ col.label }}</th>
            <td mat-cell *matCellDef="let row">
              @if (col.type === 'status') {
                <app-status [value]="$any(cell(row, col))" />
              } @else {
                {{ display(row, col) }}
              }
            </td>
          </ng-container>
        }
        <ng-container matColumnDef="_actions">
          <th mat-header-cell *matHeaderCellDef></th>
          <td mat-cell *matCellDef="let row" class="row-actions" (click)="$event.stopPropagation()">
            @if (actions(); as tpl) { <ng-container *ngTemplateOutlet="tpl; context: { $implicit: row }" /> }
          </td>
        </ng-container>
        <tr mat-header-row *matHeaderRowDef="displayed(); sticky: true"></tr>
        <tr mat-row *matRowDef="let row; columns: displayed()" [class.clickable]="!!rowClick()" (click)="rowClick()?.(row)"></tr>
        <tr class="mat-row" *matNoDataRow>
          <td class="mat-cell empty" [attr.colspan]="displayed().length">{{ loading() ? 'Loading…' : emptyText() }}</td>
        </tr>
      </table>
    </div>
    <mat-paginator [length]="total()" [pageIndex]="pageIndex()" [pageSize]="pageSize()" [pageSizeOptions]="[10, 25, 50, 100]" (page)="onPage($event)" showFirstLastButtons />
  `,
})
export class DataTable<T> {
  readonly columns = input.required<Column<T>[]>();
  readonly load = input.required<ListLoader<T>>();
  readonly searchable = input(true);
  readonly searchPlaceholder = input('Search');
  readonly emptyText = input('No records found.');
  readonly rowClick = input<((row: T) => void) | undefined>();
  /** Change this value (e.g. a counter signal) to reload the current page. */
  readonly refresh = input<unknown>(0);

  protected readonly actions = contentChild<TemplateRef<unknown>>('rowActions');
  protected readonly rows = signal<T[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly pageIndex = signal(0);
  protected readonly pageSize = signal(25);
  private readonly search = signal('');
  private readonly sort = signal<Sort>({ active: '', direction: '' });
  protected readonly search$ = new Subject<string>();
  protected readonly displayed = computed(() => [...this.columns().map((c) => c.key), ...(this.actions() ? ['_actions'] : [])]);

  constructor() {
    this.search$.pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed()).subscribe((term) => {
      this.pageIndex.set(0);
      this.search.set(term.trim());
    });

    effect((onCleanup) => {
      this.refresh();
      const loader = this.load();
      const query: ListQuery = {
        pageNumber: this.pageIndex() + 1,
        pageSize: this.pageSize(),
        search: this.search() || undefined,
        sortBy: this.sort().direction ? this.sort().active : undefined,
        sortDirection: this.sort().direction || undefined,
      };
      untracked(() => {
        this.loading.set(true);
        this.error.set(null);
        const sub = loader(query).subscribe({
          next: (result) => {
            if (Array.isArray(result)) {
              this.total.set(result.length);
              const start = (query.pageNumber - 1) * query.pageSize;
              this.rows.set(result.slice(start, start + query.pageSize));
            } else {
              this.rows.set(result.items);
              this.total.set(result.totalCount);
            }
            this.loading.set(false);
          },
          error: (e: { message?: string }) => {
            this.rows.set([]);
            this.total.set(0);
            this.error.set(e?.message ?? 'Could not load the list.');
            this.loading.set(false);
          },
        });
        onCleanup(() => sub.unsubscribe());
      });
    });
  }

  protected onPage(event: PageEvent): void {
    this.pageSize.set(event.pageSize);
    this.pageIndex.set(event.pageIndex);
  }

  protected onSort(sort: Sort): void {
    this.pageIndex.set(0);
    this.sort.set(sort);
  }

  protected cell(row: T, col: Column<T>): unknown {
    return col.value ? col.value(row) : (row as Record<string, unknown>)[col.key];
  }

  protected display(row: T, col: Column<T>): string {
    return formatValue(this.cell(row, col), col.type);
  }
}
