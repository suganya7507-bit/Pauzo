export type LanguageCode = 'en' | 'ta' | 'kn' | 'te' | 'hi';

export type PageId =
  | 'getStarted'
  | 'language'
  | 'home'
  | 'payments'
  | 'messageCall'
  | 'forms'
  | 'safety'
  | 'help'
  | 'history'
  | 'settings';

export type VoiceState =
  | 'ready'
  | 'speaking'
  | 'listening'
  | 'understanding'
  | 'confirming'
  | 'completed'
  | 'error';

export type ThemeMode = 'light' | 'dark';

export type TextSize = 'small' | 'medium' | 'large' | 'xlarge';

export type HistoryStatus = 'Opened' | 'Saved' | 'Simulated' | 'Cancelled' | 'Paused';

export type HistoryCategory = 'payment' | 'communication' | 'form';

export interface HistoryEntry {
  id: string;
  category: HistoryCategory;
  title: string;
  contactName?: string;
  amount?: number;
  status: HistoryStatus;
  timestamp: string;
  isDemoSeed?: boolean;
}

export type PaymentWorkflowState =
  | 'idle'
  | 'collectingPayee'
  | 'collectingAmount'
  | 'reviewingDetails'
  | 'largeAmountWarning'
  | 'newPayeeWarning'
  | 'checkingPayee'
  | 'checkingAmount'
  | 'checkingSafeWord'
  | 'checkingPressure'
  | 'finalConfirmation'
  | 'safetySummary'
  | 'simulatedPayment'
  | 'paused'
  | 'cancelled';

export type SafetyCheckStatus = 'waiting' | 'active' | 'passed' | 'failed';

export interface PaymentSafetyChecks {
  payeeCheck: SafetyCheckStatus;
  amountCheck: SafetyCheckStatus;
  safeWordCheck: SafetyCheckStatus;
  pressureCheck: SafetyCheckStatus;
}

export type MessageWorkflowState =
  | 'choosingAction'
  | 'selectingContact'
  | 'disambiguatingContact'
  | 'collectingMessage'
  | 'reviewingMessage'
  | 'selectingApplication'
  | 'confirmingOpen'
  | 'opened'
  | 'confirmingCall'
  | 'callOpened';

export type FormWorkflowState =
  | 'selectingForm'
  | 'creatingCustom'
  | 'confirmingCustomFields'
  | 'uploadingImage'
  | 'collectingFields'
  | 'reviewingAnswers'
  | 'editingAnswer'
  | 'confirmingForm'
  | 'saved'
  | 'cancelled';

export interface TrustedPerson {
  name: string;
  phone: string;
  consented: boolean;
}

export interface AppSettings {
  language: LanguageCode;
  theme: ThemeMode;
  speechSpeed: number;
  textSize: TextSize;
  voiceGuide: boolean;
  largeAmountLimit: number;
  trustedPerson: TrustedPerson | null;
  testNumber: string;
}

export interface DemoContact {
  id: string;
  name: string;
  relation: string;
  payeeStatus: 'saved' | 'new' | 'unknown';
  isDummyPhone?: boolean;
}

export interface FormFieldDef {
  id: string;
  labelKey?: string;
  customLabel?: string;
  type: 'text' | 'number' | 'address' | 'date';
  optional?: boolean;
  spellFriendly?: boolean;
}

export interface SavedFormRecord {
  id: string;
  formTitle: string;
  savedAt: string;
  fields: { label: string; value: string; skipped?: boolean }[];
}
