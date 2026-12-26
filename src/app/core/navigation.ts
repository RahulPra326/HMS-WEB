import { P } from './auth/permissions';

export interface NavItem {
  label: string;
  icon: string;
  route: string;
  /** Shown when the user holds any of these. Empty = everyone signed in. */
  permissions: readonly string[];
  /** Only for (or never for) patient-portal users. */
  patientOnly?: boolean;
  staffOnly?: boolean;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAVIGATION: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', icon: 'dashboard', route: '/dashboard', permissions: [], staffOnly: true },
      { label: 'My health', icon: 'favorite', route: '/portal', permissions: [], patientOnly: true },
      { label: 'Notifications', icon: 'notifications', route: '/notifications', permissions: [] },
    ],
  },
  {
    label: 'Front desk',
    items: [
      { label: 'Patients', icon: 'people', route: '/patients', permissions: [P.patients.read], staffOnly: true },
      { label: 'Appointments', icon: 'event', route: '/appointments', permissions: [P.appointments.read], staffOnly: true },
      { label: 'Doctor queue', icon: 'format_list_numbered', route: '/appointments/queue', permissions: [P.appointments.read], staffOnly: true },
    ],
  },
  {
    label: 'Clinical',
    items: [
      { label: 'OPD', icon: 'medical_services', route: '/opd', permissions: [P.opd.read] },
      { label: 'Follow-ups', icon: 'event_repeat', route: '/opd/follow-ups', permissions: [P.opd.read] },
      { label: 'In-patients', icon: 'hotel', route: '/ipd', permissions: [P.ipd.read] },
      { label: 'Wards & beds', icon: 'bed', route: '/ipd/wards', permissions: [P.ipd.read] },
      { label: 'Laboratory', icon: 'biotech', route: '/laboratory', permissions: [P.lab.read] },
      { label: 'Pharmacy', icon: 'medication', route: '/pharmacy', permissions: [P.pharmacy.read] },
    ],
  },
  {
    label: 'Finance & stores',
    items: [
      { label: 'Billing', icon: 'receipt_long', route: '/billing', permissions: [P.billing.read] },
      { label: 'Inventory', icon: 'inventory_2', route: '/inventory', permissions: [P.inventory.read] },
      { label: 'Equipment', icon: 'precision_manufacturing', route: '/inventory/equipment', permissions: [P.inventory.read] },
      { label: 'Reports', icon: 'insights', route: '/reports', permissions: [P.reports.read] },
    ],
  },
  {
    label: 'Administration',
    items: [
      { label: 'Doctors & departments', icon: 'medical_information', route: '/doctors', permissions: [P.doctors.read], staffOnly: true },
      { label: 'Users', icon: 'manage_accounts', route: '/admin/users', permissions: [P.users.read] },
      { label: 'Roles', icon: 'admin_panel_settings', route: '/admin/roles', permissions: [P.users.manageRoles] },
      { label: 'Audit trail', icon: 'history', route: '/admin/audit', permissions: [P.audit.read] },
      { label: 'Settings', icon: 'settings', route: '/settings', permissions: [P.settings.manage] },
      { label: 'Message templates', icon: 'mail', route: '/notifications/templates', permissions: [P.notifications.write] },
      { label: 'Delivery log', icon: 'forward_to_inbox', route: '/notifications/log', permissions: [P.notifications.read], staffOnly: true },
    ],
  },
];
