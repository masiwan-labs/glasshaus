import { FR } from './i18n-fr.ts';
import type { Hass } from '../types.ts';
import { personalSettings } from './settings.ts';
/* ------------------------------------------------------------------ */
/* Languages                                                           */
/* ------------------------------------------------------------------ */
/* The cards speak English, and French when Home Assistant is in French.
   Texts are written in English in the code; FR (i18n-fr.ts) gives their French version.
   A key can carry a context before "|" when one English word has two translations
   ("door|Open" shows "Open" in English, "Ouverte" in French). See CONTRIBUTING.md to add a language. */
export type Language = 'en' | 'fr';
const DICTIONARIES: Partial<Record<Language, Record<string, string>>> = { fr: FR };

const pick = (code: string | undefined | null): Language | undefined => {
  if (!code) return undefined;
  const short = String(code).toLowerCase().split(/[-_]/)[0];
  return short === 'fr' ? 'fr' : 'en';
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
export const locale = (): string => (current === 'fr' ? 'fr-FR' : 'en-GB');

/** Translates an English text; {name} placeholders are filled from vars */
export const t = (text: string, vars?: Record<string, string | number>): string => {
  let s = DICTIONARIES[current]?.[text] ?? text;
  if (s === text) { const bar = s.indexOf('|'); if (bar >= 0) s = s.slice(bar + 1); }
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m)) : s;
};
/** Percentage with the language's typography: "40%" or "40 %" */
export const pct = (n: number | string): string => (current === 'fr' ? `${n} %` : `${n}%`);
/** Plural: one or many (French counts 0 and 1 as singular) */
export const plural = (n: number, one: string, many: string, vars: Record<string, string | number> = {}): string =>
  t(n === 1 || (current === 'fr' && n === 0) ? one : many, { n, ...vars });
/** Hour of a forecast: "14h" in French, "14:00" in English */
export const hourText = (date: string | number | Date): string => { const h = new Date(date).getHours(); return current === 'fr' ? `${h}h` : `${h}:00`; };
