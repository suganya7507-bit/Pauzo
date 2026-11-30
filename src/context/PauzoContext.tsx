import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  AppSettings,
  HistoryEntry,
  LanguageCode,
  PageId,
  SavedFormRecord,
  VoiceState,
} from '../types/pauzo';
import {
  loadHistory,
  loadSavedForms,
  loadSettings,
  resetDemoStorage,
  saveFormRecord,
  saveHistory,
  saveSettings,
} from '../services/localStorageService';
import { translate } from '../services/translationService';
import { TranslationKey } from '../translations/en';
import { voiceManager } from '../services/voiceManager';

interface PauzoContextValue {
  currentPage: PageId;
  pageHistory: PageId[];
  navigateTo: (page: PageId) => void;
  goBack: () => void;
  goHome: () => void;

  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  setLanguage: (lang: LanguageCode) => void;
  toggleTheme: () => void;

  history: HistoryEntry[];
  addHistoryEntry: (entry: Omit<HistoryEntry, 'id' | 'timestamp'>) => void;
  clearHistory: () => void;

  savedForms: SavedFormRecord[];
  persistSavedForm: (record: Omit<SavedFormRecord, 'id' | 'savedAt'>) => void;

  resetDemo: (resetAllSettings?: boolean) => void;

  voiceState: VoiceState;
  setVoiceState: (state: VoiceState) => void;
  transcript: string;
  setTranscript: (text: string) => void;
  transcriptMasked: boolean;
  setTranscriptMasked: (masked: boolean) => void;
  voiceErrorNotice: 'none' | 'unsupported' | 'mic-denied' | 'voice-missing' | 'offline';
  setVoiceErrorNotice: (notice: 'none' | 'unsupported' | 'mic-denied' | 'voice-missing' | 'offline') => void;
  isOnline: boolean;
  audioUnlocked: boolean;
  unlockAudio: () => void;

  speakPrompt: (text: string, options?: { langOverride?: LanguageCode; forceSpeak?: boolean }) => Promise<boolean>;
  askAndListen: (
    promptText: string,
    options?: {
      langOverride?: LanguageCode;
      listenLangOverride?: LanguageCode;
      maskTranscript?: boolean;
      forceSpeak?: boolean;
      autoListen?: boolean;
    }
  ) => Promise<{ transcript: string; errorType?: string; aborted?: boolean }>;
  stopVoice: () => void;

  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
}

const PauzoContext = createContext<PauzoContextValue | null>(null);

export const PauzoProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Always launch on Page 1 (Get Started) -> Page 2 (Language Selection) on fresh launch
  const [currentPage, setCurrentPage] = useState<PageId>('getStarted');
  const [pageHistory, setPageHistory] = useState<PageId[]>(['getStarted']);
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [savedForms, setSavedForms] = useState<SavedFormRecord[]>(() => loadSavedForms());

  const [voiceState, setVoiceState] = useState<VoiceState>('ready');
  const [transcript, setTranscript] = useState('');
  const [transcriptMasked, setTranscriptMasked] = useState(false);
  const [voiceErrorNotice, setVoiceErrorNotice] = useState<
    'none' | 'unsupported' | 'mic-denied' | 'voice-missing' | 'offline'
  >('none');
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [audioUnlocked, setAudioUnlocked] = useState(false);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  // Apply theme & text size to document root
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-text-size', settings.textSize);
    root.lang = settings.language;
  }, [settings.theme, settings.textSize, settings.language]);

  // Network online/offline listeners
  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      setVoiceErrorNotice((prev) => (prev === 'offline' ? 'none' : prev));
    };
    const onOffline = () => {
      setIsOnline(false);
      setVoiceErrorNotice('offline');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const stopVoice = useCallback(() => {
    voiceManager.cancelAll();
    setVoiceState('ready');
  }, []);

  const navigateTo = useCallback((page: PageId) => {
    // Voice lifecycle: cancel pending speech & stop recognition when leaving a page
    voiceManager.cancelAll();
    setVoiceState('ready');
    setTranscript('');
    setTranscriptMasked(false);
    setCurrentPage(page);
    setPageHistory((prev) => {
      if (prev[prev.length - 1] === page) return prev;
      return [...prev.slice(-12), page];
    });
  }, []);

  const goBack = useCallback(() => {
    voiceManager.cancelAll();
    setVoiceState('ready');
    setTranscript('');
    setTranscriptMasked(false);
    setPageHistory((prev) => {
      if (prev.length <= 1) {
        setCurrentPage('home');
        return ['home'];
      }
      const next = prev.slice(0, -1);
      setCurrentPage(next[next.length - 1]);
      return next;
    });
  }, []);

  const goHome = useCallback(() => {
    navigateTo('home');
  }, [navigateTo]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  const setLanguage = useCallback(
    (language: LanguageCode) => {
      updateSettings({ language });
    },
    [updateSettings]
  );

  const toggleTheme = useCallback(() => {
    setSettings((prev) => {
      const nextTheme = prev.theme === 'light' ? 'dark' : 'light';
      const next: AppSettings = { ...prev, theme: nextTheme };
      saveSettings(next);
      return next;
    });
  }, []);

  const addHistoryEntry = useCallback((entry: Omit<HistoryEntry, 'id' | 'timestamp'>) => {
    setHistory((prev) => {
      const nextItem: HistoryEntry = {
        ...entry,
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
      };
      const nextList = [nextItem, ...prev];
      saveHistory(nextList);
      return nextList;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    saveHistory([]);
  }, []);

  const persistSavedForm = useCallback((record: Omit<SavedFormRecord, 'id' | 'savedAt'>) => {
    const fullRecord: SavedFormRecord = {
      ...record,
      id: `form-${Date.now()}`,
      savedAt: new Date().toISOString(),
    };
    const updated = saveFormRecord(fullRecord);
    setSavedForms(updated);
  }, []);

  const resetDemo = useCallback(
    (resetAllSettings = false) => {
      voiceManager.cancelAll();
      setVoiceState('ready');
      setTranscript('');
      setTranscriptMasked(false);
      const res = resetDemoStorage(resetAllSettings);
      setSettings(res.settings);
      setHistory(res.history);
      setSavedForms(res.savedForms);
    },
    []
  );

  const unlockAudio = useCallback(() => {
    setAudioUnlocked(true);
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.getVoices();
      }
    } catch {
      // Ignore
    }
  }, []);

  const speakPrompt = useCallback(
    async (text: string, options?: { langOverride?: LanguageCode; forceSpeak?: boolean }): Promise<boolean> => {
      const s = settingsRef.current;
      if (!s.voiceGuide && !options?.forceSpeak) {
        return true;
      }
      const lang = options?.langOverride ?? s.language;
      const caps = voiceManager.getCapabilities();
      if (!caps.synthesisSupported) {
        setVoiceErrorNotice('unsupported');
        return false;
      }
      const { completed, voiceMissing } = await voiceManager.speak(text, {
        lang,
        rate: s.speechSpeed,
        onStateChange: setVoiceState,
      });
      if (voiceMissing) {
        setVoiceErrorNotice('voice-missing');
      }
      return completed;
    },
    []
  );

  const askAndListen = useCallback(
    async (
      promptText: string,
      options?: {
        langOverride?: LanguageCode;
        listenLangOverride?: LanguageCode;
        maskTranscript?: boolean;
        forceSpeak?: boolean;
        autoListen?: boolean;
      }
    ) => {
      const s = settingsRef.current;
      const speakLang = options?.langOverride ?? s.language;
      const listenLang = options?.listenLangOverride ?? speakLang;
      const shouldSpeak = s.voiceGuide || options?.forceSpeak;
      const shouldListen = options?.autoListen ?? true;

      setTranscript('');
      setTranscriptMasked(Boolean(options?.maskTranscript));

      if (!navigator.onLine) {
        setVoiceErrorNotice('offline');
      }

      const caps = voiceManager.getCapabilities();
      const willAutoListen = shouldListen && caps.recognitionSupported;

      if (shouldSpeak && promptText.trim()) {
        const res = await voiceManager.speak(promptText, {
          lang: speakLang,
          rate: s.speechSpeed,
          skipReadyOnComplete: willAutoListen,
          onStateChange: setVoiceState,
        });
        if (res.voiceMissing) {
          setVoiceErrorNotice('voice-missing');
        }
        if (!res.completed) {
          return { transcript: '', aborted: true };
        }
      }

      if (!shouldListen) {
        setVoiceState('ready');
        return { transcript: '' };
      }

      if (!caps.recognitionSupported) {
        setVoiceErrorNotice('unsupported');
        setVoiceState('ready');
        return { transcript: '', errorType: 'unsupported' };
      }

      const listenRes = await voiceManager.listen({
        lang: listenLang,
        maskTranscript: options?.maskTranscript,
        onInterim: (interim) => {
          if (!options?.maskTranscript) {
            setTranscript(interim);
          }
        },
        onStateChange: setVoiceState,
      });

      if (listenRes.errorType === 'mic-denied') {
        setVoiceErrorNotice('mic-denied');
      } else if (listenRes.errorType === 'unsupported') {
        setVoiceErrorNotice('unsupported');
      } else if (listenRes.errorType === 'network') {
        setVoiceErrorNotice('offline');
      }

      if (listenRes.transcript && !options?.maskTranscript) {
        setTranscript(listenRes.transcript);
      }
      return listenRes;
    },
    []
  );

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) => {
      return translate(settings.language, key, vars);
    },
    [settings.language]
  );

  return (
    <PauzoContext.Provider
      value={{
        currentPage,
        pageHistory,
        navigateTo,
        goBack,
        goHome,
        settings,
        updateSettings,
        setLanguage,
        toggleTheme,
        history,
        addHistoryEntry,
        clearHistory,
        savedForms,
        persistSavedForm,
        resetDemo,
        voiceState,
        setVoiceState,
        transcript,
        setTranscript,
        transcriptMasked,
        setTranscriptMasked,
        voiceErrorNotice,
        setVoiceErrorNotice,
        isOnline,
        audioUnlocked,
        unlockAudio,
        speakPrompt,
        askAndListen,
        stopVoice,
        t,
      }}
    >
      {children}
    </PauzoContext.Provider>
  );
};

export function usePauzo() {
  const ctx = useContext(PauzoContext);
  if (!ctx) throw new Error('usePauzo must be used inside PauzoProvider');
  return ctx;
}
