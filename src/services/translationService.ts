import { LanguageCode } from '../types/pauzo';
import { en, TranslationDict, TranslationKey } from '../translations/en';
import { ta } from '../translations/ta';
import { kn } from '../translations/kn';
import { te } from '../translations/te';
import { hi } from '../translations/hi';

const DICTIONARIES: Record<LanguageCode, TranslationDict> = {
  en,
  ta,
  kn,
  te,
  hi,
};

export function getDictionary(lang: LanguageCode): TranslationDict {
  return DICTIONARIES[lang] || en;
}

export function translate(
  lang: LanguageCode,
  key: TranslationKey,
  vars?: Record<string, string | number>
): string {
  const dict = getDictionary(lang);
  let text = dict[key] ?? en[key] ?? String(key);
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return text;
}
