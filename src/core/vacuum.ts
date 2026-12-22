import type { Hass, HassEntity } from '../types.ts';
import { domainOf } from './domain.ts';
/* ------------------------------------------------------------------ */
/* Robot vacuums: what goes with them, and cleaning room by room        */
/* ------------------------------------------------------------------ */
/* A robot's battery, its current room and its fault are separate entities of the same device: they are found here.
   The rooms are those linked to Home Assistant areas in the robot's settings (vacuum.clean_area, whatever the brand). */

/** What a robot can do (Home Assistant's VacuumEntityFeature) */
export const FEATURE = { pause: 4, stop: 8, dock: 16, locate: 512, start: 8192, areas: 16384 } as const;
/** Can this robot do it? Without the information, the basic commands are assumed, not the cleaning by room */
export const canDo = (st: HassEntity | undefined, what: keyof typeof FEATURE): boolean => {
  const f = st?.attributes.supported_features;
  return f == null ? what !== 'areas' && what !== 'locate' : (Number(f) & FEATURE[what]) !== 0;
};

export interface VacuumParts { battery?: string; charging?: string; room?: string; fault?: string }
let cache: { entities: unknown; parts: Map<string, VacuumParts> } | undefined;
/** The entities that go with a robot, on the same device (kept until Home Assistant's registry changes) */
export const vacuumParts = (hass: Hass, id: string): VacuumParts => {
  if (!cache || cache.entities !== hass.entities) cache = { entities: hass.entities, parts: new Map() };
  const known = cache.parts.get(id);
  if (known) return known;
  const parts: VacuumParts = {};
  const device = hass.entities?.[id]?.device_id;
  if (device) {
    for (const [other, e] of Object.entries(hass.entities!)) {
      const st = e.device_id === device ? hass.states[other] : undefined;
      if (!st) continue;
      const d = domainOf(other), dc = st.attributes.device_class, name = other.split('.')[1];
      if (d === 'sensor' && dc === 'battery') parts.battery ||= other;
      else if (d === 'binary_sensor' && dc === 'battery_charging') parts.charging ||= other;
      else if (d === 'sensor' && /(current|active)_(room|segment|area)|piece_actuelle/.test(name)) parts.room ||= other;
      else if (d === 'sensor' && /_(error|fault|erreur|defaut)(_message)?$/.test(name)) parts.fault ||= other;
    }
  }
  /* The states may arrive after the registry: only what was found is kept */
  if (Object.keys(parts).length) cache.parts.set(id, parts);
  return parts;
};

/** Battery level in %, from its own sensor, otherwise from the attribute of older integrations */
export const vacuumBattery = (hass: Hass, id: string, sensor?: string): number | undefined => {
  const s = hass.states[sensor || vacuumParts(hass, id).battery || ''];
  for (const v of [s?.state, hass.states[id]?.attributes.battery_level]) if (v != null && v !== '' && Number.isFinite(Number(v))) return Number(v);
  return undefined;
};

/** The areas linked to the robot's rooms in its settings (their ids). Nothing linked: empty */
export const linkedAreas = async (hass: Hass, id: string): Promise<string[]> => {
  const entry = await hass.callWS<{ options?: { vacuum?: { area_mapping?: Record<string, string[]> } } }>({ type: 'config/entity_registry/get', entity_id: id });
  return Object.entries(entry?.options?.vacuum?.area_mapping || {}).filter(([, segments]) => segments?.length).map(([area]) => area);
};
/** Called when the robot's settings change. Returns what stops it */
export const onSettingsOf = (hass: Hass, id: string, fn: () => void): (() => void) => {
  let stopped = false, stop: (() => void) | undefined;
  hass.connection?.subscribeMessage<{ data?: { entity_id?: string } }>((e) => { if (!stopped && e?.data?.entity_id === id) fn(); }, { type: 'subscribe_events', event_type: 'entity_registry_updated' })
    .then((off) => { if (stopped) off(); else stop = off; }, () => {});
  return () => { stopped = true; stop?.(); };
};

/* ------------------------------------------------------------------ */
/* Rooms asked from the cards                                           */
/* ------------------------------------------------------------------ */
/* Home Assistant doesn't say which rooms a robot was sent to: what was asked from this page is remembered until the
   robot has finished. */
const START_WITHIN = 60e3;
const asked = new Map<string, { areas: string[]; at: number; started: boolean }>();
const listeners = new Set<() => void>();
export const onAsked = (fn: () => void): (() => void) => { listeners.add(fn); return () => listeners.delete(fn); };
const changed = () => listeners.forEach((fn) => fn());
const busy = (state: string | undefined) => state === 'cleaning' || state === 'paused';

/** The rooms the robot was asked to clean, while it is at it */
export const askedAreas = (hass: Hass, id: string, now = Date.now()): string[] => {
  const a = asked.get(id);
  if (!a) return [];
  if (busy(hass.states[id]?.state)) { a.started = true; return a.areas; }
  /* Not cleaning: finished, or about to leave its dock */
  if (a.started || now - a.at > START_WITHIN) { asked.delete(id); return []; }
  return a.areas;
};
export const forgetAsked = (id: string): void => { if (asked.delete(id)) changed(); };
export const cleanAreas = async (hass: Hass, id: string, areas: string[]): Promise<void> => {
  asked.set(id, { areas, at: Date.now(), started: false });
  changed();
  /* Refused (robot offline, room no longer linked…): Home Assistant shows why */
  try { await hass.callService('vacuum', 'clean_area', { entity_id: id, cleaning_area_id: areas }); } catch { forgetAsked(id); }
};
