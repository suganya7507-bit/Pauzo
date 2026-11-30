import { DemoContact, FormFieldDef, HistoryEntry } from '../types/pauzo';

export const LOGO_ASSET_PATH = '/assets/aistudio/WhatsApp_Image_2026-11-30_at_14.20.11_2e7b1691.jpeg';

export const LANGUAGE_SPEECH_CODES = {
  en: 'en-IN',
  ta: 'ta-IN',
  kn: 'kn-IN',
  te: 'te-IN',
  hi: 'hi-IN',
} as const;

export const DEMO_SAFE_WORDS: Record<'en' | 'ta' | 'kn' | 'te' | 'hi', string[]> = {
  en: ['lotus'],
  ta: ['தாமரை', 'thamarai', 'tamarai', 'lotus'],
  kn: ['ಕಮಲ', 'kamala', 'lotus'],
  te: ['తామర', 'tamara', 'thaamara', 'kamalam', 'lotus'],
  hi: ['कमल', 'kamal', 'lotus'],
};

export const DEMO_CONTACTS: DemoContact[] = [
  { id: 'c-ramesh', name: 'Ramesh', relation: 'Saved Payee · Family', payeeStatus: 'saved', isDummyPhone: true },
  { id: 'c-kumar', name: 'Kumar', relation: 'New Payee · Neighbour', payeeStatus: 'new', isDummyPhone: true },
  { id: 'c-rahul-s', name: 'Rahul Sharma', relation: 'Test Contact · Son', payeeStatus: 'saved', isDummyPhone: true },
  { id: 'c-rahul-v', name: 'Rahul Verma', relation: 'Test Contact · Doctor', payeeStatus: 'new', isDummyPhone: true },
  { id: 'c-meera', name: 'Meera', relation: 'Saved Contact · Daughter', payeeStatus: 'saved', isDummyPhone: true },
];

export const PAYMENT_PRESETS = [
  { id: 'preset-ramesh', payee: 'Ramesh', amount: 500, isSaved: true },
  { id: 'preset-kumar', payee: 'Kumar', amount: 5000, isSaved: false },
  { id: 'preset-officer', payee: 'Unknown officer', amount: 25000, isSaved: false },
];

export const INITIAL_DEMO_HISTORY: HistoryEntry[] = [
  {
    id: 'demo-1',
    category: 'payment',
    title: 'Payment to Ramesh',
    contactName: 'Ramesh',
    amount: 500,
    status: 'Simulated',
    timestamp: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
    isDemoSeed: true,
  },
  {
    id: 'demo-2',
    category: 'payment',
    title: 'Payment to Kumar',
    contactName: 'Kumar',
    amount: 5000,
    status: 'Paused',
    timestamp: new Date(Date.now() - 1000 * 60 * 110).toISOString(),
    isDemoSeed: true,
  },
  {
    id: 'demo-3',
    category: 'communication',
    title: 'Message to Rahul',
    contactName: 'Rahul',
    status: 'Opened',
    timestamp: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
    isDemoSeed: true,
  },
  {
    id: 'demo-4',
    category: 'form',
    title: 'Bank address form',
    status: 'Saved',
    timestamp: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
    isDemoSeed: true,
  },
  {
    id: 'demo-5',
    category: 'communication',
    title: 'Call to Rahul',
    contactName: 'Rahul',
    status: 'Opened',
    timestamp: new Date(Date.now() - 1000 * 60 * 320).toISOString(),
    isDemoSeed: true,
  },
];

export interface SampleFormTemplate {
  id: string;
  titleKey: string;
  fields: FormFieldDef[];
}

export const SAMPLE_FORM_TEMPLATES: SampleFormTemplate[] = [
  {
    id: 'bank_address',
    titleKey: 'form_bank_address',
    fields: [
      { id: 'fullName', labelKey: 'field_full_name', type: 'text', spellFriendly: true },
      { id: 'accountLast4', labelKey: 'field_account_ref', type: 'number' },
      { id: 'newAddress', labelKey: 'field_new_address', type: 'address', spellFriendly: true },
      { id: 'pinCode', labelKey: 'field_pincode', type: 'number' },
      { id: 'landmark', labelKey: 'field_landmark', type: 'text', optional: true },
    ],
  },
  {
    id: 'ration_member',
    titleKey: 'form_ration_member',
    fields: [
      { id: 'headName', labelKey: 'field_head_name', type: 'text', spellFriendly: true },
      { id: 'cardRef', labelKey: 'field_ration_ref', type: 'number' },
      { id: 'memberName', labelKey: 'field_member_name', type: 'text', spellFriendly: true },
      { id: 'relation', labelKey: 'field_relation', type: 'text' },
      { id: 'note', labelKey: 'field_optional_note', type: 'text', optional: true },
    ],
  },
  {
    id: 'senior_pension',
    titleKey: 'form_senior_pension',
    fields: [
      { id: 'applicantName', labelKey: 'field_full_name', type: 'text', spellFriendly: true },
      { id: 'age', labelKey: 'field_age', type: 'number' },
      { id: 'address', labelKey: 'field_address', type: 'address', spellFriendly: true },
      { id: 'pensionType', labelKey: 'field_pension_type', type: 'text' },
      { id: 'nominee', labelKey: 'field_nominee', type: 'text', optional: true },
    ],
  },
  {
    id: 'hospital_reg',
    titleKey: 'form_hospital_reg',
    fields: [
      { id: 'patientName', labelKey: 'field_patient_name', type: 'text', spellFriendly: true },
      { id: 'age', labelKey: 'field_age', type: 'number' },
      { id: 'department', labelKey: 'field_department', type: 'text' },
      { id: 'symptoms', labelKey: 'field_symptoms', type: 'text', optional: true },
    ],
  },
  {
    id: 'loan_enquiry',
    titleKey: 'form_loan_enquiry',
    fields: [
      { id: 'applicantName', labelKey: 'field_full_name', type: 'text', spellFriendly: true },
      { id: 'loanPurpose', labelKey: 'field_loan_purpose', type: 'text' },
      { id: 'requestedAmount', labelKey: 'field_requested_amount', type: 'number' },
      { id: 'preferredBranch', labelKey: 'field_branch', type: 'text', optional: true },
    ],
  },
];

export function matchDemoContacts(query: string): { exact: DemoContact | null; matches: DemoContact[] } {
  const clean = query.trim().toLowerCase();
  if (!clean) return { exact: null, matches: [] };
  const exact = DEMO_CONTACTS.find((c) => c.name.toLowerCase() === clean) || null;
  if (exact) return { exact, matches: [exact] };
  const matches = DEMO_CONTACTS.filter((c) => {
    const lower = c.name.toLowerCase();
    return lower.includes(clean) || clean.includes(lower.split(' ')[0]);
  });
  return { exact: matches.length === 1 ? matches[0] : null, matches };
}
