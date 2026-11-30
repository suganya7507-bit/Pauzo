import React, { useEffect, useRef, useState } from 'react';
import {
  AlertOctagon,
  Clock,
  EyeOff,
  Home,
  KeyRound,
  PhoneCall,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserX,
  Volume2,
} from 'lucide-react';
import { usePauzo } from '../context/PauzoContext';
import { AppLayout } from '../components/AppLayout';
import { AlertBanner } from '../components/AlertBanner';
import { ConfirmationDialog } from '../components/ConfirmationDialog';
import { VoiceStatus } from '../components/VoiceStatus';

export const Safety: React.FC = () => {
  const { settings, navigateTo, goHome, askAndListen, speakPrompt, stopVoice, t } = usePauzo();
  const [coercionRedirected, setCoercionRedirected] = useState(false);
  const [practiceResponse, setPracticeResponse] = useState<'none' | 'safe' | 'unsafe'>('none');
  const [confirmDialog, setConfirmDialog] = useState<'none' | 'trusted' | '1930' | 'noTrusted'>('none');
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    const flag = sessionStorage.getItem('pauzo_coercion_paused');
    if (flag) {
      sessionStorage.removeItem('pauzo_coercion_paused');
      setCoercionRedirected(true);
    }
    if (settings.voiceGuide) {
      speakPrompt(t('safety_main_warning'));
    }
    return () => {
      mountedRef.current = false;
      stopVoice();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signs = [
    { Icon: Clock, title: t('safety_sign_1_title'), desc: t('safety_sign_1_desc') },
    { Icon: EyeOff, title: t('safety_sign_2_title'), desc: t('safety_sign_2_desc') },
    { Icon: AlertOctagon, title: t('safety_sign_3_title'), desc: t('safety_sign_3_desc') },
    { Icon: ShieldAlert, title: t('safety_sign_4_title'), desc: t('safety_sign_4_desc') },
    { Icon: KeyRound, title: t('safety_sign_5_title'), desc: t('safety_sign_5_desc') },
    { Icon: UserX, title: t('safety_sign_6_title'), desc: t('safety_sign_6_desc') },
  ];

  const handleRepeatAdvice = async () => {
    await speakPrompt(`${t('safety_main_warning')} ${t('safety_practice_explanation')}`, {
      forceSpeak: true,
    });
  };

  const runPracticeVoice = async () => {
    const res = await askAndListen(
      `${t('safety_practice_quote')} ${t('safety_practice_question')}`,
      { forceSpeak: true }
    );
    if (!mountedRef.current || !res.transcript) return;
    const lower = res.transcript.toLowerCase();
    if (/pay|send|give|transfer|கட்டு|ಪಾವತಿಸಿ|చెల్లి|भुगतान/.test(lower) && !/not|never|don't|no|வேண்டாம்|ಬೇಡ|వద్దు|नहीं/.test(lower)) {
      setPracticeResponse('unsafe');
      await speakPrompt(`${t('safety_practice_detected')} ${t('safety_practice_explanation')}`, {
        forceSpeak: true,
      });
    } else {
      setPracticeResponse('safe');
      await speakPrompt(`${t('safety_practice_detected')} ${t('safety_practice_explanation')}`, {
        forceSpeak: true,
      });
    }
  };

  return (
    <AppLayout pageTitle={t('safety_title')}>
      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 space-y-6">
        {coercionRedirected && (
          <AlertBanner tone="error" title={t('payment_paused_alert')} message={t('payment_paused_coercion_note')} />
        )}

        {/* Main Warning */}
        <section className="rounded-3xl bg-[#D93636] text-white p-6 sm:p-8 shadow-md space-y-4">
          <div className="flex items-start gap-4">
            <ShieldAlert className="w-10 h-10 shrink-0" aria-hidden="true" />
            <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
              {t('safety_main_warning')}
            </h2>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={handleRepeatAdvice}
              className="min-h-[46px] px-5 py-2.5 rounded-2xl bg-white text-[#A81E1E] font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>{t('safety_repeat_advice')}</span>
            </button>
            <button
              type="button"
              onClick={goHome}
              className="min-h-[46px] px-5 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Home className="w-4 h-4" aria-hidden="true" />
              <span>{t('home')}</span>
            </button>
          </div>
        </section>

        <VoiceStatus compact />

        {/* 6 Scam Warning Signs */}
        <section className="space-y-4">
          <h3 className="text-xl sm:text-2xl font-bold text-[#171526] dark:text-white">
            {t('safety_signs_heading')}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {signs.map(({ Icon, title, desc }, idx) => (
              <div
                key={idx}
                className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/12 dark:border-white/10 p-5 shadow-sm space-y-2.5"
              >
                <div className="w-12 h-12 rounded-2xl bg-[#FEF2F2] dark:bg-[#3A171E] text-[#D93636] dark:text-[#FF9A9A] flex items-center justify-center">
                  <Icon className="w-6 h-6" aria-hidden="true" />
                </div>
                <h4 className="text-lg font-bold text-[#171526] dark:text-white">{title}</h4>
                <p className="text-sm sm:text-base text-[#68647B] dark:text-[#C4BED9] leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Practice Scenario */}
        <section className="rounded-3xl bg-white dark:bg-[#1C1630] border-2 border-[#4B1F91]/20 dark:border-[#6529B5]/40 p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xl font-bold text-[#171526] dark:text-white">
              {t('safety_practice_title')}
            </h3>
            <button
              type="button"
              onClick={runPracticeVoice}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#4B1F91] text-white font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Volume2 className="w-4 h-4" aria-hidden="true" />
              <span>{t('tap_to_speak')}</span>
            </button>
          </div>

          <blockquote className="rounded-2xl bg-[#FEF2F2] dark:bg-[#2F1419] border border-[#D93636]/40 p-4 text-lg sm:text-xl font-bold text-[#8F1919] dark:text-[#FFB3B3]">
            {t('safety_practice_quote')}
          </blockquote>

          <p className="text-lg font-bold text-[#171526] dark:text-white">{t('safety_practice_question')}</p>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => {
                setPracticeResponse('safe');
                speakPrompt(`${t('safety_practice_detected')} ${t('safety_practice_explanation')}`);
              }}
              className="flex-1 min-h-[52px] px-5 py-3 rounded-2xl bg-[#238653] hover:bg-[#1B6B42] text-white font-bold cursor-pointer"
            >
              {t('safety_practice_btn_pause')}
            </button>
            <button
              type="button"
              onClick={() => {
                setPracticeResponse('safe');
                speakPrompt(`${t('safety_practice_detected')} ${t('safety_practice_explanation')}`);
              }}
              className="flex-1 min-h-[52px] px-5 py-3 rounded-2xl bg-[#4B1F91] hover:bg-[#3A1773] text-white font-bold cursor-pointer"
            >
              {t('safety_practice_btn_trusted')}
            </button>
            <button
              type="button"
              onClick={() => {
                setPracticeResponse('unsafe');
                speakPrompt(`${t('safety_practice_detected')} ${t('safety_practice_explanation')}`);
              }}
              className="flex-1 min-h-[52px] px-5 py-3 rounded-2xl border border-[#D93636]/45 text-[#A81E1E] dark:text-[#FF9A9A] font-bold cursor-pointer"
            >
              {t('safety_practice_btn_pay')}
            </button>
          </div>

          {practiceResponse !== 'none' && (
            <AlertBanner
              tone={practiceResponse === 'safe' ? 'warning' : 'error'}
              title={t('safety_practice_detected')}
              message={t('safety_practice_explanation')}
            />
          )}
        </section>

        {/* Trusted Person & 1930 Helpline */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/12 dark:border-white/10 p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              <UserCheck className="w-7 h-7 text-[#4B1F91] dark:text-[#D9C8FF]" aria-hidden="true" />
              <h3 className="text-xl font-bold text-[#171526] dark:text-white">
                {t('safety_trusted_heading')}
              </h3>
            </div>
            <p className="text-base text-[#68647B] dark:text-[#C4BED9]">
              {settings.trustedPerson?.name
                ? settings.trustedPerson.name
                : t('payment_no_trusted_set')}
            </p>
            <button
              type="button"
              onClick={() =>
                setConfirmDialog(settings.trustedPerson?.phone ? 'trusted' : 'noTrusted')
              }
              className="w-full min-h-[52px] px-5 py-3 rounded-2xl bg-[#4B1F91] hover:bg-[#3A1773] text-white font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <PhoneCall className="w-5 h-5" aria-hidden="true" />
              <span>
                {settings.trustedPerson?.phone ? t('mc_open_dialler') : t('nav_settings')}
              </span>
            </button>
          </div>

          <div className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#D93636]/35 p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-7 h-7 text-[#D93636]" aria-hidden="true" />
              <h3 className="text-xl font-bold text-[#171526] dark:text-white">
                {t('safety_1930_heading')}
              </h3>
            </div>
            <p className="text-base text-[#68647B] dark:text-[#C4BED9]">{t('safety_1930_desc')}</p>
            <button
              type="button"
              onClick={() => setConfirmDialog('1930')}
              className="w-full min-h-[52px] px-5 py-3 rounded-2xl bg-[#D93636] hover:bg-[#B82828] text-white font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <PhoneCall className="w-5 h-5" aria-hidden="true" />
              <span>{t('mc_open_dialler')} (1930)</span>
            </button>
          </div>
        </section>
      </div>

      <ConfirmationDialog
        open={confirmDialog === 'trusted'}
        title={t('payment_trusted_person_btn')}
        message={t('payment_confirm_call_trusted', {
          name: settings.trustedPerson?.name || '',
        })}
        confirmLabel={t('mc_open_dialler')}
        cancelLabel={t('cancel')}
        onCancel={() => setConfirmDialog('none')}
        onConfirm={() => {
          const phone = settings.trustedPerson?.phone || '';
          setConfirmDialog('none');
          if (phone) window.location.href = `tel:${phone}`;
        }}
      />

      <ConfirmationDialog
        open={confirmDialog === '1930'}
        title={t('safety_1930_heading')}
        message={t('payment_confirm_call_1930')}
        confirmLabel={t('mc_open_dialler')}
        cancelLabel={t('cancel')}
        tone="danger"
        onCancel={() => setConfirmDialog('none')}
        onConfirm={() => {
          setConfirmDialog('none');
          window.location.href = 'tel:1930';
        }}
      />

      <ConfirmationDialog
        open={confirmDialog === 'noTrusted'}
        title={t('payment_trusted_person_btn')}
        message={t('payment_no_trusted_set')}
        confirmLabel={t('nav_settings')}
        cancelLabel={t('close')}
        onCancel={() => setConfirmDialog('none')}
        onConfirm={() => {
          setConfirmDialog('none');
          navigateTo('settings');
        }}
      />
    </AppLayout>
  );
};
