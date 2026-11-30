import React, { useEffect, useRef, useState } from 'react';
import {
  ClipboardCheck,
  CreditCard,
  Moon,
  PhoneCall,
  Play,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { usePauzo } from '../context/PauzoContext';
import { AppLayout } from '../components/AppLayout';
import { BrandLogo } from '../components/BrandLogo';
import { MicrophoneButton } from '../components/MicrophoneButton';
import { FeatureCard } from '../components/FeatureCard';
import { VoiceStatus } from '../components/VoiceStatus';
import { parseVoiceIntent } from '../hooks/useVoiceCommands';

export const Home: React.FC = () => {
  const {
    settings,
    toggleTheme,
    navigateTo,
    history,
    voiceState,
    askAndListen,
    speakPrompt,
    stopVoice,
    t,
  } = usePauzo();

  const [showDemoTour, setShowDemoTour] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopVoice();
    };
  }, [stopVoice]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return t('greeting_morning');
    if (hour < 17) return t('greeting_afternoon');
    return t('greeting_evening');
  };

  const handleHomeMic = async () => {
    setStatusMessage('');
    const promptText = t('how_can_i_help');
    const res = await askAndListen(promptText, { forceSpeak: true });
    if (!mountedRef.current || res.aborted) return;

    if (!res.transcript) return;

    const intent = parseVoiceIntent(res.transcript);
    if (intent.type === 'navigate') {
      navigateTo(intent.page);
      return;
    }
    if (intent.type === 'help') {
      navigateTo('help');
      return;
    }
    if (intent.type === 'readActivity') {
      navigateTo('history');
      return;
    }
    if (intent.type === 'repeat') {
      await handleHomeMic();
      return;
    }

    // Check keywords for payment/message/call/forms/safety
    const lower = res.transcript.toLowerCase();
    if (/pay|rupee|money|ரூபாய்|ಪಾವತಿ|చెల్లింపు|भुगतान/.test(lower)) {
      navigateTo('payments');
      return;
    }
    if (/message|call|sms|whatsapp|செய்தி|ಅழைப்பு|ಸಂದೇಶ|సందేశం|संदेश|कॉल/.test(lower)) {
      navigateTo('messageCall');
      return;
    }
    if (/form|address|pension|படிவம்|ಫಾರ್ಮ್|ఫారమ్|फ़ॉर्म/.test(lower)) {
      navigateTo('forms');
      return;
    }
    if (/safe|scam|police|help|பாதுகாப்பு|ಸುರಕ್ಷತೆ|భద్రత|सुरक्षा/.test(lower)) {
      navigateTo('safety');
      return;
    }

    setStatusMessage(t('voice_unclear_repeat'));
    await speakPrompt(t('voice_unclear_repeat'));
  };

  const launchGuidedDemo = (targetPage: 'payments' | 'safety' | 'forms', preset?: string) => {
    if (preset) {
      sessionStorage.setItem('pauzo_demo_preset', preset);
    } else {
      sessionStorage.removeItem('pauzo_demo_preset');
    }
    setShowDemoTour(false);
    navigateTo(targetPage);
  };

  const recentThree = history.slice(0, 3);

  return (
    <AppLayout showSubHeader={false}>
      {/* Purple Gradient Hero Header matching Dashboard Design Reference */}
      <section className="pauzo-hero-gradient text-white px-5 sm:px-8 pt-6 pb-16 rounded-b-[2.25rem] shadow-md">
        <div className="max-w-5xl mx-auto space-y-6">
          {/* Top Bar inside Hero */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <BrandLogo variant="mark" size="sm" />
              <span className="font-display text-2xl font-extrabold tracking-tight">Pauzo</span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigateTo('language')}
                aria-label={t('settings_language')}
                className="min-h-[40px] min-w-[44px] px-3 rounded-full border border-white/30 bg-white/10 hover:bg-white/20 text-sm font-bold uppercase transition-colors cursor-pointer"
              >
                {settings.language.toUpperCase()}
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={settings.theme === 'dark'}
                aria-label={t('settings_theme')}
                onClick={toggleTheme}
                className="w-16 h-9 rounded-full bg-white/20 border border-white/25 p-1 flex items-center transition-colors cursor-pointer relative"
              >
                <span
                  className={`w-7 h-7 rounded-full bg-white text-[#4B1F91] shadow flex items-center justify-center transition-transform duration-150 ${
                    settings.theme === 'dark' ? 'translate-x-7' : 'translate-x-0'
                  }`}
                >
                  {settings.theme === 'dark' ? (
                    <Moon className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Sun className="w-4 h-4" aria-hidden="true" />
                  )}
                </span>
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <p className="text-lg sm:text-xl text-white/85 font-medium">{getGreeting()}</p>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{t('how_can_i_help')}</h1>
          </div>
        </div>
      </section>

      {/* Main Content pulled up over curved hero */}
      <div className="max-w-5xl mx-auto px-4 sm:px-8 -mt-10 space-y-8">
        {/* Large Glowing Microphone Orb */}
        <div className="flex flex-col items-center">
          <MicrophoneButton
            voiceState={voiceState}
            label={t('tap_to_speak')}
            listeningLabel={t('listening_now')}
            onClick={handleHomeMic}
            size="lg"
          />
        </div>

        {(voiceState !== 'ready' || statusMessage) && (
          <div className="max-w-2xl mx-auto space-y-2">
            <VoiceStatus compact />
            {statusMessage && (
              <p className="text-center text-sm font-medium text-[#68647B] dark:text-[#C4BED9]">
                {statusMessage}
              </p>
            )}
          </div>
        )}

        {/* 4 Large Feature Cards (2x2 Grid matching Reference) */}
        <section aria-label="Main Actions" className="grid grid-cols-2 gap-4 sm:gap-5">
          <FeatureCard
            title={t('card_payments_title')}
            subtitle={t('card_payments_sub')}
            icon={<CreditCard className="w-6 h-6" aria-hidden="true" />}
            onClick={() => navigateTo('payments')}
          />
          <FeatureCard
            title={t('card_message_title')}
            subtitle={t('card_message_sub')}
            icon={<PhoneCall className="w-6 h-6" aria-hidden="true" />}
            onClick={() => navigateTo('messageCall')}
          />
          <FeatureCard
            title={t('card_forms_title')}
            subtitle={t('card_forms_sub')}
            icon={<ClipboardCheck className="w-6 h-6" aria-hidden="true" />}
            onClick={() => navigateTo('forms')}
          />
          <FeatureCard
            title={t('card_safety_title')}
            subtitle={t('card_safety_sub')}
            icon={<ShieldCheck className="w-6 h-6" aria-hidden="true" />}
            onClick={() => navigateTo('safety')}
          />
        </section>

        {/* Try Demo + Recent Activity Row */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          <div className="lg:col-span-2 rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/10 dark:border-white/10 p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-[#171526] dark:text-white">
                {t('recent_activity_demo')}
              </h2>
              <button
                type="button"
                onClick={() => navigateTo('history')}
                className="min-h-[40px] px-3 py-1.5 rounded-xl text-sm font-semibold text-[#4B1F91] dark:text-[#D9C8FF] hover:bg-[#F5F1FC] dark:hover:bg-[#2B204A] cursor-pointer"
              >
                {t('nav_history')}
              </button>
            </div>

            {recentThree.length === 0 ? (
              <p className="text-base text-[#68647B] dark:text-[#B9B3CF]">{t('history_empty')}</p>
            ) : (
              <ul className="divide-y divide-[#4B1F91]/10 dark:divide-white/10">
                {recentThree.map((entry) => (
                  <li key={entry.id} className="py-3 flex items-center justify-between gap-3">
                    <span className="text-base font-semibold text-[#171526] dark:text-white">
                      {entry.title}
                    </span>
                    <span className="text-sm font-medium text-[#68647B] dark:text-[#C4BED9] shrink-0">
                      {t(`status_${entry.status}` as const)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-3xl bg-[#F5F1FC] dark:bg-[#231942] border border-[#4B1F91]/15 dark:border-[#6529B5]/35 p-5 sm:p-6 space-y-3">
            <h2 className="text-lg font-bold text-[#171526] dark:text-white">{t('try_demo')}</h2>
            <p className="text-sm text-[#68647B] dark:text-[#C4BED9] leading-relaxed">
              {t('demo_guide_desc')}
            </p>
            <button
              type="button"
              onClick={() => setShowDemoTour(true)}
              className="w-full min-h-[50px] px-5 py-3 rounded-2xl bg-[#FF704D] hover:bg-[#E85B38] text-white font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
            >
              <Play className="w-5 h-5" aria-hidden="true" />
              <span>{t('try_demo')}</span>
            </button>
          </div>
        </section>
      </div>

      {/* Interactive Guided Demo Launcher Modal */}
      {showDemoTour && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-tour-title"
        >
          <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/15 dark:border-white/10 p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="demo-tour-title" className="text-2xl font-bold text-[#171526] dark:text-white">
                  {t('demo_guide_title')}
                </h2>
                <p className="text-sm text-[#68647B] dark:text-[#C4BED9] mt-1">{t('demo_guide_desc')}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowDemoTour(false)}
                aria-label={t('close')}
                className="min-h-[44px] min-w-[44px] rounded-2xl bg-[#F5F1FC] dark:bg-[#2B204A] text-[#4B1F91] dark:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-3 pt-1">
              <button
                type="button"
                onClick={() => launchGuidedDemo('payments', 'preset-ramesh')}
                className="w-full min-h-[54px] px-4 py-3 rounded-2xl bg-[#4B1F91] hover:bg-[#3A1773] text-white font-semibold text-left cursor-pointer"
              >
                {t('demo_start_payment')}
              </button>
              <button
                type="button"
                onClick={() => launchGuidedDemo('payments', 'preset-kumar')}
                className="w-full min-h-[54px] px-4 py-3 rounded-2xl bg-[#F4B740]/20 hover:bg-[#F4B740]/30 border border-[#D99B16]/50 text-[#593D00] dark:text-[#FFE099] font-semibold text-left cursor-pointer"
              >
                {t('demo_start_scam_warning')}
              </button>
              <button
                type="button"
                onClick={() => launchGuidedDemo('safety')}
                className="w-full min-h-[54px] px-4 py-3 rounded-2xl bg-[#F5F1FC] dark:bg-[#2B204A] hover:bg-[#E9E0FA] text-[#4B1F91] dark:text-[#E5DBFF] font-semibold text-left cursor-pointer"
              >
                {t('demo_start_safety')}
              </button>
              <button
                type="button"
                onClick={() => launchGuidedDemo('forms')}
                className="w-full min-h-[54px] px-4 py-3 rounded-2xl bg-[#F5F1FC] dark:bg-[#2B204A] hover:bg-[#E9E0FA] text-[#4B1F91] dark:text-[#E5DBFF] font-semibold text-left cursor-pointer"
              >
                {t('demo_start_forms')}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
};
