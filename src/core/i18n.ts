import { DE } from './i18n-de.ts';
import { ES } from './i18n-es.ts';
import { FR } from './i18n-fr.ts';
import type { Hass } from '../types.ts';
import { personalSettings } from './settings.ts';
/* ------------------------------------------------------------------ */
/* Languages                                                           */
/* ------------------------------------------------------------------ */
/* The cards speak English, and French, German or Spanish when Home Assistant does.
   Texts are written in English in the code; FR, DE and ES (i18n-fr.ts…) give their other versions.
   A key can carry a context before "|" when one English word has two translations
   ("door|Open" shows "Open" in English, "Ouverte" in French). See CONTRIBUTING.md to add a language. */
export const LANGUAGES = ['en', 'fr', 'de', 'es'] as const;
export type Language = (typeof LANGUAGES)[number];
export const DICTIONARIES: Partial<Record<Language, Record<string, string>>> = { fr: FR, de: DE, es: ES };
const LOCALES: Record<Language, string> = { en: 'en-GB', fr: 'fr-FR', de: 'de-DE', es: 'es-ES' };

const pick = (code: string | undefined | null): Language | undefined => {
  if (!code) return undefined;
  const short = String(code).toLowerCase().split(/[-_]/)[0];
  return (LANGUAGES as readonly string[]).includes(short) ? short as Language : 'en';
};
/* Before Home Assistant hands over its state (card picker, first render): the language chosen in
   Home Assistant on this device, otherwise the browser's. */
const guess = (): Language => {
  try {
    const stored = globalThis.localStorage?.getItem('selectedLanguage');
    if (stored) return pick(JSON.parse(stored)) || 'en';
  } catch { /* no storage */ }
  return pick(globalThis.navigator?.language) || 'en';
};
let current: Language = guess();

/** Follows the language of the Home Assistant user (called on every new hass) */
export const setLanguage = (hass: Hass | undefined): void => {
  const own = personalSettings().language;
  const l = own !== 'auto' ? own : pick(hass?.locale?.language || hass?.language);
  if (l) current = l;
};
export const language = (): Language => current;
/** Locale for dates and numbers */
export const locale = (): string => LOCALES[current];

/** Translates an English text; {name} placeholders are filled from vars */
export const t = (text: string, vars?: Record<string, string | number>): string => {
  let s = DICTIONARIES[current]?.[text] ?? text;
  if (s === text) { const bar = s.indexOf('|'); if (bar >= 0) s = s.slice(bar + 1); }
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m)) : s;
};
/** Percentage with the language's typography: "40%" in English, "40 %" in the others */
export const pct = (n: number | string): string => (current === 'en' ? `${n}%` : `${n} %`);
/** Plural: one or many (French counts 0 and 1 as singular) */
export const plural = (n: number, one: string, many: string, vars: Record<string, string | number> = {}): string =>
  t(n === 1 || (current === 'fr' && n === 0) ? one : many, { n, ...vars });
/** Hour of a forecast: "14h" in French, "14:00" in English */
export const hourText = (date: string | number | Date): string => { const h = new Date(date).getHours(); return current === 'fr' ? `${h}h` : `${h}:00`; };
