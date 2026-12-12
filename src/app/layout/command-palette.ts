import { Component, ElementRef, computed, inject, signal, viewChild, AfterViewInit } from '@angular/core';
import { Router } from '@angular/router';
import { MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Subject, catchError, debounceTime, distinctUntilChanged, of, switchMap } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../core/auth/auth.service';
import { P } from '../core/auth/permissions';
import { NAVIGATION } from '../core/navigation';
import { PatientClient } from '../api/clients/patient.client';

interface PaletteItem { group: string; label: string; icon: string; route: string; hint?: string }

/** Ctrl+K quick jump: pages from the menu, plus a live patient search for staff who can read patients. */
@Component({
  selector: 'app-command-palette',
  imports: [MatIconModule],
  template: `
    <div class="palette-input">
      <mat-icon>search</mat-icon>
      <input #box placeholder="Jump to a page or find a patient by name, number or phone" [value]="term()"
             (input)="onInput($any($event.target).value)" (keydown)="onKey($event)" aria-label="Search" autocomplete="off" />
      <kbd>Esc</kbd>
    </div>
    <div class="palette-list" role="listbox">
      @for (item of items(); track item.route; let i = $index) {
        @if (i === 0 || items()[i - 1].group !== item.group) { <div class="palette-group">{{ item.group }}</div> }
        <button class="palette-item" role="option" [class.selected]="i === active()" [attr.aria-selected]="i === active()"
                (mouseenter)="active.set(i)" (click)="go(item)">
          <mat-icon>{{ item.icon }}</mat-icon>{{ item.label }}
          @if (item.hint) { <small>{{ item.hint }}</small> }
        </button>
      } @empty {
        <p class="empty">{{ searching() ? 'Searching…' : 'Nothing matches.' }}</p>
      }
    </div>
    <div class="palette-foot"><span><kbd>↑</kbd> <kbd>↓</kbd> to move</span><span><kbd>Enter</kbd> to open</span></div>
  `,
})
export class CommandPalette implements AfterViewInit {
  private readonly ref = inject(MatDialogRef<CommandPalette>);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly patients = inject(PatientClient);
  private readonly box = viewChild.required<ElementRef<HTMLInputElement>>('box');

  protected readonly term = signal('');
  protected readonly active = signal(0);
  protected readonly searching = signal(false);
  private readonly patientHits = signal<PaletteItem[]>([]);
  private readonly search$ = new Subject<string>();

  private readonly pages: PaletteItem[] = NAVIGATION.flatMap((g) =>
    g.items
      .filter((i) => (this.auth.isPatient() ? !i.staffOnly : !i.patientOnly) && this.auth.hasAny(i.permissions))
      .map((i) => ({ group: 'Pages', label: i.label, icon: i.icon, route: i.route, hint: g.label })),
  ).concat([{ group: 'Pages', label: 'My account and security', icon: 'security', route: '/account', hint: 'Account' }]);

  protected readonly items = computed(() => {
    const t = this.term().trim().toLowerCase();
    const pages = t ? this.pages.filter((p) => p.label.toLowerCase().includes(t) || (p.hint ?? '').toLowerCase().includes(t)) : this.pages;
    return [...pages, ...this.patientHits()];
  });

  constructor() {
    const canSearch = !this.auth.isPatient() && this.auth.hasPermission(P.patients.read);
    this.search$.pipe(
      debounceTime(250),
      distinctUntilChanged(),
      switchMap((t) => {
        if (!canSearch || t.trim().length < 2) { this.searching.set(false); return of(null); }
        this.searching.set(true);
        return this.patients.listPatients({ search: t.trim(), pageSize: 6 }).pipe(catchError(() => of(null)));
      }),
      takeUntilDestroyed(),
    ).subscribe((r) => {
      this.searching.set(false);
      this.patientHits.set((r?.items ?? []).map((p) => ({ group: 'Patients', label: p.fullName, icon: 'person', route: `/patients/${p.id}`, hint: `${p.patientNumber} · ${p.phone}` })));
    });
  }

  ngAfterViewInit(): void {
    this.box().nativeElement.focus();
  }

  protected onInput(value: string): void {
    this.term.set(value);
    this.active.set(0);
    this.search$.next(value);
  }

  protected onKey(e: KeyboardEvent): void {
    const n = this.items().length;
    if (e.key === 'ArrowDown') { e.preventDefault(); this.active.update((i) => (n ? (i + 1) % n : 0)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); this.active.update((i) => (n ? (i - 1 + n) % n : 0)); }
    else if (e.key === 'Enter') { const item = this.items()[this.active()]; if (item) this.go(item); }
  }

  protected go(item: PaletteItem): void {
    this.ref.close();
    this.router.navigateByUrl(item.route);
  }
}
