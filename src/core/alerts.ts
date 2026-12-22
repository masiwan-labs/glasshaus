import { since } from '../details/history.ts';
import type { Hass, HassEntity } from '../types.ts';
import { pct, t } from './i18n.ts';
import { defaultIcon, domainOf, num } from './utils.ts';
/* ------------------------------------------------------------------ */
/* What needs attention in the house                                    */
/* ------------------------------------------------------------------ */
/* Leaks, smoke, openings left open, unlocked or jammed locks, low batteries: found from the entities themselves.
   Used by the Alerts card, the live pill and the glass notifications. */
export type Severity = 'critical' | 'warning' | 'info';
export interface HouseAlert {
  id: string; sev: Severity; icon: string; title: string; sub: string;
  /** What puts it right: a service called on the entity */
  action?: { label: string; svc: [string, string] } | null;
}
export interface AlertOptions { exclude?: string[]; open_minutes?: number; batteries?: boolean; battery_threshold?: number; battery_exclude?: string[] }
export const ALERT_BIN: Record<string, [Severity, string, string]> = {
  moisture: ['critical', 'Water leak detected', 'mdi:water-alert'], smoke: ['critical', 'Smoke detected', 'mdi:smoke-detector-alert'],
  gas: ['critical', 'Gas detected', 'mdi:gas-cylinder'], carbon_monoxide: ['critical', 'Carbon monoxide detected', 'mdi:molecule-co'],
  safety: ['critical', 'Safety problem', 'mdi:shield-alert'], problem: ['warning', 'Problem reported', 'mdi:alert-circle-outline'],
  tamper: ['warning', 'Tampering detected', 'mdi:shield-alert-outline'],
};
export const OPENING = new Set(['door', 'window', 'garage_door', 'opening']);
export const SEV = { critical: 0, warning: 1, info: 2 };

const name = (st: HassEntity): string => st.attributes.friendly_name || st.entity_id;
/** Minutes since the entity took its state */
export const ageOf = (st: HassEntity): number => (Date.now() - new Date(st.last_changed).getTime()) / 60e3;

export const houseAlerts = (h: Hass, c: AlertOptions = {}): HouseAlert[] => {
  const out: HouseAlert[] = [];
  const excl = new Set(c.exclude || []);
  const mins = c.open_minutes ?? 10; const batt = c.battery_threshold ?? 20;
  Object.values(h.states).forEach((st) => {
    const id = st.entity_id; if (excl.has(id)) return;
    const d = domainOf(id); const dc = st.attributes.device_class;
    if (d === 'binary_sensor' && st.state === 'on' && id.startsWith('binary_sensor.idfm_')) {
      out.push({ id, sev: 'warning', icon: 'mdi:train-variant', title: t('{name}: traffic disrupted', { name: name(st) }), sub: st.attributes.description || since(st.last_changed) });
    } else if (d === 'binary_sensor' && st.state === 'on' && ALERT_BIN[dc]) {
      const [sev, msg, ic] = ALERT_BIN[dc];
      out.push({ id, sev, icon: ic, title: t(msg), sub: `${name(st)} · ${since(st.last_changed)}` });
    } else if (d === 'binary_sensor' && st.state === 'on' && OPENING.has(dc) && ageOf(st) >= mins) {
      out.push({ id, sev: 'warning', icon: defaultIcon(st), title: t('{name} is open', { name: name(st) }), sub: t('for {n} min', { n: Math.round(ageOf(st)) }) });
    } else if (d === 'lock' && (st.state === 'unlocked' || st.state === 'jammed') && (st.state === 'jammed' || ageOf(st) >= mins)) {
      out.push({ id, sev: st.state === 'jammed' ? 'critical' : 'warning', icon: 'mdi:lock-open-variant', title: t(st.state === 'jammed' ? '{name} is jammed' : '{name} is unlocked', { name: name(st) }), sub: since(st.last_changed),
        action: st.state === 'unlocked' ? { label: t('Lock it'), svc: ['lock', 'lock'] } : null });
    } else if (d === 'cover' && dc === 'garage' && st.state === 'open' && ageOf(st) >= mins) {
      out.push({ id, sev: 'warning', icon: 'mdi:garage-open', title: t('garage|{name} is open', { name: name(st) }), sub: t('for {n} min', { n: Math.round(ageOf(st)) }), action: { label: t('Close'), svc: ['cover', 'close_cover'] } });
    } else if (d === 'sensor' && dc === 'battery' && c.batteries !== false && Number(st.state) < batt && st.attributes.unit_of_measurement === '%' && !(c.battery_exclude || []).includes(id)) {
      out.push({ id, sev: 'info', icon: 'mdi:battery-alert-variant-outline', title: `${t('Low battery')} · ${pct(num(st.state, 0))}`, sub: name(st) });
    }
  });
  return out;
};
