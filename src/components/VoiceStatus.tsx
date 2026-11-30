import React from 'react';
import {
  CheckCircle2,
  Ear,
  AlertTriangle,
  Volume2,
  Sparkles,
  CircleDot,
  HelpCircle,
  WifiOff,
  MicOff,
} from 'lucide-react';
import { usePauzo } from '../context/PauzoContext';
import { VoiceState } from '../types/pauzo';

interface VoiceStatusProps {
  compact?: boolean;
  hideTranscript?: boolean;
}

const STATE_CONFIG: Record<
  VoiceState,
  {
    bg: string;
    border: string;
    text: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  ready: {
    bg: 'bg-[#F5F1FC] dark:bg-[#231942]',
    border: 'border-[#4B1F91]/20 dark:border-[#6529B5]/40',
    text: 'text-[#4B1F91] dark:text-[#D9C8FF]',
    Icon: CircleDot,
  },
  speaking: {
    bg: 'bg-[#4B1F91]/10 dark:bg-[#6529B5]/30',
    border: 'border-[#6529B5]/40',
    text: 'text-[#4B1F91] dark:text-[#E5DBFF]',
    Icon: Volume2,
  },
  listening: {
    bg: 'bg-[#FF704D]/15 dark:bg-[#FF704D]/20',
    border: 'border-[#FF704D]/50',
    text: 'text-[#B53D1E] dark:text-[#FF9E85]',
    Icon: Ear,
  },
  understanding: {
    bg: 'bg-[#6529B5]/15 dark:bg-[#6529B5]/25',
    border: 'border-[#6529B5]/40',
    text: 'text-[#4B1F91] dark:text-[#DCCEFF]',
    Icon: Sparkles,
  },
  confirming: {
    bg: 'bg-[#F4B740]/20 dark:bg-[#F4B740]/15',
    border: 'border-[#F4B740]/60',
    text: 'text-[#7A5100] dark:text-[#FCD47E]',
    Icon: HelpCircle,
  },
  completed: {
    bg: 'bg-[#238653]/15 dark:bg-[#238653]/20',
    border: 'border-[#238653]/40',
    text: 'text-[#18603B] dark:text-[#7CE0AC]',
    Icon: CheckCircle2,
  },
  error: {
    bg: 'bg-[#D93636]/12 dark:bg-[#D93636]/20',
    border: 'border-[#D93636]/45',
    text: 'text-[#A81E1E] dark:text-[#FF9A9A]',
    Icon: AlertTriangle,
  },
};

export const VoiceStatus: React.FC<VoiceStatusProps> = ({ compact = false, hideTranscript = false }) => {
  const { voiceState, transcript, transcriptMasked, voiceErrorNotice, isOnline, t } = usePauzo();
  const cfg = STATE_CONFIG[voiceState];
  const Icon = cfg.Icon;

  const stateLabelMap: Record<VoiceState, string> = {
    ready: t('voice_ready'),
    speaking: t('voice_speaking'),
    listening: t('voice_listening'),
    understanding: t('voice_understanding'),
    confirming: t('voice_confirming'),
    completed: t('voice_completed'),
    error: t('voice_error'),
  };

  return (
    <div className="space-y-2" aria-live="polite">
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 ${
          compact ? 'py-2' : 'py-3'
        } ${cfg.bg} ${cfg.border}`}
      >
        <div className="flex items-center gap-2.5">
          <Icon className={`w-5 h-5 shrink-0 ${cfg.text}`} aria-hidden="true" />
          <span className={`font-semibold text-sm sm:text-base ${cfg.text}`}>
            {stateLabelMap[voiceState]}
          </span>
        </div>

        {!hideTranscript && (transcript || transcriptMasked) && (
          <div className="text-sm text-[#171526] dark:text-[#F6F4FC] font-medium max-w-full truncate">
            {transcriptMasked ? (
              <span>{t('voice_masked_transcript')}</span>
            ) : (
              <span>
                <span className="text-[#68647B] dark:text-[#B5B0C9] mr-1.5">{t('voice_transcript_label')}:</span>
                &ldquo;{transcript}&rdquo;
              </span>
            )}
          </div>
        )}
      </div>

      {!isOnline && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#F4B740]/60 bg-[#F4B740]/15 px-3.5 py-2.5 text-sm text-[#5C3D00] dark:text-[#FCD47E]">
          <WifiOff className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{t('voice_offline_note')}</span>
        </div>
      )}

      {voiceErrorNotice === 'mic-denied' && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#D93636]/40 bg-[#D93636]/10 px-3.5 py-2.5 text-sm text-[#991B1B] dark:text-[#FCA5A5]">
          <MicOff className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold">{t('voice_mic_denied_title')}</p>
            <p>{t('voice_mic_denied_desc')}</p>
          </div>
        </div>
      )}

      {(voiceErrorNotice === 'unsupported' || voiceErrorNotice === 'voice-missing') && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#6529B5]/30 bg-[#F5F1FC] dark:bg-[#231942] px-3.5 py-2.5 text-sm text-[#4B1F91] dark:text-[#D9C8FF]">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold">{t('voice_unsupported_title')}</p>
            <p>{t('voice_unsupported_desc')}</p>
          </div>
        </div>
      )}
    </div>
  );
};
