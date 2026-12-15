import { en, type TextKey } from './en';
import { fa } from './fa';

export type { TextKey };
export type Language = 'en' | 'fa';

export const languages: Record<Language, { text: Record<TextKey, string>; dir: 'ltr' | 'rtl' }> = {
  en: { text: en, dir: 'ltr' },
  fa: { text: fa, dir: 'rtl' },
};
