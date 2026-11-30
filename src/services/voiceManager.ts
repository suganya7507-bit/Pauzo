import { LanguageCode, VoiceState } from '../types/pauzo';
import { LANGUAGE_SPEECH_CODES } from './demoService';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

export interface VoiceCapabilities {
  synthesisSupported: boolean;
  recognitionSupported: boolean;
  voicesLoaded: boolean;
  hasVoiceForLanguage: (lang: LanguageCode) => boolean;
}

export interface SpeakOptions {
  lang: LanguageCode;
  rate?: number;
  skipReadyOnComplete?: boolean;
  onStateChange?: (state: VoiceState) => void;
}

export interface ListenOptions {
  lang: LanguageCode;
  maskTranscript?: boolean;
  timeoutMs?: number;
  onInterim?: (text: string) => void;
  onStateChange?: (state: VoiceState) => void;
}

export interface ListenResult {
  transcript: string;
  aborted?: boolean;
  errorType?: 'unsupported' | 'mic-denied' | 'no-speech' | 'network' | 'aborted' | 'unknown';
}

class CentralVoiceManager {
  private sessionCounter = 0;
  private activeRecognition: SpeechRecognitionInstance | null = null;
  private isSpeakingFlag = false;
  private isListeningFlag = false;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private voicesReady = false;
  private lastCommandFingerprint = '';
  private lastCommandTimestamp = 0;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.refreshVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', () => {
        this.refreshVoices();
      });
    }
  }

  private refreshVoices(): void {
    try {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        this.cachedVoices = voices;
        this.voicesReady = true;
      }
    } catch {
      // Ignore browser voice enumeration errors
    }
  }

  private getRecognitionCtor(): SpeechRecognitionCtor | null {
    if (typeof window === 'undefined') return null;
    const w = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    return w.SpeechRecognition || w.webkitSpeechRecognition || null;
  }

  public getCapabilities(): VoiceCapabilities {
    const synthesisSupported = typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
    const recognitionSupported = Boolean(this.getRecognitionCtor());
    if (synthesisSupported && !this.voicesReady) {
      this.refreshVoices();
    }
    return {
      synthesisSupported,
      recognitionSupported,
      voicesLoaded: this.voicesReady,
      hasVoiceForLanguage: (lang: LanguageCode) => {
        if (!synthesisSupported) return false;
        if (this.cachedVoices.length === 0) return true; // Voices not yet populated; allow graceful attempt
        const bcp = LANGUAGE_SPEECH_CODES[lang].toLowerCase();
        const short = lang.toLowerCase();
        return this.cachedVoices.some(
          (v) => v.lang.toLowerCase() === bcp || v.lang.toLowerCase().startsWith(`${short}-`) || v.lang.toLowerCase() === short
        );
      },
    };
  }

  public async waitForVoices(maxWaitMs = 600): Promise<void> {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    this.refreshVoices();
    if (this.cachedVoices.length > 0) return;

    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, maxWaitMs);
      const handler = () => {
        this.refreshVoices();
        clearTimeout(timer);
        window.speechSynthesis.removeEventListener?.('voiceschanged', handler);
        resolve();
      };
      window.speechSynthesis.addEventListener?.('voiceschanged', handler);
    });
  }

  public getSessionId(): number {
    return this.sessionCounter;
  }

  public isActiveSession(sessionId: number): boolean {
    return sessionId === this.sessionCounter;
  }

  public isSpeaking(): boolean {
    return this.isSpeakingFlag;
  }

  public isListening(): boolean {
    return this.isListeningFlag;
  }

  public cancelAll(): void {
    this.sessionCounter += 1;
    this.isSpeakingFlag = false;
    this.isListeningFlag = false;

    if (this.activeRecognition) {
      try {
        this.activeRecognition.onresult = null;
        this.activeRecognition.onerror = null;
        this.activeRecognition.onend = null;
        this.activeRecognition.abort();
      } catch {
        // Ignore abort errors
      }
      this.activeRecognition = null;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore synthesis cancel errors
      }
    }
  }

  public stopListeningOnly(): void {
    this.isListeningFlag = false;
    if (this.activeRecognition) {
      try {
        this.activeRecognition.stop();
      } catch {
        // Ignore stop errors
      }
      this.activeRecognition = null;
    }
  }

  public isDuplicateCommand(commandText: string): boolean {
    const normalized = commandText.trim().toLowerCase();
    const now = Date.now();
    if (normalized && normalized === this.lastCommandFingerprint && now - this.lastCommandTimestamp < 1200) {
      return true;
    }
    this.lastCommandFingerprint = normalized;
    this.lastCommandTimestamp = now;
    return false;
  }

  public async speak(text: string, options: SpeakOptions): Promise<{ completed: boolean; voiceMissing: boolean }> {
    if (!text.trim()) return { completed: true, voiceMissing: false };

    // Always cancel any existing speech or recognition before starting new speech
    this.cancelAll();
    const mySession = this.sessionCounter;

    if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      options.onStateChange?.('ready');
      return { completed: false, voiceMissing: true };
    }

    await this.waitForVoices();
    if (!this.isActiveSession(mySession)) {
      return { completed: false, voiceMissing: false };
    }

    const targetBcp = LANGUAGE_SPEECH_CODES[options.lang];
    const shortLang = options.lang.toLowerCase();
    const matchedVoice =
      this.cachedVoices.find((v) => v.lang.toLowerCase() === targetBcp.toLowerCase()) ||
      this.cachedVoices.find((v) => v.lang.toLowerCase().startsWith(`${shortLang}-`)) ||
      this.cachedVoices.find((v) => v.lang.toLowerCase() === shortLang) ||
      null;

    const voiceMissing = this.cachedVoices.length > 0 && !matchedVoice;

    this.isSpeakingFlag = true;
    options.onStateChange?.('speaking');

    return new Promise((resolve) => {
      let settled = false;
      const finish = (completed: boolean) => {
        if (settled) return;
        settled = true;
        this.isSpeakingFlag = false;
        if (this.isActiveSession(mySession) && !(completed && options.skipReadyOnComplete)) {
          options.onStateChange?.('ready');
        }
        resolve({ completed, voiceMissing });
      };

      try {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = targetBcp;
        utterance.rate = options.rate ?? 0.95;
        utterance.pitch = 1.0;
        if (matchedVoice) {
          utterance.voice = matchedVoice;
        }

        // Safety fallback timer in case browser TTS stalls without firing onend
        const estimatedMs = Math.max(4000, Math.min(22000, text.length * 145 + 2500));
        const safetyTimer = setTimeout(() => finish(true), estimatedMs);

        utterance.onend = () => {
          clearTimeout(safetyTimer);
          finish(this.isActiveSession(mySession));
        };

        utterance.onerror = () => {
          clearTimeout(safetyTimer);
          finish(false);
        };

        window.speechSynthesis.speak(utterance);
      } catch {
        finish(false);
      }
    });
  }

  public async speakSequence(
    segments: { text: string; lang: LanguageCode }[],
    rate = 0.95,
    onStateChange?: (state: VoiceState) => void
  ): Promise<boolean> {
    this.cancelAll();
    const mySession = this.sessionCounter;
    await this.waitForVoices();
    if (!this.isActiveSession(mySession)) return false;

    for (const seg of segments) {
      if (!this.isActiveSession(mySession)) return false;
      await this.speakSegmentInSession(mySession, seg.text, seg.lang, rate, onStateChange);
    }
    if (this.isActiveSession(mySession)) {
      onStateChange?.('ready');
    }
    return this.isActiveSession(mySession);
  }

  private speakSegmentInSession(
    sessionId: number,
    text: string,
    lang: LanguageCode,
    rate: number,
    onStateChange?: (state: VoiceState) => void
  ): Promise<void> {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !this.isActiveSession(sessionId)) {
      return Promise.resolve();
    }
    const targetBcp = LANGUAGE_SPEECH_CODES[lang];
    const shortLang = lang.toLowerCase();
    const matchedVoice =
      this.cachedVoices.find((v) => v.lang.toLowerCase() === targetBcp.toLowerCase()) ||
      this.cachedVoices.find((v) => v.lang.toLowerCase().startsWith(`${shortLang}-`)) ||
      null;

    this.isSpeakingFlag = true;
    onStateChange?.('speaking');

    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        this.isSpeakingFlag = false;
        resolve();
      };
      try {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = targetBcp;
        u.rate = rate;
        if (matchedVoice) u.voice = matchedVoice;
        const timer = setTimeout(done, Math.max(3000, text.length * 140 + 2000));
        u.onend = () => {
          clearTimeout(timer);
          done();
        };
        u.onerror = () => {
          clearTimeout(timer);
          done();
        };
        window.speechSynthesis.speak(u);
      } catch {
        done();
      }
    });
  }

  public listen(options: ListenOptions): Promise<ListenResult> {
    // Strictly never listen while speaking
    if (this.isSpeakingFlag) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }
      this.isSpeakingFlag = false;
    }

    // Prevent multiple simultaneous recognition sessions
    this.stopListeningOnly();
    const mySession = this.sessionCounter;

    const RecognitionCtor = this.getRecognitionCtor();
    if (!RecognitionCtor) {
      options.onStateChange?.('error');
      return Promise.resolve({ transcript: '', errorType: 'unsupported' });
    }

    return new Promise((resolve) => {
      let resolved = false;
      let latestTranscript = '';

      const finish = (result: ListenResult) => {
        if (resolved) return;
        resolved = true;
        this.isListeningFlag = false;
        this.activeRecognition = null;
        if (!this.isActiveSession(mySession)) {
          resolve({ transcript: '', aborted: true, errorType: 'aborted' });
          return;
        }
        resolve(result);
      };

      try {
        const rec = new RecognitionCtor();
        this.activeRecognition = rec;
        this.isListeningFlag = true;
        rec.lang = LANGUAGE_SPEECH_CODES[options.lang];
        rec.interimResults = !options.maskTranscript;
        rec.continuous = false;
        rec.maxAlternatives = 1;

        options.onStateChange?.('listening');

        const timeoutMs = options.timeoutMs ?? 9000;
        const timeoutHandle = setTimeout(() => {
          try {
            rec.stop();
          } catch {
            // Ignore
          }
          if (latestTranscript.trim()) {
            finish({ transcript: latestTranscript.trim() });
          } else {
            options.onStateChange?.('error');
            finish({ transcript: '', errorType: 'no-speech' });
          }
        }, timeoutMs);

        rec.onresult = (event) => {
          if (!this.isActiveSession(mySession)) return;
          let interim = '';
          let finalStr = '';
          for (let i = 0; i < event.results.length; i += 1) {
            const res = event.results[i];
            const piece = res[0]?.transcript || '';
            if (res.isFinal) {
              finalStr += ` ${piece}`;
            } else {
              interim += ` ${piece}`;
            }
          }
          const combined = (finalStr || interim).trim();
          latestTranscript = combined;

          if (!options.maskTranscript && combined) {
            options.onInterim?.(combined);
          }

          if (finalStr.trim()) {
            clearTimeout(timeoutHandle);
            options.onStateChange?.('understanding');
            finish({ transcript: finalStr.trim() });
          }
        };

        rec.onerror = (event) => {
          clearTimeout(timeoutHandle);
          const err = event.error;
          if (err === 'not-allowed' || err === 'service-not-allowed') {
            options.onStateChange?.('error');
            finish({ transcript: '', errorType: 'mic-denied' });
          } else if (err === 'no-speech') {
            options.onStateChange?.('error');
            finish({ transcript: '', errorType: 'no-speech' });
          } else if (err === 'network') {
            options.onStateChange?.('error');
            finish({ transcript: '', errorType: 'network' });
          } else if (err === 'aborted') {
            finish({ transcript: '', aborted: true, errorType: 'aborted' });
          } else {
            options.onStateChange?.('error');
            finish({ transcript: '', errorType: 'unknown' });
          }
        };

        rec.onend = () => {
          clearTimeout(timeoutHandle);
          if (!resolved) {
            if (latestTranscript.trim()) {
              options.onStateChange?.('understanding');
              finish({ transcript: latestTranscript.trim() });
            } else {
              options.onStateChange?.('ready');
              finish({ transcript: '', errorType: 'no-speech' });
            }
          }
        };

        rec.start();
      } catch {
        options.onStateChange?.('error');
        finish({ transcript: '', errorType: 'unknown' });
      }
    });
  }
}

export const voiceManager = new CentralVoiceManager();
