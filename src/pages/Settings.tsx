import React, { useEffect, useState } from 'react';
import { CheckCircle2, RotateCcw, Save } from 'lucide-react';
import { usePauzo } from '../context/PauzoContext';
import { AppLayout } from '../components/AppLayout';
import { LanguageCard } from '../components/LanguageCard';
import { ConfirmationDialog } from '../components/ConfirmationDialog';
import { AlertBanner } from '../components/AlertBanner';
import { LanguageCode, TextSize } from '../types/pauzo';

export const Settings: React.FC = () => {
  const { settings, setLanguage, updateSettings, resetDemo, speakPrompt, stopVoice, t } = usePauzo();

  const [limitInput, setLimitInput] = useState(String(settings.largeAmountLimit));
  const [limitError, setLimitError] = useState('');

  const [trustedName, setTrustedName] = useState(settings.trustedPerson?.name || '');
  const [trustedPhone, setTrustedPhone] = useState(settings.trustedPerson?.phone || '');
  const [trustedConsent, setTrustedConsent] = useState(Boolean(settings.trustedPerson?.consented));
  const [testNumber, setTestNumber] = useState(settings.testNumber || '');

  const [savedToast, setSavedToast] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetAllPrefs, setResetAllPrefs] = useState(false);

  useEffect(() => {
    setLimitInput(String(settings.largeAmountLimit));
    setTrustedName(settings.trustedPerson?.name || '');
    setTrustedPhone(settings.trustedPerson?.phone || '');
    setTrustedConsent(Boolean(settings.trustedPerson?.consented));
    setTestNumber(settings.testNumber || '');
  }, [settings]);

  useEffect(() => {
    return () => stopVoice();
  }, [stopVoice]);

  const showToast = (msg: string) => {
    setSavedToast(msg);
    setTimeout(() => setSavedToast(''), 2800);
  };

  const languages: { code: LanguageCode; nativeTitle: string; subtitle: string }[] = [
    { code: 'en', nativeTitle: 'English', subtitle: 'English' },
    { code: 'ta', nativeTitle: 'தமிழ்', subtitle: 'Tamil' },
    { code: 'kn', nativeTitle: 'ಕನ್ನಡ', subtitle: 'Kannada' },
    { code: 'te', nativeTitle: 'తెలుగు', subtitle: 'Telugu' },
    { code: 'hi', nativeTitle: 'हिन्दी', subtitle: 'Hindi' },
  ];

  const textSizes: { id: TextSize; label: string }[] = [
    { id: 'small', label: t('settings_size_small') },
    { id: 'medium', label: t('settings_size_medium') },
    { id: 'large', label: t('settings_size_large') },
    { id: 'xlarge', label: t('settings_size_xlarge') },
  ];

  const handleSaveLimit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(limitInput);
    if (!Number.isFinite(num) || num < 100 || num > 1000000) {
      setLimitError(t('payment_invalid_amount'));
      return;
    }
    setLimitError('');
    updateSettings({ largeAmountLimit: Math.round(num) });
    showToast(t('settings_saved_toast'));
  };

  const handleSaveTrustedPerson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trustedName.trim() || !trustedPhone.trim()) {
      updateSettings({ trustedPerson: null });
      showToast(t('settings_saved_toast'));
      return;
    }
    if (!trustedConsent) return;
    updateSettings({
      trustedPerson: {
        name: trustedName.trim(),
        phone: trustedPhone.trim(),
        consented: true,
      },
    });
    showToast(t('settings_saved_toast'));
  };

  const handleSaveTestNumber = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({ testNumber: testNumber.trim() });
    showToast(t('settings_saved_toast'));
  };

  return (
    <AppLayout pageTitle={t('settings_title')}>
      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 space-y-6">
        {savedToast && <AlertBanner tone="success" message={savedToast} />}

        {/* 1. Language */}
        <section className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/12 dark:border-white/10 p-6 shadow-sm space-y-4">
          <h2 className="text-xl font-bold text-[#171526] dark:text-white">{t('settings_language')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {languages.map((l) => (
              <LanguageCard
                key={l.code}
                code={l.code}
                nativeTitle={l.nativeTitle}
                englishSubtitle={l.subtitle}
                selected={settings.language === l.code}
                onSelect={() => {
                  setLanguage(l.code);
                  showToast(t('settings_saved_toast'));
                }}
              />
            ))}
          </div>
        </section>

        {/* 2. Theme & 3. Speech Speed & 4. Text Size & 5. Voice Guide */}
        <section className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/12 dark:border-white/10 p-6 shadow-sm space-y-6">
          {/* Theme */}
          <div className="space-y-2.5">
            <h2 className="text-xl font-bold text-[#171526] dark:text-white">{t('settings_theme')}</h2>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => updateSettings({ theme: 'light' })}
                aria-pressed={settings.theme === 'light'}
                className={`min-h-[50px] rounded-2xl font-bold border transition-colors cursor-pointer ${
                  settings.theme === 'light'
                    ? 'bg-[#4B1F91] text-white border-[#4B1F91]'
                    : 'bg-[#F5F1FC] dark:bg-[#2B204A] text-[#171526] dark:text-white border-transparent'
                }`}
              >
                {t('settings_theme_light')}
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ theme: 'dark' })}
                aria-pressed={settings.theme === 'dark'}
                className={`min-h-[50px] rounded-2xl font-bold border transition-colors cursor-pointer ${
                  settings.theme === 'dark'
                    ? 'bg-[#4B1F91] text-white border-[#4B1F91]'
                    : 'bg-[#F5F1FC] dark:bg-[#2B204A] text-[#171526] dark:text-white border-transparent'
                }`}
              >
                {t('settings_theme_dark')}
              </button>
            </div>
          </div>

          {/* Speech Speed */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="speech-speed-slider" className="text-xl font-bold text-[#171526] dark:text-white">
                {t('settings_speech_speed')}
              </label>
              <span className="text-base font-bold text-[#4B1F91] dark:text-[#D9C8FF] tabular-nums">
                {settings.speechSpeed.toFixed(2)}x
              </span>
            </div>
            <input
              id="speech-speed-slider"
              type="range"
              min="0.6"
              max="1.4"
              step="0.05"
              value={settings.speechSpeed}
              onChange={(e) => updateSettings({ speechSpeed: Number(e.target.value) })}
              onMouseUp={() => speakPrompt(t('settings_speech_speed'), { forceSpeak: true })}
              onTouchEnd={() => speakPrompt(t('settings_speech_speed'), { forceSpeak: true })}
              className="w-full accent-[#4B1F91] h-3 cursor-pointer"
            />
            <div className="flex justify-between text-xs font-semibold text-[#68647B] dark:text-[#B9B3CF]">
              <span>{t('settings_speed_slow')}</span>
              <span>{t('settings_speed_normal')}</span>
              <span>{t('settings_speed_fast')}</span>
            </div>
          </div>

          {/* Text Size */}
          <div className="space-y-2.5">
            <h2 className="text-xl font-bold text-[#171526] dark:text-white">{t('settings_text_size')}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {textSizes.map((sz) => (
                <button
                  key={sz.id}
                  type="button"
                  onClick={() => updateSettings({ textSize: sz.id })}
                  aria-pressed={settings.textSize === sz.id}
                  className={`min-h-[48px] px-3 py-2 rounded-2xl font-bold text-sm transition-colors cursor-pointer ${
                    settings.textSize === sz.id
                      ? 'bg-[#4B1F91] text-white'
                      : 'bg-[#F5F1FC] dark:bg-[#2B204A] text-[#171526] dark:text-white'
                  }`}
                >
                  {sz.label}
                </button>
              ))}
            </div>
          </div>

          {/* Voice Guide */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#4B1F91]/10 dark:border-white/10">
            <div>
              <h2 className="text-xl font-bold text-[#171526] dark:text-white">{t('settings_voice_guide')}</h2>
              <p className="text-sm text-[#68647B] dark:text-[#C4BED9]">{t('voice_guide_off_note')}</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => updateSettings({ voiceGuide: true })}
                aria-pressed={settings.voiceGuide}
                className={`min-h-[46px] px-5 py-2 rounded-2xl font-bold cursor-pointer ${
                  settings.voiceGuide
                    ? 'bg-[#238653] text-white'
                    : 'bg-[#F5F1FC] dark:bg-[#2B204A] text-[#171526] dark:text-white'
                }`}
              >
                {t('settings_on')}
              </button>
              <button
                type="button"
                onClick={() => {
                  stopVoice();
                  updateSettings({ voiceGuide: false });
                }}
                aria-pressed={!settings.voiceGuide}
                className={`min-h-[46px] px-5 py-2 rounded-2xl font-bold cursor-pointer ${
                  !settings.voiceGuide
                    ? 'bg-[#FF704D] text-white'
                    : 'bg-[#F5F1FC] dark:bg-[#2B204A] text-[#171526] dark:text-white'
                }`}
              >
                {t('settings_off')}
              </button>
            </div>
          </div>
        </section>

        {/* 6. Large Amount Limit */}
        <section className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/12 dark:border-white/10 p-6 shadow-sm space-y-3">
          <h2 className="text-xl font-bold text-[#171526] dark:text-white">
            {t('settings_large_amount_limit')}
          </h2>
          {limitError && <AlertBanner tone="error" message={limitError} />}
          <form onSubmit={handleSaveLimit} className="flex flex-col sm:flex-row gap-3">
            <input
              type="number"
              min={100}
              max={1000000}
              value={limitInput}
              onChange={(e) => setLimitInput(e.target.value)}
              className="flex-1 min-h-[50px] rounded-2xl border border-[#4B1F91]/25 dark:border-white/20 bg-[#FAF9FE] dark:bg-[#130E24] px-4 py-2 text-lg text-[#171526] dark:text-white tabular-nums"
            />
            <button
              type="submit"
              className="min-h-[50px] px-6 py-2.5 rounded-2xl bg-[#4B1F91] text-white font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>{t('save')}</span>
            </button>
          </form>
        </section>

        {/* 7. Trusted Person (Local Only with Consent) */}
        <section className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/12 dark:border-white/10 p-6 shadow-sm space-y-4">
          <h2 className="text-xl font-bold text-[#171526] dark:text-white">{t('settings_trusted_person')}</h2>
          <form onSubmit={handleSaveTrustedPerson} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="trusted-name" className="block text-sm font-semibold text-[#68647B] dark:text-[#C4BED9] mb-1">
                  {t('settings_trusted_name')}
                </label>
                <input
                  id="trusted-name"
                  type="text"
                  value={trustedName}
                  onChange={(e) => setTrustedName(e.target.value)}
                  className="w-full min-h-[48px] rounded-2xl border border-[#4B1F91]/25 dark:border-white/20 bg-[#FAF9FE] dark:bg-[#130E24] px-4 py-2 text-[#171526] dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="trusted-phone" className="block text-sm font-semibold text-[#68647B] dark:text-[#C4BED9] mb-1">
                  {t('settings_trusted_phone')}
                </label>
                <input
                  id="trusted-phone"
                  type="tel"
                  value={trustedPhone}
                  onChange={(e) => setTrustedPhone(e.target.value)}
                  className="w-full min-h-[48px] rounded-2xl border border-[#4B1F91]/25 dark:border-white/20 bg-[#FAF9FE] dark:bg-[#130E24] px-4 py-2 text-[#171526] dark:text-white"
                />
              </div>
            </div>

            <label className="flex items-start gap-3 text-sm text-[#171526] dark:text-[#E2DDF5] cursor-pointer py-1">
              <input
                type="checkbox"
                checked={trustedConsent}
                onChange={(e) => setTrustedConsent(e.target.checked)}
                className="w-5 h-5 mt-0.5 accent-[#4B1F91] shrink-0"
              />
              <span>{t('settings_trusted_consent')}</span>
            </label>

            <button
              type="submit"
              disabled={Boolean((trustedName.trim() || trustedPhone.trim()) && !trustedConsent)}
              className="min-h-[48px] px-6 py-2.5 rounded-2xl bg-[#238653] hover:bg-[#1B6B42] disabled:opacity-40 text-white font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>{t('save')}</span>
            </button>
          </form>
        </section>

        {/* 8. Demo Test Number */}
        <section className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/12 dark:border-white/10 p-6 shadow-sm space-y-3">
          <h2 className="text-xl font-bold text-[#171526] dark:text-white">{t('settings_test_number')}</h2>
          <p className="text-sm text-[#68647B] dark:text-[#C4BED9]">{t('settings_test_number_hint')}</p>
          <form onSubmit={handleSaveTestNumber} className="flex flex-col sm:flex-row gap-3">
            <input
              type="tel"
              value={testNumber}
              onChange={(e) => setTestNumber(e.target.value)}
              placeholder="+91..."
              className="flex-1 min-h-[48px] rounded-2xl border border-[#4B1F91]/25 dark:border-white/20 bg-[#FAF9FE] dark:bg-[#130E24] px-4 py-2 text-[#171526] dark:text-white"
            />
            <button
              type="submit"
              className="min-h-[48px] px-6 py-2.5 rounded-2xl bg-[#4B1F91] text-white font-bold cursor-pointer"
            >
              {t('save')}
            </button>
          </form>
        </section>

        {/* 9. Reset Demo */}
        <section className="rounded-3xl bg-[#FEF2F2] dark:bg-[#2F1419] border border-[#D93636]/40 p-6 space-y-3">
          <h2 className="text-xl font-bold text-[#8F1919] dark:text-[#FFB3B3]">{t('settings_reset_demo')}</h2>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="min-h-[50px] px-6 py-3 rounded-2xl bg-[#D93636] hover:bg-[#B82828] text-white font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" aria-hidden="true" />
            <span>{t('settings_reset_demo')}</span>
          </button>
        </section>
      </div>

      <ConfirmationDialog
        open={confirmReset}
        title={t('settings_reset_demo')}
        message={t('settings_reset_confirm')}
        confirmLabel={t('yes')}
        cancelLabel={t('no')}
        tone="danger"
        extraContent={
          <label className="flex items-start gap-3 text-sm text-[#171526] dark:text-[#E2DDF5] cursor-pointer">
            <input
              type="checkbox"
              checked={resetAllPrefs}
              onChange={(e) => setResetAllPrefs(e.target.checked)}
              className="w-5 h-5 mt-0.5 accent-[#D93636] shrink-0"
            />
            <span>{t('settings_reset_all_option')}</span>
          </label>
        }
        onCancel={() => {
          setConfirmReset(false);
          setResetAllPrefs(false);
        }}
        onConfirm={() => {
          resetDemo(resetAllPrefs);
          setConfirmReset(false);
          setResetAllPrefs(false);
          showToast(t('settings_saved_toast'));
        }}
      />
    </AppLayout>
  );
};
