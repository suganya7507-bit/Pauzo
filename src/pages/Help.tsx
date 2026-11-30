import React, { useEffect } from 'react';
import {
  ArrowRight,
  CreditCard,
  FileText,
  Info,
  MessageSquare,
  Mic,
  Phone,
  Play,
} from 'lucide-react';
import { usePauzo } from '../context/PauzoContext';
import { AppLayout } from '../components/AppLayout';
import { AlertBanner } from '../components/AlertBanner';
import { VoiceStatus } from '../components/VoiceStatus';
import { PageId } from '../types/pauzo';

export const Help: React.FC = () => {
  const { settings, navigateTo, speakPrompt, stopVoice, t } = usePauzo();

  useEffect(() => {
    if (settings.voiceGuide) {
      speakPrompt(t('help_question'));
    }
    return () => stopVoice();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sections: {
    id: string;
    title: string;
    targetPage: PageId;
    Icon: React.ComponentType<{ className?: string }>;
    commands: string[];
  }[] = [
    {
      id: 'payments',
      title: t('card_payments_title'),
      targetPage: 'payments',
      Icon: CreditCard,
      commands: [t('help_cmd_pay_1'), t('help_cmd_pay_2'), t('help_cmd_pay_3')],
    },
    {
      id: 'message',
      title: t('mc_choice_message'),
      targetPage: 'messageCall',
      Icon: MessageSquare,
      commands: [t('help_cmd_msg_1'), t('help_cmd_msg_2')],
    },
    {
      id: 'call',
      title: t('mc_choice_call'),
      targetPage: 'messageCall',
      Icon: Phone,
      commands: [t('help_cmd_call_1')],
    },
    {
      id: 'forms',
      title: t('card_forms_title'),
      targetPage: 'forms',
      Icon: FileText,
      commands: [t('help_cmd_form_1'), t('help_cmd_form_2')],
    },
  ];

  return (
    <AppLayout pageTitle={t('help_title')}>
      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 space-y-6">
        <div className="space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#171526] dark:text-white">
            {t('help_question')}
          </h2>
          <VoiceStatus compact />
        </div>

        {/* 4 Help Sections with Play & Try It buttons */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {sections.map(({ id, title, targetPage, Icon, commands }) => (
            <section
              key={id}
              className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/12 dark:border-white/10 p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-4"
            >
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#F5F1FC] dark:bg-[#2B204A] text-[#4B1F91] dark:text-[#D9C8FF] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-xl font-bold text-[#171526] dark:text-white">{title}</h3>
                </div>

                <ul className="space-y-2.5">
                  {commands.map((cmd, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between gap-2 rounded-2xl bg-[#FAF9FE] dark:bg-[#130E24] border border-[#4B1F91]/10 dark:border-white/10 px-3.5 py-2.5"
                    >
                      <span className="text-sm sm:text-base font-medium text-[#171526] dark:text-white">
                        &ldquo;{cmd}&rdquo;
                      </span>
                      <button
                        type="button"
                        onClick={() => speakPrompt(cmd, { forceSpeak: true })}
                        aria-label={`${t('play')}: ${cmd}`}
                        className="min-h-[40px] min-w-[40px] rounded-xl bg-[#4B1F91] hover:bg-[#3A1773] text-white flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Play className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => navigateTo(targetPage)}
                className="w-full min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#F5F1FC] dark:bg-[#2B204A] hover:bg-[#4B1F91] hover:text-white text-[#4B1F91] dark:text-[#D9C8FF] font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>{t('try_it')}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </section>
          ))}
        </div>

        {/* Microphone Help */}
        <section className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/12 dark:border-white/10 p-6 shadow-sm space-y-3">
          <div className="flex items-center gap-3">
            <Mic className="w-6 h-6 text-[#4B1F91] dark:text-[#D9C8FF]" aria-hidden="true" />
            <h3 className="text-xl font-bold text-[#171526] dark:text-white">{t('help_mic_title')}</h3>
          </div>
          <p className="text-base text-[#68647B] dark:text-[#C4BED9] leading-relaxed">
            {t('help_mic_steps')}
          </p>
        </section>

        {/* Privacy Explanation */}
        <section className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/12 dark:border-white/10 p-6 shadow-sm space-y-3">
          <div className="flex items-center gap-3">
            <Info className="w-6 h-6 text-[#4B1F91] dark:text-[#D9C8FF]" aria-hidden="true" />
            <h3 className="text-xl font-bold text-[#171526] dark:text-white">{t('help_privacy_title')}</h3>
          </div>
          <AlertBanner tone="info" message={t('help_privacy_notice')} />
          <p className="text-base text-[#68647B] dark:text-[#C4BED9]">{t('help_privacy_safeword')}</p>
        </section>
      </div>
    </AppLayout>
  );
};
