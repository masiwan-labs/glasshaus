import type { Hass } from '../../types.ts';
/* ------------------------------------------------------------------ */
/* What a usual day looks like for a sensor, hour by hour. No screen here. */
/* ------------------------------------------------------------------ */
/** An hour of Home Assistant's long-term statistics: its average, or what a meter counted */
export interface Hour { start: number; mean?: number | null; change?: number | null }
export interface Usual { low: number[]; mid: number[]; high: number[] }
/** Days needed before calling anything usual */
export const ENOUGH = 4;
const WEEKS = 4;

export const pastHours = async (hass: Hass, id: string, today: number): Promise<Hour[]> => {
  const start = new Date(today);
  start.setDate(start.getDate() - WEEKS * 7);
  const res = await hass.callWS({ type: 'recorder/statistics_during_period', start_time: start.toISOString(), end_time: new Date(today).toISOString(), statistic_ids: [id], period: 'hour', types: ['mean', 'change'] });
  return (res?.[id] || []).map((h: any) => ({ ...h, start: typeof h.start === 'number' ? h.start : +new Date(h.start) }));
};

const at = (sorted: number[], part: number): number => { const k = part * (sorted.length - 1), i = Math.floor(k); return sorted[i] + (sorted[Math.min(i + 1, sorted.length - 1)] - sorted[i]) * (k - i); };
const weekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;
/** Eight days out of ten, hour by hour, among the days like today (working days or weekends) as soon as there are enough of them.
    A meter: what it counted since midnight. The number of days when there are not enough */
export const usualDay = (hours: Hour[], today: number, meter: boolean): Usual | number => {
  const days = new Map<string, { day: Date; hours: (number | undefined)[] }>();
  for (const h of hours) {
    const d = new Date(h.start), v = meter ? h.change : h.mean;
    if (v == null || !Number.isFinite(v)) continue;
    const key = d.toDateString();
    if (!days.has(key)) days.set(key, { day: d, hours: Array(24).fill(undefined) });
    days.get(key)!.hours[d.getHours()] = v;
  }
  /* A day with holes (Home Assistant was off) says little; the hour skipped in spring is not a hole */
  const whole = [...days.values()].filter((d) => d.hours.filter((v) => v !== undefined).length >= 22);
  if (whole.length < ENOUGH) return whole.length;
  const alike = whole.filter((d) => weekend(d.day) === weekend(new Date(today)));
  const kept = (alike.length >= ENOUGH ? alike : whole).map((d) => {
    let sum = 0, last = d.hours.find((v) => v !== undefined)!;
    return d.hours.map((v) => { if (meter) { sum += v ?? 0; return sum; } last = v ?? last; return last; });
  });
  const by = (part: number) => Array.from({ length: 24 }, (_, h) => at(kept.map((d) => d[h]).sort((a, b) => a - b), part));
  return { low: by(0.1), mid: by(0.5), high: by(0.9) };
};

/** Hours of today out of the usual range, and by how much compared with its nearest edge. A small step aside doesn't count */
export const unusual = (today: number[], usual: Usual): { hour: number; by: number }[] => {
  const slack = Math.max((Math.max(...usual.high) - Math.min(...usual.low)) * 0.06, Math.abs(Math.max(...usual.high)) * 0.01);
  return today.flatMap((v, hour) => { const by = v > usual.high[hour] ? v - usual.high[hour] : v < usual.low[hour] ? v - usual.low[hour] : 0; return Math.abs(by) > slack ? [{ hour, by }] : []; });
};
