import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, Volume2 } from 'lucide-react';
import { usePauzo } from '../context/PauzoContext';
import { LanguageCode } from '../types/pauzo';
import { LanguageCard } from '../components/LanguageCard';
import { VoiceStatus } from '../components/VoiceStatus';
import { BrandLogo } from '../components/BrandLogo';
import { voiceManager } from '../services/voiceManager';
import { parseVoiceIntent } from '../hooks/useVoiceCommands';
import { translate } from '../services/translationService';

const LANGUAGE_OPTIONS: {
  code: LanguageCode;
  nativeTitle: string;
  englishSubtitle: string;
  spokenPrompt: string;
}[] = [
  { code: 'en', nativeTitle: 'English', englishSubtitle: 'English', spokenPrompt: 'Say English' },
  { code: 'ta', nativeTitle: 'தமிழ்', englishSubtitle: 'Tamil', spokenPrompt: 'தமிழ்' },
  { code: 'kn', nativeTitle: 'ಕನ್ನಡ', englishSubtitle: 'Kannada', spokenPrompt: 'ಕನ್ನಡ' },
  { code: 'te', nativeTitle: 'తెలుగు', englishSubtitle: 'Telugu', spokenPrompt: 'తెలుగు' },
  { code: 'hi', nativeTitle: 'हिन्दी', englishSubtitle: 'Hindi', spokenPrompt: 'हिन्दी' },
];

export const Language: React.FC = () => {
  const {
    settings,
    setLanguage,
    navigateTo,
    setVoiceState,
    setTranscript,
    setVoiceErrorNotice,
    askAndListen,
    speakPrompt,
    stopVoice,
    voiceState,
    t,
  } = usePauzo();

  const [pendingLang, setPendingLang] = useState<LanguageCode | null>(null);
  const [attempts, setAttempts] = useState(0);
  const mountedRef = useRef(true);

  const confirmLanguageSelection = useCallback(
    async (lang: LanguageCode) => {
      setLanguage(lang);
      setPendingLang(lang);
      const confirmQuestion = translate(lang, 'lang_confirm_prompt');

      const res = await askAndListen(confirmQuestion, {
        langOverride: lang,
        listenLangOverride: lang,
        forceSpeak: true,
      });

      if (!mountedRef.current || res.aborted) return;

      if (res.transcript) {
        const intent = parseVoiceIntent(res.transcript);
        if (intent.type === 'yes' || intent.type === 'continue') {
          navigateTo('home');
          return;
        }
        if (intent.type === 'no' || intent.type === 'repeat') {
          setPendingLang(null);
          return;
        }
      }
    },
    [askAndListen, navigateTo, setLanguage]
  );

  const speakAllLanguagesAndListen = useCallback(async () => {
    setPendingLang(null);
    setTranscript('');

    const segments = LANGUAGE_OPTIONS.map((o) => ({
      text: o.spokenPrompt,
      lang: o.code,
    }));

    const completed = await voiceManager.speakSequence(segments, settings.speechSpeed, setVoiceState);
    if (!mountedRef.current || !completed) return;

    const caps = voiceManager.getCapabilities();
    if (!caps.recognitionSupported) {
      setVoiceErrorNotice('unsupported');
      setVoiceState('ready');
      return;
    }

    const listenRes = await voiceManager.listen({
      lang: 'en',
      onInterim: setTranscript,
      onStateChange: setVoiceState,
    });

    if (!mountedRef.current || listenRes.aborted) return;

    if (listenRes.errorType === 'mic-denied') {
      setVoiceErrorNotice('mic-denied');
      return;
    }

    if (listenRes.transcript) {
      setTranscript(listenRes.transcript);
      const intent = parseVoiceIntent(listenRes.transcript);
      if (intent.type === 'selectLanguage') {
        await confirmLanguageSelection(intent.language);
        return;
      }
      if (intent.type === 'repeat') {
        await speakAllLanguagesAndListen();
        return;
      }
    }

    setAttempts((prev) => prev + 1);
  }, [confirmLanguageSelection, setTranscript, setVoiceErrorNotice, setVoiceState, settings.speechSpeed]);

  useEffect(() => {
    mountedRef.current = true;
    if (settings.voiceGuide) {
      speakAllLanguagesAndListen();
    }
    return () => {
      mountedRef.current = false;
      stopVoice();
    };
    // Run once on fresh page entry
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCardSelect = async (code: LanguageCode) => {
    stopVoice();
    await confirmLanguageSelection(code);
  };

  return (
    <div className="min-h-screen bg-[#F7F5FC] dark:bg-[#110D1F] flex flex-col">
      <header className="pauzo-hero-gradient text-white px-5 sm:px-8 py-6">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo variant="mark" size="md" />
            <div>
              <p className="font-display font-extrabold text-xl tracking-tight">PAUZO</p>
              <p className="text-sm text-white/80">Speak. Pause. Stay safe.</p>
            </div>
          </div>

          <button
            type="button"
            onClick={speakAllLanguagesAndListen}
            className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Volume2 className="w-5 h-5" aria-hidden="true" />
            <span className="hidden sm:inline">{t('repeat')}</span>
          </button>
        </div>
      </header>

      <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8">
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="space-y-1.5">
            {/* Keep written heading in English as specified */}
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#171526] dark:text-white">
              Choose your language
            </h1>
            <p className="text-base text-[#68647B] dark:text-[#C4BED9]">{t('choose_language_sub')}</p>
          </div>

          <VoiceStatus />

          {attempts >= 2 && (
            <p className="text-sm font-medium text-[#7A5100] dark:text-[#FCD47E] bg-[#F4B740]/15 rounded-2xl px-4 py-3">
              {t('voice_fallback_prompt')}
            </p>
          )}

          {pendingLang && (
            <div
              role="region"
              aria-live="polite"
              className="rounded-3xl bg-white dark:bg-[#1C1630] border-2 border-[#FF704D] p-5 sm:p-6 shadow-md space-y-4"
            >
              <p className="text-xl font-bold text-[#171526] dark:text-white">
                {translate(pendingLang, 'lang_confirm_prompt')}
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    stopVoice();
                    navigateTo('home');
                  }}
                  className="min-h-[50px] px-7 py-3 rounded-2xl bg-[#238653] hover:bg-[#1B6B42] text-white text-lg font-bold cursor-pointer"
                >
                  {translate(pendingLang, 'yes')}
                </button>
                <button
                  type="button"
                  onClick={speakAllLanguagesAndListen}
                  className="min-h-[50px] px-7 py-3 rounded-2xl border border-[#4B1F91]/25 dark:border-white/25 text-[#171526] dark:text-white text-lg font-bold cursor-pointer"
                >
                  {translate(pendingLang, 'no')}
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {LANGUAGE_OPTIONS.map((opt) => (
              <LanguageCard
                key={opt.code}
                code={opt.code}
                nativeTitle={opt.nativeTitle}
                englishSubtitle={opt.englishSubtitle}
                selected={pendingLang === opt.code || (!pendingLang && settings.language === opt.code)}
                onSelect={() => handleCardSelect(opt.code)}
                onSpeakSample={() => speakPrompt(opt.spokenPrompt, { langOverride: opt.code, forceSpeak: true })}
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={speakAllLanguagesAndListen}
              className="min-h-[50px] px-5 py-3 rounded-2xl bg-[#4B1F91] hover:bg-[#3A1773] text-white font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Mic className="w-5 h-5" aria-hidden="true" />
              <span>{voiceState === 'listening' ? t('listening_now') : t('tap_to_speak')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                stopVoice();
                navigateTo('home');
              }}
              className="min-h-[50px] px-6 py-3 rounded-2xl bg-[#F5F1FC] dark:bg-[#2B204A] text-[#4B1F91] dark:text-[#D9C8FF] font-bold cursor-pointer"
            >
              {t('continue_label')}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
