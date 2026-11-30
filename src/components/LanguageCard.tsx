import React from 'react';
import { CheckCircle2, Volume2 } from 'lucide-react';
import { LanguageCode } from '../types/pauzo';

interface LanguageCardProps {
  code: LanguageCode;
  nativeTitle: string;
  englishSubtitle: string;
  selected: boolean;
  onSelect: () => void;
  onSpeakSample?: () => void;
}

export const LanguageCard: React.FC<LanguageCardProps> = ({
  nativeTitle,
  englishSubtitle,
  selected,
  onSelect,
  onSpeakSample,
}) => {
  return (
    <div
      className={`rounded-3xl border transition-all duration-150 ${
        selected
          ? 'bg-[#FFF5F2] dark:bg-[#311A24] border-[#FF704D] shadow-[0_6px_20px_rgba(255,112,77,0.16)]'
          : 'bg-white dark:bg-[#1C1630] border-[#4B1F91]/12 dark:border-white/10 hover:border-[#4B1F91]/40 shadow-[0_4px_16px_rgba(41,19,111,0.05)]'
      }`}
    >
      <div className="flex items-center justify-between gap-3 p-4 sm:p-5">
        <button
          type="button"
          onClick={onSelect}
          aria-pressed={selected}
          className="flex-1 text-left flex items-center gap-3.5 min-h-[52px] cursor-pointer"
        >
          <div
            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border-2 ${
              selected
                ? 'border-[#FF704D] bg-[#FF704D] text-white'
                : 'border-[#68647B]/40 dark:border-white/30'
            }`}
          >
            {selected && <CheckCircle2 className="w-4 h-4" aria-hidden="true" />}
          </div>
          <div>
            <p className="text-xl sm:text-2xl font-bold text-[#171526] dark:text-white leading-tight">
              {nativeTitle}
            </p>
            <p className="text-sm text-[#68647B] dark:text-[#B9B3CF] mt-0.5">{englishSubtitle}</p>
          </div>
        </button>

        {onSpeakSample && (
          <button
            type="button"
            onClick={onSpeakSample}
            aria-label={`Listen to ${englishSubtitle}`}
            className="min-h-[44px] min-w-[44px] rounded-2xl bg-[#F5F1FC] dark:bg-[#2B204A] text-[#4B1F91] dark:text-[#D5C4FF] hover:bg-[#4B1F91] hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <Volume2 className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
};
