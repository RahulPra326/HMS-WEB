import { Field } from '../../shared/form-dialog';
import { LISTS } from '../../shared/lookups';

export const PATIENT_FIELDS: Field[] = [
  { key: 'firstName', label: 'First name', required: true, maxLength: 100 },
  { key: 'middleName', label: 'Middle name', maxLength: 100 },
  { key: 'lastName', label: 'Last name', required: true, maxLength: 100 },
  { key: 'dateOfBirth', label: 'Date of birth', type: 'date', required: true },
  { key: 'gender', label: 'Gender', type: 'select', options: LISTS.gender, required: true },
  { key: 'bloodGroup', label: 'Blood group', type: 'select', options: LISTS.bloodGroup },
  { key: 'maritalStatus', label: 'Marital status', type: 'select', options: LISTS.maritalStatus },
  { key: 'phone', label: 'Mobile', type: 'tel', required: true, maxLength: 20 },
  { key: 'alternatePhone', label: 'Alternate phone', type: 'tel', maxLength: 20 },
  { key: 'email', label: 'Email', type: 'email', maxLength: 256 },
  { key: 'nationalId', label: 'National ID (e.g. Aadhaar)', maxLength: 50 },
  { key: 'occupation', label: 'Occupation', maxLength: 100 },
  { key: 'addressLine1', label: 'Address line 1', maxLength: 200, wide: true },
  { key: 'addressLine2', label: 'Address line 2', maxLength: 200, wide: true },
  { key: 'city', label: 'City', maxLength: 100 },
  { key: 'state', label: 'State', maxLength: 100 },
  { key: 'postalCode', label: 'PIN code', maxLength: 20 },
  { key: 'country', label: 'Country', maxLength: 100 },
  { key: 'emergencyContactName', label: 'Emergency contact', maxLength: 150 },
  { key: 'emergencyContactPhone', label: 'Emergency phone', type: 'tel', maxLength: 20 },
  { key: 'emergencyContactRelation', label: 'Relation', maxLength: 50 },
  { key: 'insuranceProvider', label: 'Insurance provider', maxLength: 150 },
  { key: 'insurancePolicyNumber', label: 'Policy number', maxLength: 100 },
];

export const ALLERGY_FIELDS: Field[] = [
  { key: 'allergen', label: 'Allergen', required: true, maxLength: 150 },
  { key: 'allergyType', label: 'Type', type: 'select', options: LISTS.allergyType, required: true },
  { key: 'severity', label: 'Severity', type: 'select', options: LISTS.severity, required: true },
  { key: 'reaction', label: 'Reaction', maxLength: 500 },
  { key: 'notes', label: 'Notes', type: 'textarea', maxLength: 1000 },
];

export const HISTORY_FIELDS: Field[] = [
  { key: 'conditionName', label: 'Condition', required: true, maxLength: 200 },
  { key: 'diagnosisCode', label: 'ICD-10 code', maxLength: 20 },
  { key: 'diagnosedOn', label: 'Diagnosed on', type: 'date' },
  { key: 'status', label: 'Status', type: 'select', options: LISTS.historyStatus, required: true },
  { key: 'notes', label: 'Notes', type: 'textarea', maxLength: 2000 },
];

export const DOCUMENT_FIELDS: Field[] = [
  { key: 'title', label: 'Title', required: true, maxLength: 200 },
  { key: 'documentType', label: 'Type', type: 'select', options: LISTS.documentType, required: true },
  { key: 'file', label: 'Choose file', type: 'file', required: true, accept: '.pdf,.jpg,.jpeg,.png', maxFileBytes: 8 * 1024 * 1024, hint: 'PDF, JPEG or PNG, 8 MB at most' },
];

/** For a paper or an external system: only a note of where the document is kept. */
export const DOCUMENT_REFERENCE_FIELDS: Field[] = [
  { key: 'title', label: 'Title', required: true, maxLength: 200 },
  { key: 'documentType', label: 'Type', type: 'select', options: LISTS.documentType, required: true },
  { key: 'storageUri', label: 'Where it is kept (shelf, file share or link)', required: true, maxLength: 1000, wide: true },
];

const PHONE = /^\+?[0-9 -]{7,20}$/;

export const EMERGENCY_CONTACT_FIELDS: Field[] = [
  { key: 'contactName', label: 'Name', required: true, maxLength: 150 },
  { key: 'relation', label: 'Relation', required: true, maxLength: 50 },
  { key: 'phone', label: 'Phone', type: 'tel', required: true, maxLength: 20, pattern: PHONE },
  { key: 'alternatePhone', label: 'Alternate phone', type: 'tel', maxLength: 20, pattern: PHONE },
  { key: 'priority', label: 'Call order (1 = first)', type: 'number', required: true, min: 1, max: 9 },
  { key: 'isLegalGuardian', label: 'Legal guardian', type: 'checkbox' },
  { key: 'address', label: 'Address', type: 'textarea', maxLength: 300 },
];
