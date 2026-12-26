import { Component, Injectable, OnInit, inject, signal } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Observable, Subject, debounceTime, distinctUntilChanged, filter, map, of, switchMap, catchError } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiProblem } from '../api/api-types';

export interface Option {
  value: string | number | boolean;
  label: string;
}

export interface Field {
  key: string;
  label: string;
  type?: 'text' | 'textarea' | 'number' | 'money' | 'date' | 'time' | 'email' | 'tel' | 'password' | 'select' | 'multiselect' | 'checkbox' | 'lookup' | 'file';
  required?: boolean;
  options?: readonly (string | Option)[];
  /** For 'lookup': search the server and return options; the label of the current value goes in lookupLabel. */
  lookup?: (term: string) => Observable<Option[]>;
  lookupLabel?: string;
  min?: number;
  max?: number;
  maxLength?: number;
  pattern?: RegExp;
  hint?: string;
  /** For 'file': accepted types, e.g. ".pdf,.png". The value is the chosen File. */
  accept?: string;
  maxFileBytes?: number;
  /** Full row width (default for textarea). */
  wide?: boolean;
  /** Not sent to the server, not shown: kept from the original record (e.g. rowVersion). */
  hidden?: boolean;
  disabled?: boolean;
}

export interface FormDialogData<TResult> {
  title: string;
  fields: Field[];
  value?: Record<string, unknown>;
  submitText?: string;
  /** Called with the form value; the dialog closes with the result when it succeeds. */
  submit: (value: Record<string, unknown>) => Observable<TResult>;
}

@Component({
  selector: 'app-form-dialog',
  imports: [MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatCheckboxModule, MatAutocompleteModule, MatProgressBarModule, ReactiveFormsModule],
  template: `
    <h2 mat-dialog-title>{{ data.title }}</h2>
    <form [formGroup]="form" (ngSubmit)="save()" novalidate>
      <mat-dialog-content>
        @if (saving()) { <mat-progress-bar mode="indeterminate" /> }
        @if (error()) { <p class="form-error" role="alert">{{ error() }}</p> }
        <div class="form-grid">
          @for (f of visibleFields; track f.key) {
            @switch (f.type) {
              @case ('checkbox') {
                <mat-checkbox [formControlName]="f.key" class="grid-checkbox">{{ f.label }}</mat-checkbox>
              }
              @case ('select') {
                <mat-form-field [class.wide]="f.wide">
                  <mat-label>{{ f.label }}</mat-label>
                  <mat-select [formControlName]="f.key">
                    @if (!f.required) { <mat-option [value]="null">-</mat-option> }
                    @for (o of options(f); track o.value) { <mat-option [value]="o.value">{{ o.label }}</mat-option> }
                  </mat-select>
                  @if (f.hint) { <mat-hint>{{ f.hint }}</mat-hint> }
                  <mat-error>{{ errorFor(f) }}</mat-error>
                </mat-form-field>
              }
              @case ('multiselect') {
                <mat-form-field [class.wide]="f.wide">
                  <mat-label>{{ f.label }}</mat-label>
                  <mat-select [formControlName]="f.key" multiple>
                    @for (o of options(f); track o.value) { <mat-option [value]="o.value">{{ o.label }}</mat-option> }
                  </mat-select>
                  <mat-error>{{ errorFor(f) }}</mat-error>
                </mat-form-field>
              }
              @case ('lookup') {
                <mat-form-field [class.wide]="f.wide">
                  <mat-label>{{ f.label }}</mat-label>
                  <input matInput [matAutocomplete]="auto" [value]="lookupText[f.key] ?? ''" (input)="lookupInput(f, $any($event.target).value)" autocomplete="off" />
                  <mat-autocomplete #auto="matAutocomplete" (optionSelected)="pick(f, $event.option.value)">
                    @for (o of lookupResults()[f.key] ?? []; track o.value) { <mat-option [value]="o">{{ o.label }}</mat-option> }
                  </mat-autocomplete>
                  <mat-hint>{{ f.hint ?? 'Type to search' }}</mat-hint>
                  @if (form.controls[f.key].touched && form.controls[f.key].invalid) { <mat-error>{{ errorFor(f) }}</mat-error> }
                </mat-form-field>
              }
              @case ('file') {
                <div class="wide file-field">
                  <button mat-stroked-button type="button" (click)="file.click()">{{ f.label }}</button>
                  <span>{{ fileName(f) || f.hint }}</span>
                  <input #file type="file" hidden [accept]="f.accept ?? ''" (change)="pickFile(f, file.files?.[0] ?? null)" />
                  @if (form.controls[f.key].touched && form.controls[f.key].invalid) { <p class="form-error" role="alert">{{ errorFor(f) }}</p> }
                </div>
              }
              @case ('textarea') {
                <mat-form-field class="wide">
                  <mat-label>{{ f.label }}</mat-label>
                  <textarea matInput [formControlName]="f.key" rows="3" [attr.maxlength]="f.maxLength ?? null"></textarea>
                  @if (f.hint) { <mat-hint>{{ f.hint }}</mat-hint> }
                  <mat-error>{{ errorFor(f) }}</mat-error>
                </mat-form-field>
              }
              @default {
                <mat-form-field [class.wide]="f.wide">
                  <mat-label>{{ f.label }}</mat-label>
                  <input matInput [formControlName]="f.key" [type]="inputType(f)" [attr.min]="f.min ?? null" [attr.max]="f.max ?? null"
                         [attr.step]="f.type === 'money' ? '0.01' : null" [attr.maxlength]="f.maxLength ?? null"
                         [autocomplete]="f.type === 'password' ? 'new-password' : 'off'" />
                  @if (f.hint) { <mat-hint>{{ f.hint }}</mat-hint> }
                  <mat-error>{{ errorFor(f) }}</mat-error>
                </mat-form-field>
              }
            }
          }
        </div>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>Cancel</button>
        <button mat-flat-button type="submit" [disabled]="saving()">{{ data.submitText ?? 'Save' }}</button>
      </mat-dialog-actions>
    </form>
  `,
})
export class FormDialog implements OnInit {
  protected readonly data = inject<FormDialogData<unknown>>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<FormDialog>);
  protected readonly form = new FormGroup<Record<string, AbstractControl>>({});
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly serverErrors = signal<Record<string, string>>({});
  protected readonly lookupResults = signal<Record<string, Option[]>>({});
  protected readonly lookupText: Record<string, string> = {};
  protected visibleFields: Field[] = [];
  private readonly lookupTerms = new Subject<{ field: Field; term: string }>();

  constructor() {
    this.lookupTerms.pipe(
      debounceTime(250),
      distinctUntilChanged((a, b) => a.field.key === b.field.key && a.term === b.term),
      filter(({ term }) => term.trim().length >= 2),
      switchMap(({ field, term }) => (field.lookup ? field.lookup(term.trim()) : of([])).pipe(
        catchError(() => of([] as Option[])),
        map((options) => ({ key: field.key, options })),
      )),
      takeUntilDestroyed(),
    ).subscribe(({ key, options }) => this.lookupResults.update((r) => ({ ...r, [key]: options })));
  }

  ngOnInit(): void {
    const value = this.data.value ?? {};
    for (const f of this.data.fields) {
      const validators: ValidatorFn[] = [];
      if (f.required) validators.push(f.type === 'checkbox' ? Validators.requiredTrue : Validators.required);
      if (f.min !== undefined) validators.push(Validators.min(f.min));
      if (f.max !== undefined) validators.push(Validators.max(f.max));
      if (f.maxLength) validators.push(Validators.maxLength(f.maxLength));
      if (f.pattern) validators.push(Validators.pattern(f.pattern));
      if (f.type === 'email') validators.push(Validators.email);
      let initial = value[f.key] ?? (f.type === 'checkbox' ? false : f.type === 'multiselect' ? [] : null);
      if (f.type === 'time' && typeof initial === 'string') initial = initial.slice(0, 5);
      this.form.addControl(f.key, new FormControl({ value: initial, disabled: !!f.disabled }, validators));
      if (f.type === 'lookup' && f.lookupLabel) this.lookupText[f.key] = f.lookupLabel;
    }
    this.visibleFields = this.data.fields.filter((f) => !f.hidden);
    // Server validation messages disappear as soon as the user edits the field.
    for (const [key, control] of Object.entries(this.form.controls)) {
      control.valueChanges.subscribe(() => {
        if (this.serverErrors()[key]) {
          this.serverErrors.update((e) => { const { [key]: _, ...rest } = e; return rest; });
          control.setErrors(null);
          control.updateValueAndValidity({ emitEvent: false });
        }
      });
    }
  }

  protected options(f: Field): Option[] {
    return (f.options ?? []).map((o) => (typeof o === 'string' ? { value: o, label: o.replace(/([a-z])([A-Z])/g, '$1 $2') } : o));
  }

  protected inputType(f: Field): string {
    switch (f.type) {
      case 'number': case 'money': return 'number';
      case 'date': return 'date';
      case 'time': return 'time';
      case 'email': return 'email';
      case 'tel': return 'tel';
      case 'password': return 'password';
      default: return 'text';
    }
  }

  protected lookupInput(f: Field, term: string): void {
    this.lookupText[f.key] = term;
    this.form.controls[f.key].setValue(null);
    this.form.controls[f.key].markAsTouched();
    this.lookupTerms.next({ field: f, term });
  }

  protected pick(f: Field, option: Option): void {
    this.lookupText[f.key] = option.label;
    this.form.controls[f.key].setValue(option.value);
  }

  protected pickFile(f: Field, file: File | null): void {
    const control = this.form.controls[f.key];
    control.setValue(file);
    control.markAsTouched();
    if (file && f.maxFileBytes && file.size > f.maxFileBytes) control.setErrors({ fileSize: true });
  }

  protected fileName(f: Field): string {
    return (this.form.controls[f.key].value as File | null)?.name ?? '';
  }

  protected errorFor(f: Field): string {
    const c = this.form.controls[f.key];
    const server = this.serverErrors()[f.key];
    if (server) return server;
    if (c.hasError('fileSize')) return `The file is larger than ${Math.round((f.maxFileBytes ?? 0) / 1024 / 1024)} MB`;
    if (c.hasError('required')) return f.type === 'file' ? 'Choose a file' : f.type === 'lookup' ? 'Pick a value from the list' : 'Required';
    if (c.hasError('min')) return `Must be at least ${f.min}`;
    if (c.hasError('max')) return `Must be at most ${f.max}`;
    if (c.hasError('maxlength')) return `At most ${f.maxLength} characters`;
    if (c.hasError('email')) return 'Enter a valid email address';
    if (c.hasError('pattern')) return 'Invalid format';
    return '';
  }

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }
    const raw = { ...(this.data.value ?? {}), ...this.form.getRawValue() } as Record<string, unknown>;
    for (const f of this.data.fields) {
      const v = raw[f.key];
      if (typeof v === 'string') {
        const trimmed = v.trim();
        raw[f.key] = trimmed === '' ? null : trimmed;
      }
      if ((f.type === 'number' || f.type === 'money') && v !== null && v !== '' && v !== undefined) raw[f.key] = Number(v);
      if (f.type === 'time' && typeof raw[f.key] === 'string' && (raw[f.key] as string).length === 5) raw[f.key] = `${raw[f.key]}:00`;
      // The chosen option's text, for screens that need the name as well as the id.
      if (f.type === 'lookup') raw[`${f.key}Label`] = this.lookupText[f.key] ?? null;
    }
    this.saving.set(true);
    this.error.set(null);
    this.data.submit(raw).subscribe({
      next: (result) => this.ref.close(result ?? true),
      error: (e: unknown) => {
        this.saving.set(false);
        const problem = e instanceof ApiProblem ? e : null;
        const fieldErrors = problem?.fieldErrors() ?? {};
        const known = Object.keys(fieldErrors).filter((k) => this.form.controls[k]);
        this.serverErrors.set(fieldErrors);
        known.forEach((k) => this.form.controls[k].setErrors({ server: true }));
        this.error.set(known.length && known.length === Object.keys(fieldErrors).length ? 'Please correct the highlighted fields.' : (problem?.message ?? 'Could not save.'));
      },
    });
  }
}

@Injectable({ providedIn: 'root' })
export class FormDialogService {
  private readonly dialog = inject(MatDialog);

  /** Opens the form; emits the submit result once saved, nothing when cancelled. */
  open<TResult>(data: FormDialogData<TResult>, width = '720px'): Observable<TResult> {
    return this.dialog
      .open<FormDialog, FormDialogData<TResult>, TResult>(FormDialog, { data, width, maxWidth: '96vw', autoFocus: 'first-tabbable' })
      .afterClosed()
      .pipe(filter((r): r is TResult => r !== undefined && r !== null));
  }
}
