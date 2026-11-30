import { useCallback } from 'react';
import { voiceManager } from '../services/voiceManager';
import { LanguageCode, VoiceState } from '../types/pauzo';

export function useSpeechSynthesis() {
  const speak = useCallback(
    async (text: string, lang: LanguageCode, rate: number, onStateChange?: (s: VoiceState) => void) => {
      return voiceManager.speak(text, { lang, rate, onStateChange });
    },
    []
  );

  const stopSpeaking = useCallback(() => {
    voiceManager.cancelAll();
  }, []);

  return { speak, stopSpeaking };
}
