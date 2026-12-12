import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatListModule } from '@angular/material/list';
import { NotificationClient } from '../../api/clients/notification.client';
import { NotificationDto, NotificationTemplateDto } from '../../api/models/notification';
import { Column, DataTable, ListQuery } from '../../shared/data-table';
import { Field, FormDialogService } from '../../shared/form-dialog';
import { CanDirective, PageHeader, StatusChip, formatValue } from '../../shared/ui';
import { NotifyService } from '../../shared/notify.service';
import { DialogService } from '../../shared/dialogs';
import { DetailsDialogService } from '../../shared/details-dialog';
import { LISTS } from '../../shared/lookups';
import { P } from '../../core/auth/permissions';
import { AuthService } from '../../core/auth/auth.service';
import { InboxService } from './inbox.service';

@Component({
  selector: 'app-inbox',
  imports: [MatButtonModule, MatIconModule, MatListModule, PageHeader, CanDirective],
  template: `
    <app-page-header title="Notifications">
      <button mat-stroked-button (click)="inbox.reload()"><mat-icon>refresh</mat-icon>Refresh</button>
      @if (!auth.isPatient()) { <button mat-stroked-button *appCan="P.notifications.read" (click)="openLog()"><mat-icon>outbox</mat-icon>Delivery log</button> }
    </app-page-header>
    <div class="inbox">
      @for (n of inbox.items(); track n.id) {
        <article class="inbox-item" [class.unread]="!n.readAt">
          <header>
            <strong>{{ n.subject ?? 'Message' }}</strong>
            <small>{{ fmt(created(n), 'datetime') }}</small>
          </header>
          <p class="pre">{{ n.body }}</p>
          @if (!n.readAt) { <button mat-button (click)="inbox.markRead(n.id)">Mark as read</button> }
        </article>
      } @empty { <p class="empty">You have no notifications.</p> }
    </div>
  `,
})
export class InboxPage implements OnInit {
  protected readonly inbox = inject(InboxService);
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly P = P;
  protected readonly fmt = formatValue;
  protected readonly created = (n: object) => (n as { createdAt?: string }).createdAt ?? null;

  ngOnInit(): void {
    this.inbox.reload();
  }

  protected openLog(): void {
    void this.router.navigate(['/notifications/log']);
  }
}

const TEMPLATE_FIELDS: Field[] = [
  { key: 'code', label: 'Code', required: true, maxLength: 50, hint: 'Used by events, e.g. APPOINTMENT_BOOKED_SMS' },
  { key: 'channel', label: 'Channel', type: 'select', options: LISTS.channel, required: true },
  { key: 'subject', label: 'Subject (email and in-app)', maxLength: 200, wide: true },
  { key: 'body', label: 'Body', type: 'textarea', required: true, maxLength: 4000, hint: 'Use {{placeholders}}, e.g. {{PatientName}}, {{AppointmentDate}}' },
  { key: 'redactAfterSend', label: 'Remove the message text after sending (for links and codes)', type: 'checkbox' },
];

@Component({
  selector: 'app-templates',
  imports: [MatButtonModule, MatIconModule, DataTable, PageHeader, CanDirective],
  template: `
    <app-page-header title="Message templates" subtitle="Texts for email, SMS and in-app messages">
      <button mat-stroked-button *appCan="P.notifications.write" (click)="send()"><mat-icon>send</mat-icon>Send a message</button>
      <button mat-flat-button *appCan="P.notifications.write" (click)="edit()"><mat-icon>add</mat-icon>Add template</button>
    </app-page-header>
    <app-data-table [columns]="columns" [load]="load" [refresh]="refresh()" searchPlaceholder="Search templates">
      <ng-template #rowActions let-row>
        <button mat-icon-button *appCan="P.notifications.write" (click)="edit(row)" aria-label="Edit"><mat-icon>edit</mat-icon></button>
        <button mat-icon-button *appCan="P.notifications.write" (click)="remove(row)" aria-label="Delete"><mat-icon>delete</mat-icon></button>
      </ng-template>
    </app-data-table>
  `,
})
export class TemplatesPage {
  private readonly client = inject(NotificationClient);
  private readonly forms = inject(FormDialogService);
  private readonly notify = inject(NotifyService);
  private readonly dialogs = inject(DialogService);
  protected readonly P = P;
  protected readonly refresh = signal(0);
  protected readonly columns: Column<NotificationTemplateDto>[] = [
    { key: 'code', label: 'Code' }, { key: 'channel', label: 'Channel' }, { key: 'subject', label: 'Subject' },
    { key: 'isActive', label: 'Status', type: 'status', value: (t) => (t.isActive ? 'Active' : 'Inactive'), sortable: false },
  ];
  protected readonly load = (q: ListQuery) => this.client.listNotificationTemplates(q);

  protected edit(t?: NotificationTemplateDto): void {
    if (t) { this.client.getNotificationTemplateById(t.id).subscribe((fresh) => this.openTemplate(fresh)); return; }
    this.openTemplate();
  }

  protected remove(t: NotificationTemplateDto): void {
    this.dialogs.delete(`template ${t.code}`, () => this.client.deleteNotificationTemplate(t.id), 'Events that use this template will stop sending it.')
      .subscribe(() => this.refresh.update((n) => n + 1));
  }

  private openTemplate(t?: NotificationTemplateDto): void {
    this.forms.open({
      title: t ? `Edit ${t.code}` : 'Add template',
      fields: t ? [...TEMPLATE_FIELDS, { key: 'isActive', label: 'Active', type: 'checkbox' }] : TEMPLATE_FIELDS,
      value: t ? { ...t } : { channel: 'Email', redactAfterSend: false },
      submit: (v) => (t ? this.client.updateNotificationTemplate(t.id, v as never) : this.client.createNotificationTemplate(v as never)),
    }, '780px').subscribe(() => { this.notify.success('Template saved.'); this.refresh.update((n) => n + 1); });
  }

  protected send(): void {
    this.forms.open({
      title: 'Send a message',
      fields: [
        { key: 'channel', label: 'Channel', type: 'select', options: LISTS.channel, required: true },
        { key: 'recipient', label: 'Email address or mobile number', maxLength: 256, wide: true, hint: 'For in-app messages, leave blank and give a user id' },
        { key: 'userId', label: 'User id (in-app)', maxLength: 36 },
        { key: 'subject', label: 'Subject', maxLength: 200, wide: true },
        { key: 'body', label: 'Message', type: 'textarea', required: true, maxLength: 4000 },
      ],
      value: { channel: 'Email', templateCode: null, patientId: null, values: null },
      submitText: 'Send',
      submit: (v) => this.client.sendNotification(v as never),
    }, '680px').subscribe(() => this.notify.success('Message queued for delivery.'));
  }
}

/** What was sent, to whom (masked by the server), and whether it worked. */
@Component({
  selector: 'app-delivery-log',
  imports: [DataTable, PageHeader],
  template: `
    <app-page-header title="Delivery log" subtitle="Failed messages are retried automatically" />
    <app-data-table [columns]="columns" [load]="load" [rowClick]="view" searchPlaceholder="Search by template or event" />
  `,
})
export class DeliveryLogPage {
  private readonly client = inject(NotificationClient);
  protected readonly columns: Column<NotificationDto>[] = [
    { key: 'createdAt', label: 'Queued', type: 'datetime', value: (n) => (n as unknown as { createdAt: string }).createdAt },
    { key: 'channel', label: 'Channel' }, { key: 'templateCode', label: 'Template' }, { key: 'recipient', label: 'Recipient' },
    { key: 'status', label: 'Status', type: 'status' }, { key: 'attempts', label: 'Attempts' }, { key: 'sentAt', label: 'Sent', type: 'datetime' },
  ];
  protected readonly load = (q: ListQuery) => this.client.listNotifications(q);
  private readonly details = inject(DetailsDialogService);
  protected readonly view = (n: NotificationDto) => this.details.open<NotificationDto>({
    title: n.subject ?? n.templateCode ?? 'Message',
    load: () => this.client.getNotificationById(n.id),
    fields: [
      { label: 'Status', key: 'status', type: 'status' }, { label: 'Channel', key: 'channel' }, { label: 'Template', key: 'templateCode' }, { label: 'Event', key: 'eventType' },
      { label: 'Recipient', key: 'recipient' }, { label: 'Attempts', key: 'attempts', type: 'number' }, { label: 'Queued', key: 'createdAt', type: 'datetime' },
      { label: 'Sent', key: 'sentAt', type: 'datetime' }, { label: 'Read', key: 'readAt', type: 'datetime' }, { label: 'Next attempt', key: 'nextAttemptAt', type: 'datetime' },
      { label: 'Last error', key: 'lastError' }, { label: 'Subject', key: 'subject' }, { label: 'Message', key: 'body' },
    ],
  });
}
