import React, { useState } from 'react';
import { ArrowLeft, Home, Keyboard, Mic, RotateCcw, XCircle } from 'lucide-react';
import { usePauzo } from '../context/PauzoContext';
import { VoiceStatus } from './VoiceStatus';

interface VoiceAssistantProps {
  promptText?: string;
  onSpeakAndListen?: () => void;
  onRepeat?: () => void;
  onBack?: () => void;
  onCancel?: () => void;
  onTextSubmit?: (val: string) => void;
  hideTranscript?: boolean;
  isPasswordInput?: boolean;
  failedAttempts?: number;
  placeholder?: string;
  showTextInputByDefault?: boolean;
}

export const VoiceAssistant: React.FC<VoiceAssistantProps> = ({
  promptText,
  onSpeakAndListen,
  onRepeat,
  onBack,
  onCancel,
  onTextSubmit,
  hideTranscript = false,
  isPasswordInput = false,
  failedAttempts = 0,
  placeholder,
  showTextInputByDefault = false,
}) => {
  const { voiceState, goBack, goHome, stopVoice, t } = usePauzo();
  const [showTyping, setShowTyping] = useState(showTextInputByDefault);
  const [typedValue, setTypedValue] = useState('');

  const handleTextSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedValue.trim() || !onTextSubmit) return;
    const val = typedValue.trim();
    setTypedValue('');
    onTextSubmit(val);
  };

  const forceShowTyping = showTyping || failedAttempts >= 2;

  return (
    <div className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/12 dark:border-white/10 p-4 sm:p-5 shadow-sm space-y-3.5 no-print">
      <VoiceStatus compact hideTranscript={hideTranscript} />

      {failedAttempts >= 2 && (
        <p className="text-sm font-medium text-[#7A5100] dark:text-[#FCD47E] bg-[#F4B740]/15 rounded-xl px-3.5 py-2">
          {t('voice_fallback_prompt')}
        </p>
      )}

      {promptText && (
        <p className="text-base sm:text-lg font-semibold text-[#171526] dark:text-white leading-snug">
          {promptText}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        {onSpeakAndListen && (
          <button
            type="button"
            onClick={onSpeakAndListen}
            className={`min-h-[44px] px-4 py-2.5 rounded-2xl font-semibold text-white inline-flex items-center gap-2 transition-colors cursor-pointer ${
              voiceState === 'listening' ? 'bg-[#FF704D]' : 'bg-[#4B1F91] hover:bg-[#3A1773]'
            }`}
          >
            <Mic className="w-4 h-4" aria-hidden="true" />
            <span>{voiceState === 'listening' ? t('listening_now') : t('tap_to_speak')}</span>
          </button>
        )}

        {onRepeat && (
          <button
            type="button"
            onClick={onRepeat}
            className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-[#F5F1FC] dark:bg-[#2B204A] text-[#4B1F91] dark:text-[#D9C8FF] font-semibold inline-flex items-center gap-2 hover:bg-[#E9E0FA] dark:hover:bg-[#372A5E] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>{t('repeat')}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onBack || goBack}
          className="min-h-[44px] px-4 py-2.5 rounded-2xl border border-[#4B1F91]/20 dark:border-white/20 text-[#171526] dark:text-white font-semibold inline-flex items-center gap-2 hover:bg-[#F5F1FC] dark:hover:bg-white/10 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t('back')}</span>
        </button>

        <button
          type="button"
          onClick={goHome}
          className="min-h-[44px] px-4 py-2.5 rounded-2xl border border-[#4B1F91]/20 dark:border-white/20 text-[#171526] dark:text-white font-semibold inline-flex items-center gap-2 hover:bg-[#F5F1FC] dark:hover:bg-white/10 transition-colors cursor-pointer"
        >
          <Home className="w-4 h-4" aria-hidden="true" />
          <span>{t('home')}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            stopVoice();
            onCancel?.();
          }}
          className="min-h-[44px] px-4 py-2.5 rounded-2xl border border-[#D93636]/30 text-[#B82828] dark:text-[#FF9A9A] font-semibold inline-flex items-center gap-2 hover:bg-[#D93636]/10 transition-colors cursor-pointer"
        >
          <XCircle className="w-4 h-4" aria-hidden="true" />
          <span>{t('cancel')}</span>
        </button>

        {onTextSubmit && !forceShowTyping && (
          <button
            type="button"
            onClick={() => setShowTyping(true)}
            className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-[#F5F1FC] dark:bg-[#2B204A] text-[#4B1F91] dark:text-[#D9C8FF] font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Keyboard className="w-4 h-4" aria-hidden="true" />
            <span>{t('type_instead')}</span>
          </button>
        )}
      </div>

      {onTextSubmit && forceShowTyping && (
        <form onSubmit={handleTextSend} className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <input
            type={isPasswordInput ? 'password' : 'text'}
            value={typedValue}
            onChange={(e) => setTypedValue(e.target.value)}
            autoComplete="off"
            placeholder={placeholder || t('speak_or_type')}
            aria-label={placeholder || t('speak_or_type')}
            className="flex-1 min-h-[48px] rounded-2xl border border-[#4B1F91]/25 dark:border-white/20 bg-[#FAF9FE] dark:bg-[#130E24] px-4 py-2.5 text-base text-[#171526] dark:text-white"
          />
          <button
            type="submit"
            disabled={!typedValue.trim()}
            className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#238653] hover:bg-[#1B6B42] disabled:opacity-40 text-white font-semibold cursor-pointer whitespace-nowrap"
          >
            {t('send_reply')}
          </button>
        </form>
      )}
    </div>
  );
};
