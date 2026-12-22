import { locale, t } from '../../core/i18n.ts';
import type { Hass } from '../../types.ts';
/* ------------------------------------------------------------------ */
/* Calendar events and days                                            */
/* ------------------------------------------------------------------ */
/* Pure functions: reading Home Assistant's events, sharing them out over the days, saying dates in words. */

export interface CalEvent {
  /** Stable within a load (calendar, start, title) */
  key: string;
  summary: string;
  start: Date;
  /** First moment after the event */
  end: Date;
  allDay: boolean;
  location?: string;
  description?: string;
  /** Index of its calendar in the card */
  calendar: number;
  /** A bin collection */
  bin: boolean;
}

export const DAY = 86400e3;
export const startOfDay = (d: Date | number): Date => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
/** The day n days later (calendar days: a change of hour doesn't shift them) */
export const addDays = (d: Date, n: number): Date => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const sameDay = (a: Date, b: Date): boolean => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
/** Whole days from a to b */
export const daysBetween = (a: Date, b: Date): number => Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / DAY);

/** First day of the week (0 = Sunday), from the person's Home Assistant profile, otherwise their language */
export const firstWeekday = (hass: Hass | undefined): number => {
  const chosen = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'].indexOf(hass?.locale?.first_weekday);
  if (chosen >= 0) return chosen;
  const lang = String(hass?.locale?.language || hass?.language || locale());
  try {
    const l = new Intl.Locale(lang) as any;
    const first = (l.getWeekInfo?.() ?? l.weekInfo)?.firstDay;
    if (first) return first % 7;
  } catch { /* unknown language: Monday */ }
  return 1;
};
export const startOfWeek = (d: Date, first: number): Date => { const s = startOfDay(d); return addDays(s, -((s.getDay() - first + 7) % 7)); };

/* "2026-06-20" is that day here, not midnight in London */
const localDate = (s: string): Date => { const [y, m, d] = s.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };

/** Bin day, in the words calendars use (English, French, German, Dutch) */
export const BIN_WORDS = /\b(bins?|bin day|trash|garbage|rubbish|refuse|recycling|green waste|food waste|bulky waste|waste collection|poubelles?|ordures|recyclage|tri s[ée]lectif|bacs? (?:jaune|vert|gris|bleu|marron|noir)s?|d[ée]chets|encombrants|collecte|m[üu]ll|abfall|restm[üu]ll|biotonne|papiertonne|gelber sack|afval|restafval|gft)\b/i;

/** Home Assistant's events (GET calendars/<id>) for a calendar of the card */
export const readEvents = (raw: any[], calendar: number, bins: boolean): CalEvent[] => (raw || []).flatMap((e) => {
  const from = e.start?.dateTime ?? e.start?.date ?? e.start; const to = e.end?.dateTime ?? e.end?.date ?? e.end;
  if (typeof from !== 'string') return [];
  const allDay = !!e.start?.date || /^\d{4}-\d\d-\d\d$/.test(from);
  const start = allDay ? localDate(from) : new Date(from);
  let end = typeof to === 'string' ? (allDay ? localDate(to) : new Date(to)) : start;
  if (!Number.isFinite(start.getTime())) return [];
  if (!(end > start)) end = allDay ? addDays(start, 1) : start;
  const summary = String(e.summary || t('(No title)'));
  return [{
    key: `${calendar}|${from}|${e.uid || ''}|${summary}`, summary, start, end, allDay, calendar, bin: bins || BIN_WORDS.test(summary),
    location: e.location || undefined, description: plainText(e.description),
  }];
});
/* Descriptions can come as HTML (Google Calendar): only their text is kept */
const plainText = (s: unknown): string | undefined => {
  if (!s) return undefined;
  const text = String(s).replace(/<br\s*\/?>|<\/p>|<\/li>/gi, '\n').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;|&rsquo;/g, '’').replace(/&quot;/g, '"');
  return text.replace(/\n{3,}/g, '\n\n').trim().slice(0, 600) || undefined;
};

export const byStart = (a: CalEvent, b: CalEvent): number => Number(b.allDay) - Number(a.allDay) || a.start.getTime() - b.start.getTime() || a.summary.localeCompare(b.summary);
/** The events of a day, all-day ones first */
export const eventsOn = (events: CalEvent[], day: Date): CalEvent[] => {
  const from = startOfDay(day).getTime(); const to = addDays(startOfDay(day), 1).getTime();
  return events.filter((e) => e.start.getTime() < to && (e.end.getTime() > from || (e.end.getTime() === e.start.getTime() && e.start.getTime() >= from))).sort(byStart);
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const weekdayShort = (d: Date): string => cap(d.toLocaleDateString(locale(), { weekday: 'short' }).replace('.', ''));
/** "Today", "Tomorrow", "Monday", then "Mon 24 June" */
export const dayText = (d: Date, now: Date): string => {
  const n = daysBetween(now, d);
  if (n === 0) return t('day|Today');
  if (n === 1) return t('Tomorrow');
  if (n === -1) return t('Yesterday');
  return cap(d.toLocaleDateString(locale(), n > 1 && n < 7 ? { weekday: 'long' } : { weekday: 'short', day: 'numeric', month: 'short' }));
};
export const monthText = (d: Date): string => cap(d.toLocaleDateString(locale(), { month: 'long', year: 'numeric' }));
