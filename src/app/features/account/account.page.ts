import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import QRCode from 'qrcode';
import { IdentityClient } from '../../api/clients/identity.client';
import { AuthenticatedUser, TwoFactorSetupDto } from '../../api/models/identity';
import { initials } from '../../core/theme.service';
import { ApiProblem } from '../../api/api-types';
import { NotifyService } from '../../shared/notify.service';
import { PageHeader } from '../../shared/ui';
import { DialogService } from '../../shared/dialogs';
import { PASSWORD_HINT, strongPassword } from '../auth/auth-pages';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-account',
  imports: [ReactiveFormsModule, MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, PageHeader],
  template: `
    <app-page-header title="My account" subtitle="Your profile, password and two-factor sign-in" />
    @if (profile(); as me) {
      <section class="panel profile-panel">
        <span class="avatar lg">{{ initials(me.fullName) }}</span>
        <div class="grow">
          <h2 class="panel-title">{{ me.fullName }}</h2>
          <dl class="details compact">
            <dt>User name</dt><dd>{{ me.userName }}</dd><dt>Email</dt><dd>{{ me.email }}</dd>
            <dt>Roles</dt><dd>{{ me.roles.join(', ') || '-' }}</dd><dt>Permissions</dt><dd>{{ me.permissions.length }}</dd>
          </dl>
        </div>
      </section>
    }
    <div class="card-grid">
      <mat-card>
        <mat-card-header><mat-card-title>Change password</mat-card-title></mat-card-header>
        <mat-card-content>
          <form [formGroup]="passwordForm" (ngSubmit)="changePassword()" novalidate>
            <mat-form-field class="full-width"><mat-label>Current password</mat-label>
              <input matInput type="password" formControlName="currentPassword" autocomplete="current-password" required /></mat-form-field>
            <mat-form-field class="full-width"><mat-label>New password</mat-label>
              <input matInput type="password" formControlName="newPassword" autocomplete="new-password" required />
              <mat-hint>{{ hint }}</mat-hint>
              @if (passwordForm.controls.newPassword.hasError('weak')) { <mat-error>{{ hint }}</mat-error> }
            </mat-form-field>
            @if (passwordError()) { <p class="form-error">{{ passwordError() }}</p> }
            <button mat-flat-button type="submit">Change password</button>
          </form>
        </mat-card-content>
      </mat-card>

      <mat-card>
        <mat-card-header><mat-card-title>Two-factor sign-in</mat-card-title></mat-card-header>
        <mat-card-content>
          @if (setup(); as s) {
            @if (s.isEnabled) {
              <p><mat-icon class="ok-icon">verified_user</mat-icon> Two-factor sign-in is on.</p>
              <form [formGroup]="codeForm" class="inline-form" novalidate>
                <mat-form-field><mat-label>Authenticator code</mat-label><input matInput formControlName="code" autocomplete="one-time-code" /></mat-form-field>
                <button mat-stroked-button type="button" (click)="newRecoveryCodes()">New recovery codes</button>
              </form>
              <form [formGroup]="disableForm" class="inline-form" novalidate>
                <mat-form-field><mat-label>Password</mat-label><input matInput type="password" formControlName="password" autocomplete="current-password" /></mat-form-field>
                <button mat-stroked-button type="button" class="danger" (click)="disable()">Turn off</button>
              </form>
            } @else {
              <p>Scan this code with Microsoft Authenticator, Google Authenticator or a similar app, then enter the 6-digit code.</p>
              @if (qr()) { <img [src]="qr()" alt="QR code for your authenticator app" width="180" height="180" /> }
              <p class="mono">Key: {{ s.sharedKey }}</p>
              <form [formGroup]="codeForm" (ngSubmit)="enable()" class="inline-form" novalidate>
                <mat-form-field><mat-label>6-digit code</mat-label><input matInput formControlName="code" autocomplete="one-time-code" inputmode="numeric" /></mat-form-field>
                <button mat-flat-button type="submit">Turn on</button>
              </form>
            }
            @if (twoFactorError()) { <p class="form-error">{{ twoFactorError() }}</p> }
            @if (recoveryCodes().length) {
              <div class="recovery">
                <p><strong>Recovery codes.</strong> Each works once if you lose your phone. Store them somewhere safe; they will not be shown again.</p>
                <ul class="mono">@for (c of recoveryCodes(); track c) { <li>{{ c }}</li> }</ul>
              </div>
            }
          }
        </mat-card-content>
      </mat-card>
    </div>
  `,
})
export class AccountPage implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly identity = inject(IdentityClient);
  private readonly notify = inject(NotifyService);
  private readonly dialogs = inject(DialogService);
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly hint = PASSWORD_HINT;
  protected readonly setup = signal<TwoFactorSetupDto | null>(null);
  protected readonly qr = signal<string | null>(null);
  protected readonly recoveryCodes = signal<string[]>([]);
  protected readonly passwordError = signal<string | null>(null);
  protected readonly twoFactorError = signal<string | null>(null);

  protected readonly passwordForm = this.fb.group({ currentPassword: ['', Validators.required], newPassword: ['', [Validators.required, strongPassword]] });
  protected readonly codeForm = this.fb.group({ code: ['', [Validators.required, Validators.pattern(/^\s*[0-9 ]{6,7}\s*$/)]] });
  protected readonly disableForm = this.fb.group({ password: ['', Validators.required] });

  /** Fresh profile from GET /auth/me (roles and permissions as the server sees them now). */
  protected readonly profile = signal<AuthenticatedUser | null>(null);
  protected readonly initials = initials;

  ngOnInit(): void {
    this.identity.me().subscribe({ next: (me) => this.profile.set(me), error: () => this.profile.set(this.auth.user()) });
    this.loadSetup();
  }

  private loadSetup(): void {
    this.identity.getTwoFactorSetup().subscribe((s) => {
      this.setup.set(s);
      if (!s.isEnabled) {
        void QRCode.toDataURL(s.authenticatorUri, { margin: 1, width: 180 }).then((url) => this.qr.set(url));
      }
    });
  }

  protected changePassword(): void {
    this.passwordForm.markAllAsTouched();
    if (this.passwordForm.invalid) return;
    this.passwordError.set(null);
    this.identity.changePassword(this.passwordForm.getRawValue()).subscribe({
      next: () => { this.passwordForm.reset(); this.notify.success('Password changed. Other devices will need to sign in again.'); },
      error: (e: ApiProblem) => this.passwordError.set(e.errors.map((x) => x.message).join(' ') || e.message),
    });
  }

  protected enable(): void {
    if (this.codeForm.invalid) return;
    this.twoFactorError.set(null);
    this.identity.enableTwoFactor({ code: this.codeForm.getRawValue().code.replace(/\s/g, '') }).subscribe({
      next: (r) => { this.recoveryCodes.set(r.codes); this.codeForm.reset(); this.loadSetup(); this.notify.success('Two-factor sign-in is on.'); },
      error: (e: ApiProblem) => this.twoFactorError.set(e.message),
    });
  }

  protected newRecoveryCodes(): void {
    if (this.codeForm.invalid) { this.twoFactorError.set('Enter a current code from your authenticator app.'); return; }
    this.identity.regenerateRecoveryCodes({ code: this.codeForm.getRawValue().code.replace(/\s/g, '') }).subscribe({
      next: (r) => { this.recoveryCodes.set(r.codes); this.codeForm.reset(); },
      error: (e: ApiProblem) => this.twoFactorError.set(e.message),
    });
  }

  protected disable(): void {
    if (this.disableForm.invalid) { this.twoFactorError.set('Enter your password to turn two-factor sign-in off.'); return; }
    this.dialogs.confirm({ title: 'Turn off two-factor sign-in?', message: 'Your account will be protected by your password only.', confirmText: 'Turn off', danger: true })
      .subscribe((ok) => ok && this.identity.disableTwoFactor(this.disableForm.getRawValue()).subscribe({
        next: () => { this.disableForm.reset(); this.recoveryCodes.set([]); this.loadSetup(); this.notify.success('Two-factor sign-in is off.'); },
        error: (e: ApiProblem) => this.twoFactorError.set(e.message),
      }));
  }
}
