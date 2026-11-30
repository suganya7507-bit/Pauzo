import React from 'react';
import { ArrowLeft, Edit3, Mic, RotateCcw, SkipForward } from 'lucide-react';
import { usePauzo } from '../context/PauzoContext';
import { VoiceState } from '../types/pauzo';

interface FormFieldProps {
  label: string;
  value: string;
  isOptional?: boolean;
  isNumeric?: boolean;
  spellFriendly?: boolean;
  spellMode: boolean;
  onToggleSpellMode: () => void;
  onChange: (val: string) => void;
  onSpeakInput: () => void;
  onRepeatQuestion: () => void;
  onConfirmAnswer: () => void;
  onEditFocus: () => void;
  onBackField?: () => void;
  onSkipField?: () => void;
  voiceState: VoiceState;
  awaitingConfirmation: boolean;
  onConfirmYes: () => void;
  onConfirmNo: () => void;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  value,
  isOptional,
  isNumeric,
  spellFriendly,
  spellMode,
  onToggleSpellMode,
  onChange,
  onSpeakInput,
  onRepeatQuestion,
  onConfirmAnswer,
  onEditFocus,
  onBackField,
  onSkipField,
  voiceState,
  awaitingConfirmation,
  onConfirmYes,
  onConfirmNo,
}) => {
  const { t } = usePauzo();
  const inputRef = React.useRef<HTMLInputElement>(null);

  return (
    <div className="rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/15 dark:border-white/10 p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="active-form-input" className="text-xl sm:text-2xl font-bold text-[#171526] dark:text-white">
          {label}
          {isOptional && (
            <span className="ml-2 text-sm font-medium text-[#68647B] dark:text-[#B9B3CF]">
              ({t('optional_label')})
            </span>
          )}
        </label>

        {spellFriendly && (
          <button
            type="button"
            onClick={onToggleSpellMode}
            aria-pressed={spellMode}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
              spellMode
                ? 'bg-[#4B1F91] text-white border-[#4B1F91]'
                : 'bg-[#F5F1FC] dark:bg-[#2B204A] text-[#4B1F91] dark:text-[#D9C8FF] border-[#4B1F91]/20'
            }`}
          >
            {t('forms_spell_mode')}
          </button>
        )}
      </div>

      {spellMode && (
        <p className="text-sm text-[#4B1F91] dark:text-[#D9C8FF] bg-[#F5F1FC] dark:bg-[#2B204A] rounded-xl px-3.5 py-2">
          {t('forms_spell_hint')}
        </p>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          ref={inputRef}
          id="active-form-input"
          type="text"
          inputMode={isNumeric ? 'numeric' : 'text'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={t('speak_or_type')}
          className="flex-1 min-h-[52px] rounded-2xl border border-[#4B1F91]/25 dark:border-white/20 bg-[#FAF9FE] dark:bg-[#130E24] px-4 py-3 text-lg text-[#171526] dark:text-white"
        />

        <button
          type="button"
          onClick={onSpeakInput}
          className={`min-h-[52px] px-5 py-3 rounded-2xl font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
            voiceState === 'listening' ? 'bg-[#FF704D]' : 'bg-[#4B1F91] hover:bg-[#3A1773]'
          }`}
        >
          <Mic className="w-5 h-5" aria-hidden="true" />
          <span>{voiceState === 'listening' ? t('listening_now') : t('tap_to_speak')}</span>
        </button>
      </div>

      {awaitingConfirmation && value.trim() ? (
        <div className="rounded-2xl border border-[#F4B740]/60 bg-[#F4B740]/15 p-4 space-y-3">
          <p className="text-lg font-bold text-[#171526] dark:text-white">
            &ldquo;{value}&rdquo; — {t('forms_correct_question')}
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onConfirmYes}
              className="min-h-[48px] px-6 py-2.5 rounded-2xl bg-[#238653] hover:bg-[#1B6B42] text-white font-semibold cursor-pointer"
            >
              {t('yes')}
            </button>
            <button
              type="button"
              onClick={() => {
                onConfirmNo();
                inputRef.current?.focus();
              }}
              className="min-h-[48px] px-6 py-2.5 rounded-2xl bg-white dark:bg-[#231942] border border-[#4B1F91]/25 text-[#171526] dark:text-white font-semibold cursor-pointer"
            >
              {t('no')} / {t('edit')}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onConfirmAnswer}
            disabled={!value.trim()}
            className="min-h-[48px] px-6 py-2.5 rounded-2xl bg-[#238653] hover:bg-[#1B6B42] disabled:opacity-40 text-white font-semibold cursor-pointer"
          >
            {t('continue_label')}
          </button>

          <button
            type="button"
            onClick={() => {
              onEditFocus();
              inputRef.current?.focus();
            }}
            className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-[#F5F1FC] dark:bg-[#2B204A] text-[#4B1F91] dark:text-[#D9C8FF] font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Edit3 className="w-4 h-4" aria-hidden="true" />
            <span>{t('edit')}</span>
          </button>

          <button
            type="button"
            onClick={onRepeatQuestion}
            className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-[#F5F1FC] dark:bg-[#2B204A] text-[#4B1F91] dark:text-[#D9C8FF] font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>{t('repeat')}</span>
          </button>

          {onBackField && (
            <button
              type="button"
              onClick={onBackField}
              className="min-h-[48px] px-4 py-2.5 rounded-2xl border border-[#4B1F91]/20 dark:border-white/20 text-[#171526] dark:text-white font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>{t('back')}</span>
            </button>
          )}

          {isOptional && onSkipField && (
            <button
              type="button"
              onClick={onSkipField}
              className="min-h-[48px] px-4 py-2.5 rounded-2xl border border-[#4B1F91]/20 dark:border-white/20 text-[#68647B] dark:text-[#C4BED9] font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <SkipForward className="w-4 h-4" aria-hidden="true" />
              <span>{t('skip')}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
