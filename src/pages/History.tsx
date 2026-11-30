import React, { useEffect, useState } from 'react';
import { Clock, Trash2, Volume2 } from 'lucide-react';
import { usePauzo } from '../context/PauzoContext';
import { AppLayout } from '../components/AppLayout';
import { AlertBanner } from '../components/AlertBanner';
import { ConfirmationDialog } from '../components/ConfirmationDialog';
import { VoiceAssistant } from '../components/VoiceAssistant';
import { HistoryCategory } from '../types/pauzo';
import { parseVoiceIntent } from '../hooks/useVoiceCommands';

type FilterType = 'all' | HistoryCategory;

export const History: React.FC = () => {
  const { history, clearHistory, askAndListen, speakPrompt, stopVoice, t } = usePauzo();
  const [filter, setFilter] = useState<FilterType>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    return () => stopVoice();
  }, [stopVoice]);

  const filtered =
    filter === 'all' ? history : history.filter((item) => item.category === filter);

  const readRecentAloud = async () => {
    if (filtered.length === 0) {
      await speakPrompt(t('history_empty'), { forceSpeak: true });
      return;
    }
    const text = filtered
      .slice(0, 6)
      .map((item) => `${item.title}, ${t(`status_${item.status}` as const)}`)
      .join('. ');
    await speakPrompt(text, { forceSpeak: true });
  };

  const handleVoiceCommand = async () => {
    const res = await askAndListen(t('history_read_aloud'), { forceSpeak: true });
    if (!res.transcript) return;
    const intent = parseVoiceIntent(res.transcript);
    if (intent.type === 'readActivity' || intent.type === 'repeat') {
      await readRecentAloud();
    } else if (/payment|பணம்|ಪಾವತಿ|చెల్లింపు|भुगतान/i.test(res.transcript)) {
      setFilter('payment');
    } else if (/message|call|செய்தி|ಸಂದೇಶ|సందేశం|संदेश/i.test(res.transcript)) {
      setFilter('communication');
    } else if (/form|படிவம்|ಫಾರ್ಮ್|ఫారమ్|फ़ॉर्म/i.test(res.transcript)) {
      setFilter('form');
    } else if (/all|அனைத்தும்|ಎಲ್ಲಾ|అన్నీ|सभी/i.test(res.transcript)) {
      setFilter('all');
    } else {
      await readRecentAloud();
    }
  };

  const filterButtons: { id: FilterType; label: string }[] = [
    { id: 'all', label: t('history_filter_all') },
    { id: 'payment', label: t('history_filter_payments') },
    { id: 'communication', label: t('history_filter_comms') },
    { id: 'form', label: t('history_filter_forms') },
  ];

  return (
    <AppLayout pageTitle={t('history_title')}>
      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 space-y-6">
        <AlertBanner tone="info" message={t('history_privacy_note')} />

        <VoiceAssistant
          onSpeakAndListen={handleVoiceCommand}
          onRepeat={readRecentAloud}
          onCancel={stopVoice}
        />

        {/* Controls & Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/12 dark:border-white/10">
            {filterButtons.map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setFilter(btn.id)}
                className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  filter === btn.id
                    ? 'bg-[#4B1F91] text-white'
                    : 'text-[#68647B] dark:text-[#C4BED9] hover:text-[#171526] dark:hover:text-white'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={readRecentAloud}
              className="min-h-[46px] px-4 py-2 rounded-2xl bg-[#F5F1FC] dark:bg-[#2B204A] text-[#4B1F91] dark:text-[#D9C8FF] font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Volume2 className="w-4 h-4" aria-hidden="true" />
              <span>{t('history_read_aloud')}</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              disabled={history.length === 0}
              className="min-h-[46px] px-4 py-2 rounded-2xl border border-[#D93636]/40 text-[#A81E1E] dark:text-[#FF9A9A] disabled:opacity-40 font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>{t('history_clear_btn')}</span>
            </button>
          </div>
        </div>

        {/* History List */}
        <section className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/12 dark:border-white/10 shadow-sm overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <Clock className="w-10 h-10 mx-auto text-[#68647B] dark:text-[#B9B3CF]" aria-hidden="true" />
              <p className="text-lg font-semibold text-[#68647B] dark:text-[#C4BED9]">{t('history_empty')}</p>
            </div>
          ) : (
            <ul className="divide-y divide-[#4B1F91]/10 dark:divide-white/10">
              {filtered.map((entry) => (
                <li
                  key={entry.id}
                  className="px-5 py-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <p className="text-lg font-bold text-[#171526] dark:text-white">
                      {entry.title}
                      {typeof entry.amount === 'number' && (
                        <span className="ml-2 font-semibold text-[#4B1F91] dark:text-[#D9C8FF] tabular-nums">
                          (₹{entry.amount.toLocaleString('en-IN')})
                        </span>
                      )}
                    </p>
                    <p className="text-sm text-[#68647B] dark:text-[#B9B3CF] tabular-nums">
                      {new Date(entry.timestamp).toLocaleString()}
                      {entry.isDemoSeed && ' · Demo'}
                    </p>
                  </div>

                  <span
                    className={`text-sm font-bold ${
                      entry.status === 'Paused' || entry.status === 'Cancelled'
                        ? 'text-[#A81E1E] dark:text-[#FF9A9A]'
                        : 'text-[#18603B] dark:text-[#7CE0AC]'
                    }`}
                  >
                    {t(`status_${entry.status}` as const)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <ConfirmationDialog
        open={confirmClear}
        title={t('history_clear_btn')}
        message={t('history_clear_confirm')}
        confirmLabel={t('yes')}
        cancelLabel={t('no')}
        tone="danger"
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          clearHistory();
          setConfirmClear(false);
        }}
      />
    </AppLayout>
  );
};
