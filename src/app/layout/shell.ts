import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { BreakpointObserver } from '@angular/cdk/layout';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatBadgeModule } from '@angular/material/badge';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog } from '@angular/material/dialog';
import { filter, map } from 'rxjs';
import { AuthService } from '../core/auth/auth.service';
import { HospitalSettingsService } from '../core/config/hospital-settings.service';
import { NAVIGATION } from '../core/navigation';
import { ThemeService, initials } from '../core/theme.service';
import { InboxService } from '../features/notifications/inbox.service';
import { CommandPalette } from './command-palette';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatSidenavModule, MatToolbarModule, MatIconModule, MatButtonModule, MatMenuModule, MatBadgeModule, MatTooltipModule],
  template: `
    <mat-sidenav-container class="shell">
      <mat-sidenav #nav [mode]="isHandset() ? 'over' : 'side'" [opened]="!isHandset()" class="shell-nav" [class.collapsed]="collapsed()">
        <a class="brand" routerLink="/">
          <span class="brand-logo"><mat-icon>local_hospital</mat-icon></span>
          <span class="brand-text"><strong>{{ hospital.name() }}</strong><small>{{ auth.isPatient() ? 'Patient portal' : 'Hospital workspace' }}</small></span>
        </a>
        <nav class="nav-scroll" aria-label="Main">
          @for (group of menu(); track group.label) {
            <h3 class="nav-group">{{ group.label }}</h3>
            @for (item of group.items; track item.route) {
              <a class="nav-link" [routerLink]="item.route" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: exactRoutes.has(item.route) }"
                 [matTooltip]="collapsed() ? item.label : ''" matTooltipPosition="right" (click)="isHandset() && nav.close()">
                <mat-icon>{{ item.icon }}</mat-icon><span>{{ item.label }}</span>
              </a>
            }
          }
        </nav>
        <div class="nav-footer">
          <a class="nav-user" routerLink="/account" [matTooltip]="collapsed() ? (auth.user()?.fullName ?? '') : ''" matTooltipPosition="right">
            <span class="avatar">{{ userInitials() }}</span>
            <span class="nav-user-text"><strong>{{ auth.user()?.fullName }}</strong><small>{{ roleText() }}</small></span>
          </a>
          @if (!isHandset()) {
            <button mat-icon-button class="collapse-btn" (click)="theme.sidebarCollapsed.set(!collapsed())" [attr.aria-label]="collapsed() ? 'Expand menu' : 'Collapse menu'">
              <mat-icon>{{ collapsed() ? 'keyboard_double_arrow_right' : 'keyboard_double_arrow_left' }}</mat-icon>
            </button>
          }
        </div>
      </mat-sidenav>
      <mat-sidenav-content>
        <mat-toolbar class="shell-toolbar">
          @if (isHandset()) { <button mat-icon-button (click)="nav.toggle()" aria-label="Open menu"><mat-icon>menu</mat-icon></button> }
          <div class="toolbar-title">
            <small>{{ section() }}</small>
            <strong>{{ pageTitle() }}</strong>
          </div>
          <span class="spacer"></span>
          <button class="search-trigger" (click)="openPalette()" aria-label="Search (Ctrl+K)">
            <mat-icon>search</mat-icon><span>Search pages and patients…</span><kbd>Ctrl K</kbd>
          </button>
          <button mat-icon-button (click)="theme.cycle()" [matTooltip]="'Theme: ' + theme.mode()" aria-label="Change colour theme">
            <mat-icon>{{ theme.icon() }}</mat-icon>
          </button>
          <a mat-icon-button routerLink="/notifications" matTooltip="Notifications" aria-label="Notifications">
            <mat-icon [matBadge]="inbox.unread() || null" matBadgeColor="warn" matBadgeSize="small">notifications</mat-icon>
          </a>
          <button mat-icon-button [matMenuTriggerFor]="userMenu" aria-label="Account menu">
            <span class="avatar">{{ userInitials() }}</span>
          </button>
          <mat-menu #userMenu="matMenu" xPosition="before">
            <div class="menu-header">
              <strong>{{ auth.user()?.fullName }}</strong>
              <small class="muted">{{ roleText() }}</small>
            </div>
            <a mat-menu-item routerLink="/account"><mat-icon>security</mat-icon>Password & two-factor</a>
            <button mat-menu-item (click)="theme.cycle()"><mat-icon>{{ theme.icon() }}</mat-icon>Theme: {{ theme.mode() }}</button>
            <button mat-menu-item (click)="auth.logout()"><mat-icon>logout</mat-icon>Sign out</button>
          </mat-menu>
        </mat-toolbar>
        <main class="content"><router-outlet /></main>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
})
export class Shell {
  protected readonly auth = inject(AuthService);
  protected readonly inbox = inject(InboxService);
  protected readonly theme = inject(ThemeService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly title = inject(Title);
  protected readonly hospital = inject(HospitalSettingsService);
  protected readonly isHandset = toSignal(inject(BreakpointObserver).observe('(max-width: 960px)').pipe(map((r) => r.matches)), { initialValue: false });
  protected readonly collapsed = computed(() => !this.isHandset() && this.theme.sidebarCollapsed());
  protected readonly roleText = computed(() => (this.auth.user()?.roles ?? []).join(', '));
  protected readonly userInitials = computed(() => initials(this.auth.user()?.fullName));
  protected readonly exactRoutes = new Set(['/ipd', '/appointments', '/notifications', '/opd', '/inventory']);

  private readonly url = signal(this.router.url);
  protected readonly pageTitle = signal(this.title.getTitle());
  /** The menu group of the current page, shown above the title. */
  protected readonly section = computed(() => {
    const url = this.url().split('?')[0];
    let best: { label: string; len: number } | null = null;
    for (const g of NAVIGATION) for (const i of g.items) {
      if ((url === i.route || url.startsWith(i.route + '/')) && (!best || i.route.length > best.len)) best = { label: g.label, len: i.route.length };
    }
    return best?.label ?? (url.startsWith('/account') ? 'Account' : this.hospital.name());
  });

  /** Menu filtered by the user's permissions and by portal vs staff. */
  protected readonly menu = computed(() => {
    const patient = this.auth.isPatient();
    this.auth.permissions();
    return NAVIGATION.map((g) => ({
      label: g.label,
      items: g.items.filter((i) => (patient ? !i.staffOnly : !i.patientOnly) && this.auth.hasAny(i.permissions)),
    })).filter((g) => g.items.length > 0);
  });

  constructor() {
    this.inbox.start();
    this.hospital.load();
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed()).subscribe(() => {
      this.url.set(this.router.url);
      // The title strategy runs after NavigationEnd; read it on the next tick.
      setTimeout(() => this.pageTitle.set(this.title.getTitle()));
    });
  }

  @HostListener('document:keydown', ['$event'])
  protected onKey(e: KeyboardEvent): void {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      this.openPalette();
    }
  }

  protected openPalette(): void {
    if (this.dialog.openDialogs.some((d) => d.componentInstance instanceof CommandPalette)) return;
    this.dialog.open(CommandPalette, { width: '640px', maxWidth: '94vw', position: { top: '12vh' }, autoFocus: false });
  }
}
