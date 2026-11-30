import { LanguageCode, PageId } from '../types/pauzo';

export type VoiceIntent =
  | { type: 'yes' }
  | { type: 'no' }
  | { type: 'repeat' }
  | { type: 'back' }
  | { type: 'home' }
  | { type: 'cancel' }
  | { type: 'edit' }
  | { type: 'continue' }
  | { type: 'stop' }
  | { type: 'help' }
  | { type: 'done' }
  | { type: 'skip' }
  | { type: 'navigate'; page: PageId }
  | { type: 'selectLanguage'; language: LanguageCode }
  | { type: 'readActivity' }
  | { type: 'unknown'; raw: string };

const YES_PATTERNS = [
  /^yes\b/i, /\byeah\b/i, /\byep\b/i, /\bsure\b/i, /\bok\b/i, /\bokay\b/i, /\bcorrect\b/i, /\bright\b/i, /\bconfirm\b/i,
  /ஆம்/, /சரி/, /ஆமா/,
  /ಹೌದು/, /ಸರಿ/,
  /అవును/, /సరే/,
  /हाँ/, /जी/, /सही/, /ठीक/,
  /\baam\b/i, /\bsari\b/i, /\bhaudu\b/i, /\bavunu\b/i, /\bhaan\b/i, /\bji\b/i, /\btheek\b/i,
];

const NO_PATTERNS = [
  /^no\b/i, /\bnope\b/i, /\bwrong\b/i, /\bnot really\b/i, /\bnegative\b/i,
  /இல்லை/, /வேண்டாம்/, /தவறு/,
  /ಇಲ್ಲ/, /ಬೇಡ/, /ತಪ್ಪು/,
  /కాదు/, /వద్దు/, /తప్పు/,
  /नहीं/, /ना/, /गलत/,
  /\billai\b/i, /\billa\b/i, /\bkaadu\b/i, /\bnahi\b/i, /\bnahin\b/i,
];

const REPEAT_PATTERNS = [/\brepeat\b/i, /\bagain\b/i, /மீண்டும்/, /ಮತ್ತೆ/, /మళ్ళీ/, /दोहरा/];
const BACK_PATTERNS = [/\bback\b/i, /\bprevious\b/i, /பின்செல்/, /ಹಿಂದೆ/, /వెనుక/, /पीछे/];
const HOME_PATTERNS = [/\bhome\b/i, /முகப்பு/, /ಮುಖಪುಟ/, /హోమ్/, /होम/];
const CANCEL_PATTERNS = [/\bcancel\b/i, /\babort\b/i, /ரத்து/, /ರದ್ದು/, /రద్దు/, /रद्द/];
const EDIT_PATTERNS = [/\bedit\b/i, /\bchange\b/i, /\bmodify\b/i, /திருத்து/, /மாற்று/, /ತಿದ್ದು/, /మార్చు/, /बदल/];
const CONTINUE_PATTERNS = [/\bcontinue\b/i, /\bproceed\b/i, /\bnext\b/i, /தொடர/, /ಮುಂದುವ/, /కొనసా/, /आगे/];
const STOP_PATTERNS = [/\bstop\b/i, /\bpause\b/i, /நிறுத்து/, /ನಿಲ್ಲಿಸು/, /ఆపు/, /रोक/];
const HELP_PATTERNS = [/\bhelp\b/i, /உதவி/, /ಸಹಾಯ/, /సహాయం/, /मदद/];
const DONE_PATTERNS = [/\bdone\b/i, /\bfinished\b/i, /முடிந்தது/, /ಮುಗಿಯಿತು/, /పూర్త/, /पूरा/];
const SKIP_PATTERNS = [/\bskip\b/i, /தவிர்/, /ಬಿಟ್ಟು/, /వదిలి/, /छोड़/];

export function parseVoiceIntent(rawText: string): VoiceIntent {
  const text = rawText.trim();
  const lower = text.toLowerCase();
  if (!text) return { type: 'unknown', raw: rawText };

  // Language selection checks
  if (/\b(english|inglish|angrezi|ஆங்கிலம்|ಇಂಗ್ಲಿಷ್|ఇంగ్లీష్|अंग्रेजी)\b/i.test(lower)) {
    return { type: 'selectLanguage', language: 'en' };
  }
  if (/\b(tamil|thamizh|tamizh)\b/i.test(lower) || /தமிழ்/.test(text)) {
    return { type: 'selectLanguage', language: 'ta' };
  }
  if (/\b(kannada|kanada|kannad)\b/i.test(lower) || /ಕನ್ನಡ/.test(text)) {
    return { type: 'selectLanguage', language: 'kn' };
  }
  if (/\b(telugu|telgu)\b/i.test(lower) || /తెలుగు/.test(text)) {
    return { type: 'selectLanguage', language: 'te' };
  }
  if (/\b(hindi|hindhi)\b/i.test(lower) || /हिन्दी|हिंदी/.test(text)) {
    return { type: 'selectLanguage', language: 'hi' };
  }

  // Activity reading command
  if (/read.*activity|recent activity|சமீபத்திய|ಇತ್ತೀಚಿನ|ఇటీవలి|हाल की गतिविधि/i.test(lower)) {
    return { type: 'readActivity' };
  }

  // Navigation commands
  if (/open\s+payments?|go\s+to\s+payments?|^payments?$/i.test(lower)) return { type: 'navigate', page: 'payments' };
  if (/open\s+message|message\s+and\s+call|message\s*&\s*call|open\s+call/i.test(lower)) return { type: 'navigate', page: 'messageCall' };
  if (/open\s+forms?|^forms?$/i.test(lower)) return { type: 'navigate', page: 'forms' };
  if (/open\s+safety|^safety$/i.test(lower)) return { type: 'navigate', page: 'safety' };
  if (/open\s+history|^history$/i.test(lower)) return { type: 'navigate', page: 'history' };
  if (/open\s+settings?|^settings?$/i.test(lower)) return { type: 'navigate', page: 'settings' };
  if (/open\s+help/i.test(lower)) return { type: 'navigate', page: 'help' };

  // Strict Yes / No: never interpret ambiguous mixed sentences as Yes
  const matchesYes = YES_PATTERNS.some((p) => p.test(text));
  const matchesNo = NO_PATTERNS.some((p) => p.test(text));
  if (matchesYes && !matchesNo) return { type: 'yes' };
  if (matchesNo && !matchesYes) return { type: 'no' };

  if (CANCEL_PATTERNS.some((p) => p.test(text))) return { type: 'cancel' };
  if (REPEAT_PATTERNS.some((p) => p.test(text))) return { type: 'repeat' };
  if (BACK_PATTERNS.some((p) => p.test(text))) return { type: 'back' };
  if (HOME_PATTERNS.some((p) => p.test(text))) return { type: 'home' };
  if (EDIT_PATTERNS.some((p) => p.test(text))) return { type: 'edit' };
  if (CONTINUE_PATTERNS.some((p) => p.test(text))) return { type: 'continue' };
  if (STOP_PATTERNS.some((p) => p.test(text))) return { type: 'stop' };
  if (HELP_PATTERNS.some((p) => p.test(text))) return { type: 'help' };
  if (DONE_PATTERNS.some((p) => p.test(text))) return { type: 'done' };
  if (SKIP_PATTERNS.some((p) => p.test(text))) return { type: 'skip' };

  return { type: 'unknown', raw: text };
}

export function extractSpokenNumber(raw: string): number | null {
  const cleaned = raw.replace(/,/g, '').replace(/₹|rs\.?|rupees?|रुपये|ரூபாய்|ರೂಪಾಯಿ|రూపాయలు/gi, ' ').trim();
  const digitsMatch = cleaned.match(/-?\d+(\.\d+)?/);
  if (digitsMatch) {
    const val = Number(digitsMatch[0]);
    return Number.isFinite(val) ? val : null;
  }

  // Basic spoken English number words for common demo values
  const wordMap: Record<string, number> = {
    zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100, thousand: 1000,
    'five hundred': 500, 'five thousand': 5000, 'twenty five thousand': 25000, 'twenty-five thousand': 25000,
  };
  const lower = cleaned.toLowerCase();
  if (lower in wordMap) return wordMap[lower];
  for (const [phrase, val] of Object.entries(wordMap)) {
    if (lower.includes(phrase)) return val;
  }
  return null;
}

export function digitsReadback(value: string): string {
  if (/^\d[\d\s-]*$/.test(value.trim())) {
    return value.trim().replace(/\s+/g, '').split('').join(' ');
  }
  return value;
}
