import React from 'react';
import { Mic, MicOff, Volume2 } from 'lucide-react';
import { VoiceState } from '../types/pauzo';

interface MicrophoneButtonProps {
  voiceState: VoiceState;
  label: string;
  listeningLabel?: string;
  onClick: () => void;
  size?: 'md' | 'lg';
  disabled?: boolean;
}

export const MicrophoneButton: React.FC<MicrophoneButtonProps> = ({
  voiceState,
  label,
  listeningLabel,
  onClick,
  size = 'lg',
  disabled = false,
}) => {
  const isListening = voiceState === 'listening';
  const isSpeaking = voiceState === 'speaking';

  const circleSize =
    size === 'lg'
      ? 'w-20 h-20 sm:w-24 sm:h-24'
      : 'w-14 h-14 sm:w-16 sm:h-16';

  const iconSize = size === 'lg' ? 'w-9 h-9 sm:w-10 sm:h-10' : 'w-6 h-6 sm:w-7 sm:h-7';

  return (
    <div className="flex flex-col items-center gap-2.5">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={isListening ? listeningLabel || label : label}
        aria-pressed={isListening}
        className={`${circleSize} rounded-full flex items-center justify-center transition-transform duration-150 active:scale-95 focus-visible:outline-none cursor-pointer disabled:opacity-50 ${
          isListening
            ? 'bg-[#FF704D] text-white pauzo-mic-glow-listening'
            : isSpeaking
              ? 'bg-[#6529B5] text-white pauzo-mic-glow'
              : 'bg-gradient-to-br from-[#6529B5] to-[#4B1F91] text-white pauzo-mic-glow hover:scale-[1.03]'
        }`}
      >
        {isSpeaking ? (
          <Volume2 className={iconSize} aria-hidden="true" />
        ) : voiceState === 'error' ? (
          <MicOff className={iconSize} aria-hidden="true" />
        ) : (
          <Mic className={iconSize} aria-hidden="true" />
        )}
      </button>
      <span className="text-sm sm:text-base font-medium text-[#68647B] dark:text-[#C4BED9] text-center">
        {isListening ? listeningLabel || label : label}
      </span>
    </div>
  );
};
