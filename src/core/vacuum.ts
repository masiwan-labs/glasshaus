import type { Hass, HassEntity } from '../types.ts';
import { domainOf } from './domain.ts';
import { minutesOf } from './appliances.ts';
/* ------------------------------------------------------------------ */
/* Robot vacuums: what goes with them, and cleaning room by room        */
/* ------------------------------------------------------------------ */
/* A robot's battery, map, progress and wear are separate entities of the same device: they are found here.
   The rooms are those linked to Home Assistant areas in the robot's settings (vacuum.clean_area, whatever the brand). */

/** What a robot can do (Home Assistant's VacuumEntityFeature) */
export const FEATURE = { pause: 4, stop: 8, dock: 16, suction: 32, locate: 512, start: 8192, areas: 16384 } as const;
/** Can this robot do it? Without the information, the basic commands are assumed, not the cleaning by room */
export const canDo = (st: HassEntity | undefined, what: keyof typeof FEATURE): boolean => {
  const f = st?.attributes.supported_features;
  return f == null ? !['areas', 'locate', 'suction'].includes(what) : (Number(f) & FEATURE[what]) !== 0;
};

/** A part that wears out, or a sensor to wipe: what is left of it */
export type WearPart = 'filter' | 'main_brush' | 'side_brush' | 'mop' | 'dust_bag' | 'sensors' | 'strainer' | 'dock_brush';
/** Something in the robot or its dock that waits for someone */
export type Trouble = 'clean_water' | 'dirty_water' | 'dust_bin' | 'dust_bag' | 'cleaning_fluid' | 'dock';
export interface VacuumParts {
  battery?: string; charging?: string; room?: string; fault?: string;
  area?: string; time?: string; progress?: string; lastClean?: string;
  /** Several when the robot knows several floors */
  maps: string[]; selectedMap?: string;
  mopMode?: string; water?: string;
  wear: { part: WearPart; id: string }[];
  troubles: { what: Trouble; id: string }[];
}
type One = Exclude<keyof VacuumParts, 'maps' | 'wear' | 'troubles'>;
/* An entity is recognised by the name its integration gives it, the same in every language (translation_key: Roborock,
   Ecovacs, Xiaomi, TP-Link, iRobot), otherwise by the end of its id (Dreame and others, in English or in French) */
const ROLES: [One, string, RegExp][] = [
  ['room', 'sensor', /(^|_)((current|active)_(room|segment|area)|piece_actuelle)$/],
  ['fault', 'sensor', /(^|_)(error|fault|erreur|defaut)(_message)?$/],
  ['area', 'sensor', /(^|_)((cleaning|cleaned|clean|stats)_area|area_cleaned|surface_nettoyee)$/],
  ['time', 'sensor', /(^|_)((cleaning|clean|stats)_(time|duration)|duree_(de|du)_nettoyage)$/],
  ['progress', 'sensor', /(^|_)(clean_percent|clean_progress|cleaning_progress|progression_du_nettoyage)$/],
  ['lastClean', 'sensor', /(^|_)(last_clean_end|last_clean_timestamp|last_mission)$/],
  ['selectedMap', 'select', /(^|_)(selected|active)_map$/],
  ['mopMode', 'select', /(^|_)(mop_mode|cleaning_mode|work_mode)$/],
  ['water', 'select', /(^|_)(mop_intensity|water_amount|water_flow_level|water_volume|mop_pad_humidity)$/],
];
const TROUBLES: [Trouble, RegExp][] = [
  ['clean_water', /(^|_)(clean_box_empty|water_shortage|is_water_shortage|no_water|clean_water_tank_status)$/],
  ['dirty_water', /(^|_)(dirty_box_full|dirty_water_tank_status)$/], ['dust_bin', /(^|_)bin_full$/],
  ['dust_bag', /(^|_)dust_bag_status$/], ['cleaning_fluid', /(^|_)clean_fluid_empty$/], ['dock', /(^|_)dock_error$/],
];
const PARTS: Record<string, WearPart> = {
  filter: 'filter', dust_filter: 'filter', dust_container_filter: 'filter', main_brush: 'main_brush', brush: 'main_brush', side_brush: 'side_brush',
  mop: 'mop', mop_pad: 'mop', round_mop: 'mop', dust_bag: 'dust_bag', sensor: 'sensors', sensor_dirty: 'sensors', strainer: 'strainer', cleaning_brush: 'dock_brush',
};
const PART_NAMES = Object.keys(PARTS).sort((a, b) => b.length - a.length).join('|');
const WEAR = new RegExp(`(^|_)(?:lifespan_(${PART_NAMES})|(${PART_NAMES})_(?:lifespan|(?:life_)?(?:time_left|left_time|left|remaining)))$`);
const wearOf = (key: string): WearPart | undefined => {
  const m = /(tank|outlet|roller_mop|station)_filter|used/.test(key) ? null : key.match(WEAR);
  return m ? PARTS[m[2] || m[3]] : undefined;
};

let cache: { entities: unknown; parts: Map<string, { count: number; parts: VacuumParts }> } | undefined;
/** The entities that go with a robot, on the same device (kept until Home Assistant's registry changes, or an entity comes or goes) */
export const vacuumParts = (hass: Hass, id: string): VacuumParts => {
  if (!cache || cache.entities !== hass.entities) cache = { entities: hass.entities, parts: new Map() };
  const count = Object.keys(hass.states).length;
  const before = cache.parts.get(id);
  if (before?.count === count) return before.parts;
  const parts: VacuumParts = { maps: [], wear: [], troubles: [] };
  const device = hass.entities?.[id]?.device_id;
  if (device) {
    for (const [other, e] of Object.entries(hass.entities!)) {
      const st = e.device_id === device ? hass.states[other] : undefined;
      if (!st || e.hidden) continue;
      const d = domainOf(other), dc = st.attributes.device_class, key = e.translation_key || other.split('.')[1];
      if (d === 'image' || (d === 'camera' && /(^|_)map/.test(key))) { parts.maps.push(other); continue; }
      if (d === 'sensor' && dc === 'battery') { parts.battery ||= other; continue; }
      if (d === 'binary_sensor' && dc === 'battery_charging') { parts.charging ||= other; continue; }
      const trouble = d === 'sensor' || d === 'binary_sensor' ? TROUBLES.find(([, re]) => re.test(key))?.[0] : undefined;
      if (trouble) { parts.troubles.push({ what: trouble, id: other }); continue; }
      const part = d === 'sensor' ? wearOf(key) : undefined;
      /* In % and in hours: once is enough */
      if (part) { if (!parts.wear.some((w) => w.part === part)) parts.wear.push({ part, id: other }); continue; }
      const role = /(^|_)(total|average|dock|mapping)_/.test(key) ? undefined : ROLES.find(([, domain, re]) => domain === d && re.test(key))?.[0];
      if (role) parts[role] ||= other;
    }
  }
  cache.parts.set(id, { count, parts });
  return parts;
};
/** Every entity followed for a robot */
export const partIds = (p: VacuumParts): string[] => [p.battery, p.charging, p.room, p.fault, p.area, p.time, p.progress, p.lastClean, p.selectedMap, p.mopMode, p.water,
  ...p.maps, ...p.wear.map((w) => w.id), ...p.troubles.map((x) => x.id)].filter((x): x is string => !!x);

const known = (st: HassEntity | undefined): st is HassEntity => !!st && !['unknown', 'unavailable', ''].includes(st.state);
const numberOf = (hass: Hass, id?: string): number | undefined => { const st = hass.states[id || '']; return known(st) && Number.isFinite(Number(st.state)) ? Number(st.state) : undefined; };

/** The run going on: surface, minutes, 0 to 1. Each one only if the robot says it */
export const runOf = (hass: Hass, p: VacuumParts): { area?: number; unit: string; minutes?: number; progress?: number } => {
  const progress = numberOf(hass, p.progress);
  return { area: numberOf(hass, p.area), unit: hass.states[p.area || '']?.attributes.unit_of_measurement || 'm²', minutes: minutesOf(hass.states[p.time || '']),
    progress: progress === undefined ? undefined : Math.max(0, Math.min(1, progress / 100)) };
};

export interface Wear { part: WearPart; id: string; percent?: number; hours?: number; due: boolean }
/** What is left of each part: due under 5 %, or once its time has run out */
export const wearsOf = (hass: Hass, p: VacuumParts): Wear[] => p.wear.flatMap(({ part, id }): Wear[] => {
  const v = numberOf(hass, id);
  if (v === undefined) return [];
  if (hass.states[id].attributes.unit_of_measurement === '%') return [{ part, id, percent: Math.max(0, Math.round(v)), due: v < 5 }];
  /* A time past its end can be negative */
  const minutes = v <= 0 ? 0 : minutesOf(hass.states[id]);
  return minutes === undefined ? [] : [{ part, id, hours: Math.round(minutes / 60), due: minutes <= 0 }];
});
/** What waits for someone in the robot or its dock: binary "problem" sensors, or states with words */
export const troublesOf = (hass: Hass, p: VacuumParts): { what: Trouble; id: string }[] => p.troubles.filter(({ what, id }, i) => {
  const st = hass.states[id];
  if (!known(st) || p.troubles.findIndex((x) => x.what === what && on(hass.states[x.id], what)) !== i) return false;
  return on(st, what);
});
const on = (st: HassEntity | undefined, what: Trouble): boolean => known(st) && (domainOf(st.entity_id) === 'binary_sensor' ? st.state === 'on'
  : what === 'dock' ? !/^(ok|none|no_error)$/i.test(st.state) : /full|low|empty|check/i.test(st.state));

/** The map to show: the one chosen in the configuration, the floor the robot is on, otherwise the latest */
export const mapOf = (hass: Hass, p: VacuumParts, chosen?: string): HassEntity | undefined => {
  if (chosen) return hass.states[chosen];
  const maps = p.maps.map((id) => hass.states[id]).filter((st) => known(st) && st.attributes.entity_picture);
  const floor = hass.states[p.selectedMap || '']?.state.toLowerCase();
  return maps.find((st) => floor && String(st.attributes.friendly_name || '').toLowerCase().endsWith(floor)) || maps.sort((a, b) => Date.parse(b.last_updated) - Date.parse(a.last_updated))[0];
};
/** Its picture, asked again when it changes; a map given as a camera is asked again at each `turn` */
export const mapPicture = (st: HassEntity, turn: number): string => {
  const url = String(st.attributes.entity_picture || '');
  return !url || url.startsWith('data:') ? url : `${url}${url.includes('?') ? '&' : '?'}state=${encodeURIComponent(domainOf(st.entity_id) === 'camera' ? String(turn) : st.state)}`;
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
