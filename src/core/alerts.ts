import { since } from '../details/history.ts';
import type { Hass, HassEntity } from '../types.ts';
import { adviceHint, adviceIcon, adviceTitle, airAlert, houseAir, measureText } from './air.ts';
import { plain } from './appliances.ts';
import { checkup } from './checkup.ts';
import { pct, plural, t } from './i18n.ts';
import { houseSettings } from './settings.ts';
import { defaultIcon, domainOf } from './utils.ts';
/* ------------------------------------------------------------------ */
/* What needs attention in the house                                    */
/* ------------------------------------------------------------------ */
/* Leaks, smoke, openings left open, unlocked or jammed locks, low batteries, devices that no longer answer, a room to air: found from the entities themselves.
   Used by the Alerts card, the live pill and the glass notifications. */
export type Severity = 'critical' | 'warning' | 'info';
export interface HouseAlert {
  id: string; sev: Severity; icon: string; title: string; sub: string;
  /** What puts it right: a service called on the entity */
  action?: { label: string; svc: [string, string] } | null;
  /** Told whole by the panel's check-up: a tap opens it */
  checkup?: boolean;
}
export interface AlertOptions { exclude?: string[]; open_minutes?: number; batteries?: boolean; silent?: boolean; air?: boolean; battery_threshold?: number; battery_exclude?: string[] }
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

/** Alerts cards on the page, and the summary of the day: what they tell isn't said again by the live pill */
interface AlertsBanner {
  isConnected: boolean; tells(id: string): boolean;
  /** Alerts card only: is this alert on screen, with room for its reason? */ explains?(id: string, by?: string): boolean;
  /** Alerts card only: how many alerts it has */ count?(): number;
}
const banners = new Set<AlertsBanner>();
const bannerListeners = new Set<() => void>();
/** Called when an Alerts card comes or goes */
export const onBanners = (fn: () => void): (() => void) => { bannerListeners.add(fn); return () => bannerListeners.delete(fn); };
export const addBanner = (card: AlertsBanner): void => { banners.add(card); bannerListeners.forEach((fn) => fn()); };
/* A moment later: a page that is redrawn takes its cards out and puts them back */
export const removeBanner = (card: AlertsBanner): void => { banners.delete(card); setTimeout(() => bannerListeners.forEach((fn) => fn()), 400); };
export const toldByBanner = (id: string, except?: AlertsBanner): boolean => [...banners].some((c) => c !== except && c.isConnected && c.tells(id));

const DOORBELL = /\b(door ?bell|sonnette|turklingel|deurbel|timbre)\b/;
/** A doorbell: an event entity of that class, or a binary sensor or event named so */
export const isDoorbell = (id: string, attributes: Record<string, any>): boolean => {
  const d = domainOf(id);
  if (d === 'event') return attributes.device_class === 'doorbell' || (attributes.device_class !== 'motion' && DOORBELL.test(plain(id.split('.')[1])));
  return d === 'binary_sensor' && ['', 'occupancy', 'sound', 'opening'].includes(String(attributes.device_class ?? '')) && DOORBELL.test(plain(id.split('.')[1]))
    && !/\b(motion|person|battery|connect|connected|connectivity|update|problem|tamper)\b/.test(plain(id.split('.')[1]));
};

/* ---- One thing is said in one place ----
   The summary knows why an open window matters now (rain, nobody home…). When an Alerts card shows that window, the alert gives
   the reason and the summary leaves its sentence out; when the live pill shows a machine, the summary leaves it to the pill. */
const said = { reasons: new Map<string, string>(), pill: new Set<string>() };
const same = (a: Iterable<unknown>, b: Iterable<unknown>) => JSON.stringify([...a]) === JSON.stringify([...b]);
/** Something on the page has changed what the others should say (a moment later: they may be drawing themselves) */
export const bannersChanged = (): void => queueMicrotask(() => bannerListeners.forEach((fn) => fn()));
export const giveReasons = (reasons: Map<string, string>): void => { if (!same(said.reasons, reasons)) { said.reasons = reasons; bannersChanged(); } };
export const reasonOf = (id: string): string | undefined => said.reasons.get(id);
export const pillShows = (ids: string[]): void => { if (!same(said.pill, ids)) { said.pill = new Set(ids); bannersChanged(); } };
export const inPill = (id: string): boolean => said.pill.has(id);
export const explainedByBanner = (id: string, by?: string): boolean => [...banners].some((c) => c.isConnected && !!c.explains?.(id, by));
/** Alerts told by the page's Alerts cards; undefined without such a card */
export const bannerCount = (): number | undefined => { const cards = [...banners].filter((c) => c.isConnected && c.count); return cards.length ? cards.reduce((n, c) => n + c.count!(), 0) : undefined; };

export const houseAlerts = (h: Hass, c: AlertOptions = {}): HouseAlert[] => {
  const out: HouseAlert[] = [];
  const excl = new Set(c.exclude || []);
  const mins = c.open_minutes ?? 10;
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
    } else if (d === 'cover' && (dc === 'garage' || dc === 'gate') && st.state === 'open' && ageOf(st) >= mins) {
      out.push({ id, sev: 'warning', icon: dc === 'gate' ? 'mdi:gate-open' : 'mdi:garage-open', title: t('garage|{name} is open', { name: name(st) }), sub: t('for {n} min', { n: Math.round(ageOf(st)) }), action: { label: t('Close'), svc: ['cover', 'close_cover'] } });
    }
  });
  if (c.batteries !== false || c.silent !== false) {
    /* One line for all the batteries, one for all the silent devices: they must not bury a leak or an open door */
    const { low, silent } = checkup(h, { ...c, ignored: houseSettings().ignored });
    const names = (list: { name: string }[]) => list.map((x) => x.name).join(', ');
    if (c.batteries !== false && low.length) {
      const [first] = low;
      out.push({ id: first.entity, sev: 'info', icon: 'mdi:battery-alert-variant-outline', sub: names(low), checkup: true,
        title: low.length > 1 ? plural(low.length, '{n} battery to change', '{n} batteries to change') : [t('Low battery'), first.level === null ? '' : pct(Math.round(first.level))].filter(Boolean).join(' · ') });
    }
    if (c.silent !== false && silent.length) {
      out.push({ id: silent[0].entity, sev: 'info', icon: 'mdi:lan-disconnect', sub: names(silent), checkup: true, title: plural(silent.length, '{n} device no longer answers', '{n} devices no longer answer') });
    }
  }
  if (c.air !== false) {
    const { rooms, out: outside } = houseAir(h);
    rooms.forEach((x) => {
      const a = airAlert(x); if (!a) return;
      const because = a.because!.entity, id = a.device || because;
      if (excl.has(id) || excl.has(because)) return;
      out.push({ id, sev: a.kind === 'leave' ? 'critical' : 'warning', icon: adviceIcon(a.kind), title: `${x.room.name}${t(': ')}${adviceTitle(a.kind).replace(/^./, (l) => l.toLocaleLowerCase())}`,
        sub: [measureText(a.because!), adviceHint(a.kind, outside)].filter(Boolean).join(' · '), action: a.device ? { label: t('Turn on'), svc: ['homeassistant', 'turn_on'] } : null });
    });
  }
  return out;
};
