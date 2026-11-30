import { AppSettings, HistoryEntry, SavedFormRecord } from '../types/pauzo';
import { INITIAL_DEMO_HISTORY } from './demoService';

const KEYS = {
  SETTINGS: 'pauzo_settings_v1',
  HISTORY: 'pauzo_history_v1',
  SAVED_FORMS: 'pauzo_saved_forms_v1',
};

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'en',
  theme: 'light',
  speechSpeed: 0.95,
  textSize: 'medium',
  voiceGuide: true,
  largeAmountLimit: 2000,
  trustedPerson: null,
  testNumber: '',
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      largeAmountLimit:
        typeof parsed.largeAmountLimit === 'number' && parsed.largeAmountLimit >= 100
          ? parsed.largeAmountLimit
          : DEFAULT_SETTINGS.largeAmountLimit,
      speechSpeed:
        typeof parsed.speechSpeed === 'number' && parsed.speechSpeed >= 0.5 && parsed.speechSpeed <= 1.6
          ? parsed.speechSpeed
          : DEFAULT_SETTINGS.speechSpeed,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors safely
  }
}

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(KEYS.HISTORY);
    if (!raw) return INITIAL_DEMO_HISTORY;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_DEMO_HISTORY;
  } catch {
    return INITIAL_DEMO_HISTORY;
  }
}

export function saveHistory(entries: HistoryEntry[]): void {
  try {
    // Privacy guard: only persist minimal non-sensitive fields
    const sanitized = entries.slice(0, 60).map((item) => ({
      id: item.id,
      category: item.category,
      title: item.title,
      contactName: item.contactName,
      amount: item.amount,
      status: item.status,
      timestamp: item.timestamp,
      isDemoSeed: item.isDemoSeed,
    }));
    localStorage.setItem(KEYS.HISTORY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota errors safely
  }
}

export function loadSavedForms(): SavedFormRecord[] {
  try {
    const raw = localStorage.getItem(KEYS.SAVED_FORMS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveFormRecord(record: SavedFormRecord): SavedFormRecord[] {
  const existing = loadSavedForms();
  const updated = [record, ...existing].slice(0, 20);
  try {
    localStorage.setItem(KEYS.SAVED_FORMS, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function resetDemoStorage(resetAllSettings = false): {
  settings: AppSettings;
  history: HistoryEntry[];
  savedForms: SavedFormRecord[];
} {
  const currentSettings = loadSettings();
  const nextSettings = resetAllSettings ? DEFAULT_SETTINGS : currentSettings;
  if (resetAllSettings) {
    saveSettings(DEFAULT_SETTINGS);
  }
  saveHistory(INITIAL_DEMO_HISTORY);
  try {
    localStorage.setItem(KEYS.SAVED_FORMS, JSON.stringify([]));
  } catch {
    // Ignore
  }
  return {
    settings: nextSettings,
    history: INITIAL_DEMO_HISTORY,
    savedForms: [],
  };
}
