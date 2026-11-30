import { useCallback } from 'react';
import { voiceManager, ListenResult } from '../services/voiceManager';
import { LanguageCode, VoiceState } from '../types/pauzo';

export function useSpeechRecognition() {
  const listen = useCallback(
    async (
      lang: LanguageCode,
      options?: {
        maskTranscript?: boolean;
        timeoutMs?: number;
        onInterim?: (t: string) => void;
        onStateChange?: (s: VoiceState) => void;
      }
    ): Promise<ListenResult> => {
      return voiceManager.listen({
        lang,
        maskTranscript: options?.maskTranscript,
        timeoutMs: options?.timeoutMs,
        onInterim: options?.onInterim,
        onStateChange: options?.onStateChange,
      });
    },
    []
  );

  const stopListening = useCallback(() => {
    voiceManager.stopListeningOnly();
  }, []);

  return { listen, stopListening };
}
