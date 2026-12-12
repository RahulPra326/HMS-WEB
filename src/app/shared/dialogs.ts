import { Component, Injectable, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { EMPTY, Observable, filter, map, switchMap, catchError, tap } from 'rxjs';
import { NotifyService } from './notify.service';

export interface ConfirmData {
  title: string;
  message: string;
  confirmText?: string;
  danger?: boolean;
  /** Ask for a reason (cancel, refund, discharge override...). The dialog returns it. */
  reasonLabel?: string;
}

@Component({
  selector: 'app-confirm-dialog',
  imports: [MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, ReactiveFormsModule],
  template: `
    <h2 mat-dialog-title>{{ data.title }}</h2>
    <mat-dialog-content>
      <p>{{ data.message }}</p>
      @if (data.reasonLabel) {
        <mat-form-field class="full-width">
          <mat-label>{{ data.reasonLabel }}</mat-label>
          <textarea matInput [formControl]="reason" rows="3" maxlength="500" cdkFocusInitial></textarea>
          @if (reason.hasError('required')) { <mat-error>Required</mat-error> }
        </mat-form-field>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Back</button>
      <button mat-flat-button [class.danger]="data.danger" (click)="confirm()">{{ data.confirmText ?? 'Confirm' }}</button>
    </mat-dialog-actions>
  `,
})
export class ConfirmDialog {
  protected readonly data = inject<ConfirmData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<ConfirmDialog, string | true>);
  protected readonly reason = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(500)] });

  confirm(): void {
    if (this.data.reasonLabel) {
      this.reason.markAsTouched();
      if (this.reason.invalid) {
        return;
      }
      this.ref.close(this.reason.value.trim());
      return;
    }
    this.ref.close(true);
  }
}

@Injectable({ providedIn: 'root' })
export class DialogService {
  private readonly dialog = inject(MatDialog);
  private readonly notify = inject(NotifyService);

  /**
   * Asks "Delete <what>?", runs the delete, and reports the result. Emits once when the record
   * is gone; nothing when cancelled or when the server refuses (the reason is shown).
   */
  delete(what: string, request: () => Observable<unknown>, message = 'This cannot be undone.'): Observable<void> {
    return this.confirm({ title: `Delete ${what}?`, message, confirmText: 'Delete', danger: true }).pipe(
      filter(Boolean),
      switchMap(() => request().pipe(
        tap(() => this.notify.success(`Deleted ${what}.`)),
        map(() => undefined),
        catchError((e: { message?: string }) => { this.notify.error(e?.message ?? `Could not delete ${what}.`); return EMPTY; }),
      )),
    );
  }

  /** Emits true when confirmed, nothing otherwise. */
  confirm(data: ConfirmData): Observable<boolean> {
    return this.dialog.open(ConfirmDialog, { data, width: '440px' }).afterClosed().pipe(map((r) => r === true));
  }

  /** Emits the entered reason, or undefined when cancelled. */
  reason(data: ConfirmData & { reasonLabel: string }): Observable<string | undefined> {
    return this.dialog.open(ConfirmDialog, { data, width: '480px' }).afterClosed().pipe(map((r) => (typeof r === 'string' ? r : undefined)));
  }
}
