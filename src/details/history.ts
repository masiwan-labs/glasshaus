import type { Hass } from '../types.ts';
import { t } from '../core/i18n.ts';
/* ------------------------------------------------------------------ */
/* History (shared)                                                    */
/* ------------------------------------------------------------------ */
/** A history point: instant (ms) and state */
export interface Point { t: number; s: string }
export const fetchHistory = async (hass: Hass | undefined, entityId: string, hours: number): Promise<Point[]> => {
  if (!hass || !hass.callWS) return [];
  const end = new Date(); const start = new Date(end.getTime() - hours * 3600e3);
  const res = await hass.callWS({
    type: 'history/history_during_period', start_time: start.toISOString(), end_time: end.toISOString(),
    entity_ids: [entityId], minimal_response: true, no_attributes: true,
  });
  return (res[entityId] || []).map((p) => ({ t: p.readVal ? p.readVal * 1000 : new Date(p.last_updated || p.last_changed).getTime(), s: p.s ?? p.state }));
};
export const bucket = (pts: Point[], hours: number, n: number): (number | null)[] => {
  const end = Date.now(); const start = end - hours * 3600e3; const step = (hours * 3600e3) / n;
  const num_ = pts.map((p) => ({ t: p.t, v: Number(p.s) })).filter((p) => Number.isFinite(p.v));
  const out: (number | null)[] = []; let last = num_.length ? num_[0].v : null; let j = 0;
  for (let i = 0; i < n; i++) {
    const bEnd = start + (i + 1) * step; const vals: number[] = [];
    while (j < num_.length && num_[j].t < bEnd) { vals.push(num_[j].v); last = num_[j].v; j++; }
    out.push(vals.length ? vals.reduce((x, y) => x + y, 0) / vals.length : last);
  }
  return out;
};
export const since = (iso: string): string => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (!Number.isFinite(s)) return '';
  if (s < 60) return t('just now');
  if (s < 3600) return t('{n} min ago', { n: Math.round(s / 60) });
  if (s < 86400) return t('{n} h ago', { n: Math.round(s / 3600) });
  return t('{n} d ago', { n: Math.round(s / 86400) });
};

