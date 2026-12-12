import { Component, inject, input, signal, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../core/auth/auth.service';
import { IdentityClient } from '../../api/clients/identity.client';
import { ApiProblem } from '../../api/api-types';
import { AppConfigService } from '../../core/config/app-config.service';

/** Split-screen frame shared by every sign-in page. */
@Component({
  selector: 'app-auth-layout',
  imports: [MatIconModule],
  template: `
    <div class="auth-page">
      <aside class="auth-aside">
        <div class="brand"><span class="brand-logo"><mat-icon>local_hospital</mat-icon></span><span class="brand-text"><strong>{{ hospitalName }}</strong><small>Hospital management</small></span></div>
        <div>
          <h2>Care, connected across every department.</h2>
          <p>Appointments, OPD, wards, pharmacy, laboratory and billing in one secure workspace, with a portal for patients.</p>
          <ul>
            <li><mat-icon>verified_user</mat-icon>Two-factor sign-in and role-based access</li>
            <li><mat-icon>bolt</mat-icon>Live queues, beds and lab results</li>
            <li><mat-icon>favorite</mat-icon>Patients see their visits, reports and bills</li>
          </ul>
        </div>
        <small>© {{ year }} {{ hospitalName }}</small>
      </aside>
      <main class="auth-main"><ng-content /></main>
    </div>
  `,
})
export class AuthLayout {
  protected readonly hospitalName = inject(AppConfigService).hospitalName;
  protected readonly year = new Date().getFullYear();
}

const AUTH_IMPORTS = [AuthLayout, ReactiveFormsModule, RouterLink, MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatCheckboxModule, MatProgressBarModule, MatIconModule];

/** Same rule as the server's SecurityPolicy: 8+ characters with upper, lower, digit and symbol. */
export function strongPassword(control: AbstractControl): ValidationErrors | null {
  const v = String(control.value ?? '');
  if (!v) return null;
  const ok = v.length >= 8 && v.length <= 128 && /[a-z]/.test(v) && /[A-Z]/.test(v) && /\d/.test(v) && /[^A-Za-z0-9]/.test(v);
  return ok ? null : { weak: true };
}

export const PASSWORD_HINT = 'At least 8 characters, with upper and lower case letters, a number and a symbol.';

@Component({
  selector: 'app-login',
  imports: AUTH_IMPORTS,
  template: `
    <app-auth-layout>
      <mat-card class="auth-card">
        <div class="auth-brand"><span class="brand-logo"><mat-icon>local_hospital</mat-icon></span><div><h1>Welcome back</h1><span class="muted">Sign in to {{ hospitalName }}</span></div></div>
        @if (busy()) { <mat-progress-bar mode="indeterminate" /> }
        @if (notice()) { <p class="form-notice">{{ notice() }}</p> }
        @if (error()) { <p class="form-error" role="alert">{{ error() }}</p> }

        @if (!twoFactor()) {
          <form [formGroup]="form" (ngSubmit)="signIn()" novalidate>
            <mat-form-field class="full-width">
              <mat-label>User name or email</mat-label>
              <input matInput formControlName="userNameOrEmail" autocomplete="username" required />
            </mat-form-field>
            <mat-form-field class="full-width">
              <mat-label>Password</mat-label>
              <input matInput formControlName="password" [type]="showPassword() ? 'text' : 'password'" autocomplete="current-password" required />
              <button mat-icon-button matSuffix type="button" (click)="showPassword.set(!showPassword())" [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'">
                <mat-icon>{{ showPassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
            </mat-form-field>
            <button mat-flat-button class="full-width" type="submit" [disabled]="busy()">Sign in</button>
          </form>
          <div class="auth-links">
            <a routerLink="/forgot-password">Forgot password?</a>
            <a routerLink="/register">New patient? Create an account</a>
            <a routerLink="/resend-confirmation">Didn't get the confirmation email?</a>
          </div>
        } @else {
          <form [formGroup]="codeForm" (ngSubmit)="verify()" novalidate>
            <p>Enter the 6-digit code from your authenticator app{{ codeForm.value.useRecoveryCode ? ', or one of your recovery codes' : '' }}.</p>
            <mat-form-field class="full-width">
              <mat-label>{{ codeForm.value.useRecoveryCode ? 'Recovery code' : 'Authentication code' }}</mat-label>
              <input matInput formControlName="code" autocomplete="one-time-code" inputmode="text" required />
            </mat-form-field>
            <mat-checkbox formControlName="useRecoveryCode">Use a recovery code instead</mat-checkbox>
            <button mat-flat-button class="full-width" type="submit" [disabled]="busy()">Verify</button>
            <button mat-button class="full-width" type="button" (click)="twoFactor.set(null)">Back</button>
          </form>
        }
      </mat-card>
    </app-auth-layout>
  `,
})
export class LoginPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly hospitalName = inject(AppConfigService).hospitalName;
  readonly returnUrl = input<string>();
  readonly reason = input<string>();

  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly showPassword = signal(false);
  protected readonly twoFactor = signal<{ userId: string; ticket: string } | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    userNameOrEmail: ['', [Validators.required, Validators.maxLength(256)]],
    password: ['', [Validators.required, Validators.maxLength(128)]],
  });
  protected readonly codeForm = inject(FormBuilder).nonNullable.group({
    code: ['', [Validators.required, Validators.maxLength(32)]],
    useRecoveryCode: [false],
  });

  ngOnInit(): void {
    if (this.reason() === 'expired') this.notice.set('Your session has ended. Please sign in again.');
    if (this.reason() === 'idle') this.notice.set('You were signed out after a period of inactivity.');
  }

  protected signIn(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const { userNameOrEmail, password } = this.form.getRawValue();
    this.run(this.auth.login(userNameOrEmail.trim(), password), (outcome) => {
      if (outcome.kind === 'twoFactor') {
        this.twoFactor.set({ userId: outcome.userId, ticket: outcome.ticket });
        this.form.controls.password.reset('');
      } else {
        this.done();
      }
    });
  }

  protected verify(): void {
    const pending = this.twoFactor();
    if (!pending || this.codeForm.invalid) return;
    const { code, useRecoveryCode } = this.codeForm.getRawValue();
    this.run(this.auth.completeTwoFactor(pending.userId, pending.ticket, code, useRecoveryCode), () => this.done());
  }

  private run<T>(source: import('rxjs').Observable<T>, next: (value: T) => void): void {
    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);
    source.subscribe({
      next: (v) => { this.busy.set(false); next(v); },
      error: (e: ApiProblem) => { this.busy.set(false); this.error.set(e.message); },
    });
  }

  private done(): void {
    const target = this.returnUrl();
    // Only follow app-internal return URLs.
    void this.router.navigateByUrl(target && target.startsWith('/') && !target.startsWith('//') ? target : '/');
  }
}

@Component({
  selector: 'app-forgot-password',
  imports: AUTH_IMPORTS,
  template: `
    <app-auth-layout>
      <mat-card class="auth-card">
        <h1>Reset your password</h1>
        @if (sent()) {
          <p>If that email is registered, a reset link is on its way. The link works for 30 minutes.</p>
        } @else {
          <form [formGroup]="form" (ngSubmit)="send()" novalidate>
            <mat-form-field class="full-width">
              <mat-label>Email</mat-label>
              <input matInput type="email" formControlName="email" autocomplete="email" required />
            </mat-form-field>
            <button mat-flat-button class="full-width" type="submit" [disabled]="busy()">Send reset link</button>
          </form>
        }
        <div class="auth-links"><a routerLink="/login">Back to sign in</a></div>
      </mat-card>
    </app-auth-layout>
  `,
})
export class ForgotPasswordPage {
  private readonly identity = inject(IdentityClient);
  protected readonly busy = signal(false);
  protected readonly sent = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({ email: ['', [Validators.required, Validators.email]] });

  protected send(): void {
    if (this.form.invalid) return;
    this.busy.set(true);
    // The answer is the same whether or not the email exists, so accounts cannot be discovered.
    this.identity.forgotPassword({ email: this.form.getRawValue().email.trim() }).subscribe({
      next: () => this.sent.set(true),
      error: () => this.sent.set(true),
    });
  }
}

@Component({
  selector: 'app-reset-password',
  imports: AUTH_IMPORTS,
  template: `
    <app-auth-layout>
      <mat-card class="auth-card">
        <h1>Choose a new password</h1>
        @if (error()) { <p class="form-error" role="alert">{{ error() }}</p> }
        @if (done()) {
          <p>Your password has been reset.</p>
          <a mat-flat-button routerLink="/login" class="full-width">Sign in</a>
        } @else {
          <form [formGroup]="form" (ngSubmit)="save()" novalidate>
            <mat-form-field class="full-width">
              <mat-label>New password</mat-label>
              <input matInput type="password" formControlName="newPassword" autocomplete="new-password" required />
              <mat-hint>{{ hint }}</mat-hint>
              @if (form.controls.newPassword.hasError('weak')) { <mat-error>{{ hint }}</mat-error> }
            </mat-form-field>
            <button mat-flat-button class="full-width" type="submit" [disabled]="busy()">Reset password</button>
          </form>
        }
      </mat-card>
    </app-auth-layout>
  `,
})
export class ResetPasswordPage {
  private readonly identity = inject(IdentityClient);
  readonly email = input<string>('');
  readonly token = input<string>('');
  protected readonly hint = PASSWORD_HINT;
  protected readonly busy = signal(false);
  protected readonly done = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly form = inject(FormBuilder).nonNullable.group({ newPassword: ['', [Validators.required, strongPassword]] });

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.busy.set(true);
    this.identity.resetPassword({ email: this.email(), token: this.token(), newPassword: this.form.getRawValue().newPassword }).subscribe({
      next: () => this.done.set(true),
      error: (e: ApiProblem) => { this.busy.set(false); this.error.set(e.message); },
    });
  }
}

@Component({
  selector: 'app-register',
  imports: AUTH_IMPORTS,
  template: `
    <app-auth-layout>
      <mat-card class="auth-card wide">
        <h1>Create a patient account</h1>
        @if (error()) { <p class="form-error" role="alert">{{ error() }}</p> }
        @if (done()) {
          <p>Thank you. We have sent a confirmation link to your email. Confirm it, then sign in.</p>
          <a mat-flat-button routerLink="/login">Go to sign in</a>
        } @else {
          <form [formGroup]="form" (ngSubmit)="save()" novalidate class="form-grid">
            <mat-form-field><mat-label>First name</mat-label><input matInput formControlName="firstName" autocomplete="given-name" required /></mat-form-field>
            <mat-form-field><mat-label>Last name</mat-label><input matInput formControlName="lastName" autocomplete="family-name" required /></mat-form-field>
            <mat-form-field><mat-label>Email</mat-label><input matInput type="email" formControlName="email" autocomplete="email" required /></mat-form-field>
            <mat-form-field><mat-label>Mobile number</mat-label><input matInput type="tel" formControlName="phoneNumber" autocomplete="tel" /></mat-form-field>
            <mat-form-field><mat-label>User name</mat-label><input matInput formControlName="userName" autocomplete="username" required /></mat-form-field>
            <mat-form-field>
              <mat-label>Password</mat-label><input matInput type="password" formControlName="password" autocomplete="new-password" required />
              <mat-hint>{{ hint }}</mat-hint>
              @if (form.controls.password.hasError('weak')) { <mat-error>{{ hint }}</mat-error> }
            </mat-form-field>
            <div class="wide"><button mat-flat-button type="submit" [disabled]="busy()">Create account</button></div>
          </form>
        }
        <div class="auth-links"><a routerLink="/login">I already have an account</a></div>
      </mat-card>
    </app-auth-layout>
  `,
})
export class RegisterPage {
  private readonly identity = inject(IdentityClient);
  protected readonly hint = PASSWORD_HINT;
  protected readonly busy = signal(false);
  protected readonly done = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(100)]],
    lastName: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
    phoneNumber: [''],
    userName: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(64)]],
    password: ['', [Validators.required, strongPassword]],
  });

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    this.busy.set(true);
    this.identity.register({ ...v, phoneNumber: v.phoneNumber.trim() || null }).subscribe({
      next: () => this.done.set(true),
      error: (e: ApiProblem) => { this.busy.set(false); this.error.set(e.errors.map((x) => x.message).join(' ') || e.message); },
    });
  }
}

@Component({
  selector: 'app-confirm-email',
  imports: AUTH_IMPORTS,
  template: `
    <app-auth-layout>
      <mat-card class="auth-card">
        <h1>Confirm your email</h1>
        @if (status() === 'working') { <mat-progress-bar mode="indeterminate" /> }
        @if (status() === 'ok') { <p>Your email is confirmed. You can sign in now.</p> }
        @if (status() === 'failed') { <p class="form-error">This link is invalid or has expired.</p><p><a routerLink="/resend-confirmation">Send me a new confirmation link</a></p> }
        <a mat-flat-button routerLink="/login">Sign in</a>
      </mat-card>
    </app-auth-layout>
  `,
})
export class ConfirmEmailPage implements OnInit {
  private readonly identity = inject(IdentityClient);
  readonly userId = input<string>('');
  readonly token = input<string>('');
  protected readonly status = signal<'working' | 'ok' | 'failed'>('working');

  ngOnInit(): void {
    this.identity.confirmEmail({ userId: this.userId(), token: this.token() }).subscribe({
      next: () => this.status.set('ok'),
      error: () => this.status.set('failed'),
    });
  }
}

@Component({
  selector: 'app-resend-confirmation',
  imports: AUTH_IMPORTS,
  template: `
    <app-auth-layout>
      <mat-card class="auth-card">
        <h1>Resend confirmation email</h1>
        @if (sent()) {
          <p>If that email belongs to an account that is not confirmed yet, a new link is on its way.</p>
        } @else {
          <p class="muted">Enter the email you registered with and we will send a new confirmation link.</p>
          <form [formGroup]="form" (ngSubmit)="send()" novalidate>
            <mat-form-field class="full-width">
              <mat-label>Email</mat-label>
              <input matInput type="email" formControlName="email" autocomplete="email" required />
            </mat-form-field>
            <button mat-flat-button class="full-width" type="submit" [disabled]="busy()">Send link</button>
          </form>
        }
        <div class="auth-links"><a routerLink="/login">Back to sign in</a></div>
      </mat-card>
    </app-auth-layout>
  `,
})
export class ResendConfirmationPage {
  private readonly identity = inject(IdentityClient);
  protected readonly busy = signal(false);
  protected readonly sent = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({ email: ['', [Validators.required, Validators.email]] });

  protected send(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.busy.set(true);
    // Same answer either way, so accounts cannot be discovered.
    this.identity.resendConfirmation({ email: this.form.getRawValue().email.trim() }).subscribe({
      next: () => this.sent.set(true),
      error: () => this.sent.set(true),
    });
  }
}
