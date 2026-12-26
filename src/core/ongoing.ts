import type { Hass, HassEntity } from '../types.ts';
import { ageOf, houseAlerts } from './alerts.ts';
import { entitiesOf, findAppliances, isBusy, KIND_ICON, mainEntity, statusOf, type Appliance } from './appliances.ts';
import { domainOf } from './domain.ts';
import { t } from './i18n.ts';
import type { PillPart } from './settings.ts';
import { clockText, durationText } from './utils.ts';
/* ------------------------------------------------------------------ */
/* What is going on in the house right now                              */
/* ------------------------------------------------------------------ */
/* Something open or leaking, timers, running appliances, music: one list, the most important first.
   Used by the live pill, and by the notifications for what has just ended. */

export type OngoingKind = PillPart;

export interface OngoingAction {
  label: string;
  /** Shown instead of the label (which stays its accessible name) */
  icon?: string;
  /** The one that stands out */
  main?: boolean;
  on?: boolean;
  /** Service called on the item's entity, with its data */
  service?: [string, string, Record<string, unknown>?];
  /** What the pill does itself: hide this alert for ten minutes, or until it happens again; ask to be told at the end */
  does?: 'later' | 'dismiss' | 'remind';
}
export interface Ongoing {
  /** Stays the same as long as the same thing goes on */
  key: string;
  kind: OngoingKind;
  entity: string;
  icon: string;
  image?: string;
  title: string;
  /** Second line */
  text: string;
  /** Longer line, once open */
  detail?: string;
  /** 0 to 1: a bar under the text (appliances) or a ring (timers) */
  progress?: number;
  critical?: boolean;
  appliance?: Appliance;
  actions: OngoingAction[];
}
/** Something that has just ended by itself */
export interface Ended { key: string; kind: OngoingKind; entity: string; icon: string; title: string; text: string; at: number }

/** "0:05:00" or "5:00" → seconds */
export const secondsOf = (s: unknown): number => String(s ?? '').split(':').reduce((sum, x) => sum * 60 + (Number(x) || 0), 0);
/** 272 → "4:32", 3725 → "1:02:05" */
export const countdown = (seconds: number): string => {
  const s = Math.max(0, Math.ceil(seconds));
  const two = (n: number) => String(n).padStart(2, '0');
  return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
};
const hidden = (hass: Hass, id: string) => !!hass.entities?.[id]?.hidden;
const nameOf = (st: HassEntity): string => st.attributes.friendly_name || st.entity_id.split('.')[1].replace(/_/g, ' ');
const areaName = (hass: Hass, id: string): string => {
  const e = hass.entities?.[id];
  const area = e?.area_id || (e?.device_id ? hass.devices?.[e.device_id]?.area_id : undefined);
  return (area && hass.areas?.[area]?.name) || '';
};
const line = (...parts: (string | undefined | false)[]) => parts.filter(Boolean).join(' · ');

/* Doors, garage doors, leaks, smoke, a jammed lock. Windows and unlocked locks are often left so on purpose: they stay
   in the Alerts card. "Problem" sensors too: some never go off. */
const OPEN_MINUTES = 5;
const alertsOf = (hass: Hass): Ongoing[] => houseAlerts(hass, { open_minutes: OPEN_MINUTES, batteries: false, silent: false }).filter((a) => {
  const st = hass.states[a.id], dc = st.attributes.device_class;
  if (hidden(hass, a.id) || a.id.startsWith('binary_sensor.idfm_')) return false;
  return a.sev === 'critical' || dc === 'door' || dc === 'garage_door' || domainOf(a.id) === 'cover';
}).sort((a, b) => Number(b.sev === 'critical') - Number(a.sev === 'critical')).map((a) => {
  const st = hass.states[a.id];
  const critical = a.sev === 'critical';
  return {
    key: `${a.id}|${st.last_changed}`, kind: 'alerts' as const, entity: a.id, icon: a.icon, critical,
    title: critical ? a.title : nameOf(st), text: critical ? a.sub : t('open for {time}', { time: durationText(ageOf(st)) }),
    detail: line(areaName(hass, a.id), t('since {time}', { time: clockText(new Date(st.last_changed)) })),
    actions: [{ label: t('Remind me in 10 min'), does: 'later' as const },
      a.action ? { label: a.action.label, service: a.action.svc, main: true } : { label: t('OK'), does: 'dismiss' as const, main: true }],
  };
});

const timersOf = (hass: Hass, now: number): Ongoing[] => Object.values(hass.states)
  .filter((st) => domainOf(st.entity_id) === 'timer' && (st.state === 'active' || st.state === 'paused') && !hidden(hass, st.entity_id))
  .map((st) => {
    const active = st.state === 'active';
    const end = Date.parse(st.attributes.finishes_at);
    const left = active ? Math.max(0, (end - now) / 1000) : secondsOf(st.attributes.remaining);
    const total = Math.max(secondsOf(st.attributes.duration), left, 1);
    return { left, item: {
      key: st.entity_id, kind: 'timers' as const, entity: st.entity_id, icon: 'mdi:timer-outline', title: nameOf(st),
      text: active ? countdown(left) : line(countdown(left), t('Paused')), detail: active ? t('Ends at {time}', { time: clockText(end) }) : t('Paused'), progress: left / total,
      actions: [{ label: t('+1 min'), service: ['timer', 'start', { duration: Math.ceil(left) + 60 }] as [string, string, Record<string, unknown>] },
        active ? { label: t('Pause'), service: ['timer', 'pause'] as [string, string] } : { label: t('Resume'), service: ['timer', 'start'] as [string, string] },
        { label: t('timer|Stop'), service: ['timer', 'cancel'] as [string, string], main: true }],
    } };
  }).sort((a, b) => a.left - b.left).map((x) => x.item);

const appliancesOf = (hass: Hass, now: number, changed: () => void): Ongoing[] => findAppliances(hass)
  .map((a) => ({ a, s: statusOf(hass, a, changed, now) })).filter(({ a, s }) => isBusy(s) && !entitiesOf(a).some((id) => hidden(hass, id)))
  .sort((x, y) => (x.s.remaining ?? 1e6) - (y.s.remaining ?? 1e6))
  .map(({ a, s }) => ({
    key: mainEntity(a), kind: 'appliances' as const, entity: mainEntity(a), icon: a.icon || KIND_ICON[a.kind], title: a.name, appliance: a, progress: s.progress,
    text: s.phase === 'attention' ? t('Needs attention') : s.phase === 'paused' ? t('Paused')
      : s.remaining ? t(s.estimated ? 'about {time} left' : '{time} left', { time: durationText(s.remaining) }) : t('Running'),
    detail: line(s.program, s.endsAt ? t('Ends at {time}', { time: clockText(s.endsAt) }) : s.startedAt ? t('since {time}', { time: clockText(s.startedAt) }) : ''),
    actions: [{ label: t('Notify me when it\'s done'), does: 'remind' as const, main: true }],
  }));

/* What plays, and what was paused less than a minute ago (so that it can be resumed) */
const mediaOf = (hass: Hass): Ongoing[] => {
  const seen = new Set<string>();
  return Object.values(hass.states).filter((st) => {
    if (domainOf(st.entity_id) !== 'media_player' || hidden(hass, st.entity_id) || !st.attributes.media_title) return false;
    if (st.state !== 'playing' && !(st.state === 'paused' && ageOf(st) < 1)) return false;
    /* Speakers playing together are one */
    const what = `${st.attributes.media_title}|${st.attributes.media_artist || ''}`;
    return !seen.has(what) && !!seen.add(what);
  }).sort((a, b) => Number(b.state === 'playing') - Number(a.state === 'playing')).map((st) => {
    const at = st.attributes, playing = st.state === 'playing', can = (bit: number) => (Number(at.supported_features ?? 0) & bit) !== 0 || at.supported_features === undefined;
    const button = (label: string, icon: string, service: string, main = false): OngoingAction => ({ label, icon, main, service: ['media_player', service] });
    return {
      key: st.entity_id, kind: 'media' as const, entity: st.entity_id, icon: at.device_class === 'tv' ? 'mdi:television' : 'mdi:music', image: at.entity_picture, title: at.media_title,
      text: line(at.media_artist || at.app_name, areaName(hass, st.entity_id) || (!at.media_artist && nameOf(st))),
      detail: line(nameOf(st), at.volume_level != null && t('Volume {n}%', { n: Math.round(at.volume_level * 100) })),
      actions: [...(can(16) ? [button(t('Previous'), 'mdi:skip-previous', 'media_previous_track')] : []),
        playing ? button(t('Pause'), 'mdi:pause', 'media_pause', true) : button(t('Play'), 'mdi:play', 'media_play', true),
        ...(can(32) ? [button(t('Next'), 'mdi:skip-next', 'media_next_track')] : [])],
    };
  });
};

/** Everything going on, the most important first. changed: called when the past of an appliance has been read */
export const ongoing = (hass: Hass, wanted: Record<OngoingKind, boolean>, changed: () => void = () => {}, now = Date.now()): Ongoing[] => [
  ...(wanted.alerts ? alertsOf(hass) : []), ...(wanted.timers ? timersOf(hass, now) : []),
  ...(wanted.appliances ? appliancesOf(hass, now, changed) : []), ...(wanted.media ? mediaOf(hass) : []),
];

/* ------------------------------------------------------------------ */
/* What has just ended                                                  */
/* ------------------------------------------------------------------ */
const running = new Map<string, { kind: OngoingKind; ends?: number }>();
const listeners = new Set<(e: Ended) => void>();
/** Called when a timer reaches zero or an appliance finishes, while the page is open */
export const onEnded = (fn: (e: Ended) => void): (() => void) => { listeners.add(fn); return () => listeners.delete(fn); };

/** Looks at the timers and appliances; run on each change of state, or every second */
export const followEnds = (hass: Hass, now = Date.now()): void => {
  const tell = (e: Omit<Ended, 'at'>) => listeners.forEach((fn) => fn({ ...e, at: now }));
  for (const st of Object.values(hass.states)) {
    const id = st.entity_id;
    if (domainOf(id) !== 'timer') continue;
    if (st.state === 'active') running.set(id, { kind: 'timers', ends: Date.parse(st.attributes.finishes_at) });
    else if (running.has(id)) {
      const { ends } = running.get(id)!;
      running.delete(id);
      /* Stopped by hand before its end: nothing to say */
      if (st.state === 'idle' && ends! <= now + 1500 && !hidden(hass, id)) tell({ key: id, kind: 'timers', entity: id, icon: 'mdi:timer-outline', title: nameOf(st), text: t('Time\'s up') });
    }
  }
  for (const a of findAppliances(hass)) {
    const id = mainEntity(a), s = statusOf(hass, a, undefined, now);
    if (isBusy(s)) running.set(id, { kind: 'appliances' });
    else if (s.phase !== 'unknown' && running.delete(id) && s.phase === 'done' && !hidden(hass, id)) {
      tell({ key: id, kind: 'appliances', entity: id, icon: a.icon || KIND_ICON[a.kind], title: t('{name} finished', { name: a.name }), text: s.program || t('It can be emptied') });
    }
  }
};
