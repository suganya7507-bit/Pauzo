import React, { useRef, useState } from 'react';
import { ArrowRight, Mic, ShieldCheck } from 'lucide-react';
import { usePauzo } from '../context/PauzoContext';
import { BrandLogo } from '../components/BrandLogo';
import { VoiceStatus } from '../components/VoiceStatus';
import { parseVoiceIntent } from '../hooks/useVoiceCommands';

export const GetStarted: React.FC = () => {
  const { navigateTo, unlockAudio, askAndListen, speakPrompt, stopVoice, voiceState, t } = usePauzo();
  const [promptActive, setPromptActive] = useState(false);
  const [stayNotice, setStayNotice] = useState('');
  const [attempts, setAttempts] = useState(0);
  const mountedRef = useRef(true);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopVoice();
    };
  }, [stopVoice]);

  const runStartVoicePrompt = async (attemptCount = 0) => {
    const res = await askAndListen(t('shall_we_start'), { forceSpeak: true });
    if (!mountedRef.current || res.aborted) return;

    if (res.transcript) {
      const intent = parseVoiceIntent(res.transcript);
      if (intent.type === 'yes' || intent.type === 'continue') {
        navigateTo('language');
        return;
      }
      if (intent.type === 'no' || intent.type === 'stop') {
        setStayNotice(t('welcome_stay_prompt'));
        await speakPrompt(t('welcome_stay_prompt'), { forceSpeak: true });
        return;
      }
      if (intent.type === 'repeat') {
        await runStartVoicePrompt(attemptCount);
        return;
      }
    }

    // Never treat unclear speech as Yes
    if (attemptCount < 1 && !res.errorType) {
      setAttempts(attemptCount + 1);
      await speakPrompt(t('voice_unclear_repeat'), { forceSpeak: true });
      await runStartVoicePrompt(attemptCount + 1);
    } else {
      setAttempts(2);
    }
  };

  const handleGetStartedClick = async () => {
    unlockAudio();
    setStayNotice('');
    setPromptActive(true);
    await runStartVoicePrompt(0);
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-[#29136F] via-[#4B1F91] to-[#F7F5FC] dark:to-[#110D1F] p-4 sm:p-8 justify-center items-center">
      <div className="w-full max-w-xl rounded-[2rem] bg-white dark:bg-[#1C1630] border border-white/20 shadow-[0_24px_60px_rgba(41,19,111,0.35)] p-6 sm:p-10 text-center space-y-6">
        <div className="flex justify-center">
          <BrandLogo variant="full" size="lg" />
        </div>

        <div className="space-y-3">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#4B1F91] dark:text-[#E5DBFF]">
            {t('app_name')}
          </h1>
          <p className="text-lg font-semibold text-[#6529B5] dark:text-[#C5B0FF]">{t('tagline')}</p>
          <div className="inline-flex items-center gap-2 rounded-2xl bg-[#F5F1FC] dark:bg-[#2B204A] px-4 py-2.5 text-[#4B1F91] dark:text-[#E5DBFF] font-bold text-lg">
            <ShieldCheck className="w-5 h-5 text-[#FF704D] shrink-0" aria-hidden="true" />
            <span>{t('core_message')}</span>
          </div>
          <p className="text-base sm:text-lg text-[#68647B] dark:text-[#C4BED9] max-w-md mx-auto leading-relaxed">
            {t('welcome_supporting')}
          </p>
        </div>

        {!promptActive ? (
          <button
            type="button"
            onClick={handleGetStartedClick}
            className="w-full min-h-[58px] px-6 py-4 rounded-2xl bg-[#4B1F91] hover:bg-[#3A1773] text-white text-lg sm:text-xl font-bold inline-flex items-center justify-center gap-3 shadow-lg transition-transform active:scale-[0.98] cursor-pointer"
          >
            <span>{t('lets_get_started')}</span>
            <ArrowRight className="w-6 h-6" aria-hidden="true" />
          </button>
        ) : (
          <div className="space-y-4 text-left pt-2">
            <VoiceStatus />

            <div className="rounded-2xl border border-[#4B1F91]/15 dark:border-white/15 bg-[#FAF8FE] dark:bg-[#231942] p-5 text-center space-y-4">
              <p className="text-2xl font-bold text-[#171526] dark:text-white">{t('shall_we_start')}</p>

              {stayNotice && (
                <p className="text-base text-[#4B1F91] dark:text-[#D9C8FF] font-medium">{stayNotice}</p>
              )}

              {attempts >= 2 && (
                <p className="text-sm text-[#7A5100] dark:text-[#FCD47E] bg-[#F4B740]/15 rounded-xl px-3 py-2">
                  {t('voice_fallback_prompt')}
                </p>
              )}

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    stopVoice();
                    navigateTo('language');
                  }}
                  className="min-h-[54px] px-5 py-3 rounded-2xl bg-[#238653] hover:bg-[#1B6B42] text-white text-lg font-bold cursor-pointer"
                >
                  {t('yes')}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setStayNotice(t('welcome_stay_prompt'));
                    await speakPrompt(t('welcome_stay_prompt'), { forceSpeak: true });
                  }}
                  className="min-h-[54px] px-5 py-3 rounded-2xl border border-[#4B1F91]/25 dark:border-white/25 bg-white dark:bg-[#1C1630] text-[#171526] dark:text-white text-lg font-bold cursor-pointer"
                >
                  {t('no')}
                </button>
              </div>

              <button
                type="button"
                onClick={() => runStartVoicePrompt(attempts)}
                className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold text-[#4B1F91] dark:text-[#D9C8FF] hover:bg-[#F5F1FC] dark:hover:bg-white/10 inline-flex items-center gap-2 cursor-pointer"
              >
                <Mic className="w-4 h-4" aria-hidden="true" />
                <span>{voiceState === 'listening' ? t('listening_now') : t('tap_to_speak')}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
