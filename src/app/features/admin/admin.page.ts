import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Observable, catchError, map, of, switchMap } from 'rxjs';
import { IdentityClient } from '../../api/clients/identity.client';
import { DoctorClient } from '../../api/clients/doctor.client';
import { PermissionDto, RoleDto, UserDto } from '../../api/models/identity';
import { Column, DataTable, ListQuery } from '../../shared/data-table';
import { FormDialogService, Option } from '../../shared/form-dialog';
import { CanDirective, PageHeader } from '../../shared/ui';
import { DialogService } from '../../shared/dialogs';
import { NotifyService } from '../../shared/notify.service';
import { Lookups } from '../../shared/lookups';
import { P } from '../../core/auth/permissions';
import { ApiProblem } from '../../api/api-types';
import { PASSWORD_HINT } from '../auth/auth-pages';

@Component({
  selector: 'app-users',
  imports: [DataTable, PageHeader, CanDirective, MatButtonModule, MatIconModule, MatMenuModule],
  template: `
    <app-page-header title="Users" subtitle="Staff accounts and patient-portal accounts">
      <button mat-flat-button *appCan="P.users.write" (click)="create()"><mat-icon>person_add</mat-icon>Add user</button>
    </app-page-header>
    <app-data-table [columns]="columns" [load]="load" [refresh]="refresh()" searchPlaceholder="Search by name, user name or email">
      <ng-template #rowActions let-row>
        <button mat-icon-button [matMenuTriggerFor]="menu" aria-label="Actions" *appCan="P.users.write"><mat-icon>more_vert</mat-icon></button>
        <mat-menu #menu="matMenu">
          <button mat-menu-item (click)="edit(row)"><mat-icon>edit</mat-icon>Edit</button>
          <button mat-menu-item (click)="setRoles(row)" *appCan="P.users.manageRoles"><mat-icon>badge</mat-icon>Roles</button>
          @if (row.isLockedOut) { <button mat-menu-item (click)="act(client.unlockUser(row.id), 'Account unlocked.')"><mat-icon>lock_open</mat-icon>Unlock</button> }
          <button mat-menu-item (click)="revoke(row)"><mat-icon>logout</mat-icon>Sign out everywhere</button>
          <button mat-menu-item class="danger" (click)="remove(row)"><mat-icon>person_remove</mat-icon>Deactivate</button>
        </mat-menu>
      </ng-template>
    </app-data-table>
  `,
})
export class UsersPage {
  protected readonly client = inject(IdentityClient);
  private readonly doctors = inject(DoctorClient);
  private readonly forms = inject(FormDialogService);
  private readonly dialogs = inject(DialogService);
  private readonly notify = inject(NotifyService);
  protected readonly P = P;
  protected readonly refresh = signal(0);
  private readonly lookups = inject(Lookups);
  private roles: Option[] = [];

  protected readonly columns: Column<UserDto>[] = [
    { key: 'userName', label: 'User name' },
    { key: 'fullName', label: 'Name', value: (u) => `${u.firstName} ${u.lastName}`, sortable: false },
    { key: 'email', label: 'Email' },
    { key: 'roles', label: 'Roles', value: (u) => u.roles.join(', '), sortable: false },
    { key: 'lastLoginAt', label: 'Last sign-in', type: 'datetime' },
    { key: 'status', label: 'Status', type: 'status', sortable: false,
      value: (u) => (!u.isActive ? 'Inactive' : u.isLockedOut ? 'LockedOut' : !u.emailConfirmed ? 'Pending' : 'Active') },
  ];
  protected readonly load = (q: ListQuery) => this.client.listUsers(q);

  constructor() {
    this.client.listRoles().subscribe((r) => (this.roles = r.map((x) => ({ value: x.name, label: x.name }))));
  }

  protected create(): void {
    this.forms.open({
      title: 'Add user',
      fields: [
        { key: 'firstName', label: 'First name', required: true, maxLength: 100 },
        { key: 'lastName', label: 'Last name', required: true, maxLength: 100 },
        { key: 'userName', label: 'User name', required: true, maxLength: 64 },
        { key: 'email', label: 'Email', type: 'email', required: true },
        { key: 'phoneNumber', label: 'Phone', type: 'tel', maxLength: 20 },
        { key: 'password', label: 'Temporary password', type: 'password', required: true, hint: PASSWORD_HINT },
        { key: 'roles', label: 'Roles', type: 'multiselect', options: this.roles, required: true, wide: true },
        { key: 'doctorId', label: 'Doctor record (for doctors)', type: 'lookup', lookup: this.lookups.doctor, wide: true },
        { key: 'patientId', label: 'Patient record (for portal users)', type: 'lookup', lookup: this.lookups.patient, wide: true },
      ],
      value: { roles: [] },
      submit: (v) => this.client.createUser(v as never).pipe(
        switchMap((user) => this.linkDoctor(v['doctorId'] as string | null, user.id).pipe(map((linked) => ({ user, linked })))),
      ),
    }, '780px').subscribe(({ user, linked }) => {
      if (linked) {
        this.notify.success(`User ${user.userName} created.`);
      } else {
        this.notify.error(`User ${user.userName} created, but not linked on the doctor's record. Choose the login account there.`);
      }
      this.bump();
    });
  }

  /** The doctor's record also names its login, so that alerts and the doctor's own profile find each other. */
  private linkDoctor(doctorId: string | null, userId: string): Observable<boolean> {
    if (!doctorId) {
      return of(true);
    }
    return this.doctors.getDoctorById(doctorId).pipe(
      switchMap((d) => (d.userId ? of(d.userId === userId) : this.doctors.updateDoctor(doctorId, { ...d, userId }).pipe(map(() => true)))),
      catchError(() => of(false)),
    );
  }

  protected edit(row: UserDto): void {
    this.client.getUserById(row.id).subscribe((u) => this.openUser(u));
  }

  private openUser(u: UserDto): void {
    this.forms.open({
      title: `Edit ${u.userName}`,
      fields: [
        { key: 'firstName', label: 'First name', required: true, maxLength: 100 },
        { key: 'lastName', label: 'Last name', required: true, maxLength: 100 },
        { key: 'email', label: 'Email', type: 'email', required: true },
        { key: 'phoneNumber', label: 'Phone', type: 'tel', maxLength: 20 },
        { key: 'isActive', label: 'Active', type: 'checkbox' },
      ],
      value: { ...u },
      submit: (v) => this.client.updateUser(u.id, v as never),
    }).subscribe(() => { this.notify.success('User updated.'); this.bump(); });
  }

  protected setRoles(u: UserDto): void {
    this.forms.open({
      title: `Roles of ${u.userName}`,
      fields: [{ key: 'roles', label: 'Roles', type: 'multiselect', options: this.roles, required: true, wide: true }],
      value: { roles: u.roles },
      submit: (v) => this.client.setUserRoles(u.id, v as never),
    }, '520px').subscribe(() => { this.notify.success('Roles updated. They apply from the user\'s next sign-in or token refresh.'); this.bump(); });
  }

  protected revoke(u: UserDto): void {
    this.dialogs.confirm({ title: 'Sign out everywhere?', message: `${u.userName} will have to sign in again on every device.`, confirmText: 'Sign out' })
      .subscribe((ok) => ok && this.act(this.client.revokeUserSessions(u.id), 'Sessions revoked.'));
  }

  protected remove(u: UserDto): void {
    this.dialogs.confirm({ title: 'Deactivate user?', message: `${u.userName} will no longer be able to sign in.`, confirmText: 'Deactivate', danger: true })
      .subscribe((ok) => ok && this.act(this.client.deleteUser(u.id), 'User deactivated.'));
  }

  protected act(call: Observable<unknown>, message: string): void {
    call.subscribe({ next: () => { this.notify.success(message); this.bump(); }, error: (e: ApiProblem) => this.notify.error(e.message) });
  }

  private bump(): void {
    this.refresh.update((n) => n + 1);
  }
}

/** Roles with a permission matrix grouped by module. */
@Component({
  selector: 'app-roles',
  imports: [FormsModule, MatButtonModule, MatIconModule, MatCheckboxModule, MatCardModule, MatFormFieldModule, MatInputModule, PageHeader],
  template: `
    <app-page-header title="Roles & permissions" subtitle="System roles can be edited but not deleted">
      <button mat-flat-button (click)="startNew()"><mat-icon>add</mat-icon>Add role</button>
    </app-page-header>
    <div class="roles-layout">
      <mat-card class="role-list">
        @for (r of roles(); track r.id) {
          <button class="role-item" [class.selected]="selected()?.id === r.id" (click)="select(r)">
            <strong>{{ r.name }}</strong><small>{{ r.userCount }} users · {{ r.permissions.length }} permissions</small>
          </button>
        }
      </mat-card>
      @if (draft(); as d) {
        <mat-card class="role-editor">
          <div class="form-grid">
            <mat-form-field><mat-label>Name</mat-label><input matInput [(ngModel)]="d.name" [disabled]="d.isSystem" maxlength="50" /></mat-form-field>
            <mat-form-field><mat-label>Description</mat-label><input matInput [(ngModel)]="d.description" maxlength="200" /></mat-form-field>
          </div>
          @for (group of modules(); track group.module) {
            <fieldset class="perm-group">
              <legend>{{ group.module }}</legend>
              @for (p of group.items; track p.code) {
                <mat-checkbox [checked]="d.permissions.has(p.code)" (change)="toggle(p.code, $event.checked)">{{ p.description ?? p.code }} <small class="muted">{{ p.code }}</small></mat-checkbox>
              }
            </fieldset>
          }
          @if (error()) { <p class="form-error">{{ error() }}</p> }
          <div class="form-actions">
            @if (d.id && !d.isSystem) { <button mat-button class="danger" (click)="remove(d.id)">Delete role</button> }
            <button mat-flat-button (click)="save()">Save</button>
          </div>
        </mat-card>
      }
    </div>
  `,
})
export class RolesPage implements OnInit {
  private readonly client = inject(IdentityClient);
  private readonly dialogs = inject(DialogService);
  private readonly notify = inject(NotifyService);
  protected readonly roles = signal<RoleDto[]>([]);
  protected readonly permissions = signal<PermissionDto[]>([]);
  protected readonly selected = signal<RoleDto | null>(null);
  protected readonly draft = signal<{ id: string | null; name: string; description: string | null; isSystem: boolean; rowVersion: string | null; permissions: Set<string> } | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly modules = computed(() => {
    const groups = new Map<string, PermissionDto[]>();
    for (const p of this.permissions()) groups.set(p.module, [...(groups.get(p.module) ?? []), p]);
    return [...groups.entries()].map(([module, items]) => ({ module, items }));
  });

  ngOnInit(): void {
    this.client.listPermissions().subscribe((p) => this.permissions.set(p));
    this.reload();
  }

  private reload(selectName?: string): void {
    this.client.listRoles().subscribe((r) => {
      this.roles.set(r);
      const pick = r.find((x) => x.name === (selectName ?? this.selected()?.name)) ?? r[0];
      if (pick) this.select(pick);
    });
  }

  protected select(row: RoleDto): void {
    // Load the latest copy: another admin may have changed its permissions.
    this.client.getRoleById(row.id).subscribe({ next: (r) => this.applySelection(r), error: () => this.applySelection(row) });
  }

  private applySelection(r: RoleDto): void {
    this.selected.set(r);
    this.error.set(null);
    this.draft.set({ id: r.id, name: r.name, description: r.description, isSystem: r.isSystem, rowVersion: r.rowVersion, permissions: new Set(r.permissions) });
  }

  protected startNew(): void {
    this.selected.set(null);
    this.draft.set({ id: null, name: '', description: null, isSystem: false, rowVersion: null, permissions: new Set() });
  }

  protected toggle(code: string, on: boolean): void {
    this.draft.update((d) => {
      if (!d) return d;
      const permissions = new Set(d.permissions);
      if (on) permissions.add(code); else permissions.delete(code);
      return { ...d, permissions };
    });
  }

  protected save(): void {
    const d = this.draft();
    if (!d || !d.name.trim()) { this.error.set('Give the role a name.'); return; }
    const body = { name: d.name.trim(), description: d.description?.trim() || null, permissions: [...d.permissions] };
    const call = d.id ? this.client.updateRole(d.id, { ...body, rowVersion: d.rowVersion! }) : this.client.createRole(body);
    call.subscribe({
      next: (r) => { this.notify.success('Role saved. Users get the change at their next token refresh.'); this.reload(r.name); },
      error: (e: ApiProblem) => this.error.set(e.message),
    });
  }

  protected remove(id: string): void {
    this.dialogs.confirm({ title: 'Delete role?', message: 'Only roles with no users can be deleted.', confirmText: 'Delete', danger: true })
      .subscribe((ok) => ok && this.client.deleteRole(id).subscribe({
        next: () => { this.notify.success('Role deleted.'); this.selected.set(null); this.reload(); },
        error: (e: ApiProblem) => this.error.set(e.message),
      }));
  }

}
