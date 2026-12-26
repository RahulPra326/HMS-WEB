/** Mirrors HMS.Common.Security.Permissions on the server. The server always has the final say. */
export const P = {
  users: { read: 'users.read', write: 'users.write', manageRoles: 'roles.manage' },
  patients: { read: 'patients.read', write: 'patients.write', delete: 'patients.delete', readMedical: 'patients.medical.read', writeMedical: 'patients.medical.write' },
  doctors: { read: 'doctors.read', write: 'doctors.write', manageSchedule: 'doctors.schedule.write' },
  appointments: { read: 'appointments.read', write: 'appointments.write', cancel: 'appointments.cancel' },
  opd: { read: 'opd.read', write: 'opd.write', consult: 'opd.consult' },
  ipd: { read: 'ipd.read', write: 'ipd.write', manageBeds: 'ipd.beds.write', discharge: 'ipd.discharge' },
  pharmacy: { read: 'pharmacy.read', write: 'pharmacy.write', dispense: 'pharmacy.dispense' },
  lab: { read: 'lab.read', write: 'lab.write', approve: 'lab.report.approve' },
  billing: { read: 'billing.read', write: 'billing.write', discount: 'billing.discount', approveRefund: 'billing.refund.approve' },
  inventory: { read: 'inventory.read', write: 'inventory.write', approvePurchase: 'inventory.po.approve' },
  notifications: { read: 'notifications.read', write: 'notifications.write' },
  reports: { read: 'reports.read', financial: 'reports.financial' },
  settings: { manage: 'settings.manage' },
  audit: { read: 'audit.read' },
} as const;

export const ROLES = {
  superAdmin: 'SuperAdmin',
  hospitalAdmin: 'HospitalAdmin',
  receptionist: 'Receptionist',
  doctor: 'Doctor',
  nurse: 'Nurse',
  pharmacist: 'Pharmacist',
  labTechnician: 'LabTechnician',
  accountant: 'Accountant',
  inventoryManager: 'InventoryManager',
  patient: 'Patient',
} as const;
