import { OPENING, isDoorbell } from '../../core/alerts.ts';
import { domainOf } from '../../core/domain.ts';
import { withoutMembers } from '../../core/undo.ts';
import { detectRooms, roomIcon, stripAccents } from '../setup/generator.ts';
import { FAR, MIN, SIDES, arrange, clamp, outerSide, place, snap, spotOf, type Opening, type Room, type Side } from './geometry.ts';
import type { CardConfig, Hass } from '../../types.ts';
/* ------------------------------------------------------------------ */
/* The house behind the plan: Home Assistant's areas and floors         */
/* ------------------------------------------------------------------ */
/* The rooms' names, floors, lights, doors and windows come from Home Assistant; the configuration only says where things are.
   A light added to an area later shows up by itself. */

/** A room as written in the configuration */
export interface RoomConfig {
  area?: string; name?: string; icon?: string; kind?: string; floor?: string; outdoor?: boolean;
  temperature?: string; entities?: string[]; navigation_path?: string;
  x?: number; y?: number; w?: number; h?: number;
  /** Place of a light [from the left, from the back], or of a door or window [side, along it], from 0 to 1 */
  places?: Record<string, [number, number] | [Side, number]>;
}
export interface PlanRoom extends Room {
  config: RoomConfig;
  temperature: string | undefined;
  humidity: string | undefined;
  presence: string[];
  /** What the controls show when the room is tapped */
  devices: string[];
}
export interface Floor { id: string; name: string }
export interface Plan {
  floors: Floor[];
  /** The floor shown first: the ground floor */
  main: string;
  rooms: PlanRoom[];
  /** Areas that are not on the plan yet */
  spare: { area: string; name: string; icon: string }[];
}

/* The kind of room, from the icon its name gives (every language the wizard knows), otherwise from its own icon */
const KIND_OF: [RegExp, string][] = [
  [/sofa|television|seat/, 'living'], [/silverware|fridge|stove|chef|countertop/, 'kitchen'], [/table-|table$/, 'dining'], [/bed|teddy|crib|baby/, 'bed'], [/shower|bath|toilet/, 'bath'],
  [/desk|laptop|monitor/, 'office'], [/garage|car/, 'garage'], [/pine|tree|flower|grass|balcony|umbrella|pool/, 'garden'], [/washing|tumble/, 'laundry'], [/hanger|wardrobe/, 'closet'], [/door|stairs/, 'hall'],
];
/* Too vague for the wizard's icons, but here it must not get walls */
const OUTSIDE = /\b(outside|dehors|exterieur|aussen|außen|afuera|terrace|yard|deck|pool|piscine)\b/;
const kindOf = (name: string, icon?: string): string => {
  if (OUTSIDE.test(stripAccents(name).toLowerCase())) return 'garden';
  const guess = roomIcon(name);
  const hit = (i: string | undefined) => KIND_OF.find(([re]) => i && re.test(i))?.[1];
  return hit(guess) || hit(icon) || 'other';
};
export const KINDS = ['living', 'kitchen', 'dining', 'bed', 'bath', 'office', 'hall', 'laundry', 'closet', 'garage', 'garden', 'other'];

const typeOf = (hass: Hass, id: string): Opening['type'] => {
  const dc = hass.states[id]?.attributes.device_class;
  return dc === 'garage_door' || dc === 'garage' || dc === 'gate' ? 'garage' : dc === 'window' ? 'window' : 'door';
};
const isOpening = (hass: Hass, id: string): boolean => {
  const st = hass.states[id], dc = st?.attributes.device_class;
  if (!st) return false;
  return domainOf(id) === 'binary_sensor' ? OPENING.has(dc) && !isDoorbell(id, st.attributes) : domainOf(id) === 'cover' && ['garage', 'gate', 'door', 'window'].includes(dc);
};
const PRESENCE = ['occupancy', 'presence', 'motion'];
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
export const hasPlace = (r: RoomConfig): boolean => finite(r.x) && finite(r.y) && finite(r.w) && finite(r.h);
const isSide = (v: unknown): v is Side => SIDES.includes(v as Side);

/** The rooms to show, where they go, and what is in them. Without a configuration: every area, arranged by itself. */
export const planOf = (hass: Hass, list: RoomConfig[] | undefined): Plan => {
  const areas = hass.areas || {};
  const found = new Map<string, any>(detectRooms(hass).rooms.map((r) => [r.id, r]));
  const known: Record<string, { floor_id: string; name: string; level?: number | null }> = hass.floors || {};
  const ordered = Object.values(known).sort((a, b) => (a.level ?? 0) - (b.level ?? 0) || a.name.localeCompare(b.name));
  const used = new Set(Object.values(areas).map((a) => a.floor_id).concat((list || []).map((r) => r.floor)));
  const floors = ordered.filter((f) => used.has(f.floor_id));
  const main = (floors.find((f) => (f.level ?? 0) >= 0) || floors[0])?.floor_id || '';
  /* Without a floor, or on one that was deleted: on the ground floor (a garden often has none) */
  const floorOf = (r: RoomConfig) => [r.floor, r.area && areas[r.area]?.floor_id].find((f) => f && known[f]) || main;

  const wanted: RoomConfig[] = list?.length ? list : Object.keys(areas).map((area) => ({ area }));
  const rooms = wanted.map((r): PlanRoom => {
    const area = r.area ? areas[r.area] : undefined, here = r.area ? found.get(r.area) : undefined;
    const name = r.name || area?.name || r.area || '', icon = r.icon || area?.icon || roomIcon(name);
    const kind = r.kind && r.kind !== 'auto' ? r.kind : kindOf(name, icon);
    const added = (r.entities || []).filter((id) => hass.states[id]);
    const all: string[] = here ? [...here.lights, ...here.climateList, ...here.covers, ...here.ventilation, ...here.mediaList, ...here.plugs, ...here.locks, ...here.vacuums, ...here.sensorList] : [];
    const ids = [...new Set([...all, ...added])];
    const pick = (cls: string) => added.find((id) => domainOf(id) === 'sensor' && hass.states[id].attributes.device_class === cls);
    return {
      key: r.area || name, name, icon, kind, floor: floorOf(r), outdoor: r.outdoor ?? kind === 'garden',
      x: snap(clamp(Number(r.x) || 0, -FAR, FAR)), y: snap(clamp(Number(r.y) || 0, -FAR, FAR)), w: snap(clamp(Number(r.w) || 0, MIN, FAR)), h: snap(clamp(Number(r.h) || 0, MIN, FAR)),
      lamps: [], openings: [], config: r,
      temperature: r.temperature || area?.temperature_entity_id || pick('temperature') || here?.temperature || ids.find((id) => domainOf(id) === 'climate' && hass.states[id].attributes.current_temperature != null),
      humidity: area?.humidity_entity_id || pick('humidity') || here?.humidityEntity || undefined,
      presence: ids.filter((id) => domainOf(id) === 'binary_sensor' && PRESENCE.includes(hass.states[id].attributes.device_class)),
      devices: ids.filter((id) => (domainOf(id) !== 'binary_sensor' || isOpening(hass, id)) && domainOf(id) !== 'sensor'),
    };
  });

  const floorIds = [...new Set(rooms.map((r) => r.floor))];
  for (const f of floorIds) {
    const here = rooms.filter((r) => r.floor === f), placed = here.filter((r) => hasPlace(r.config));
    if (!placed.length) arrange(here);
    else here.filter((r) => !placed.includes(r)).forEach((r) => { place(r, placed); placed.push(r); });
  }
  rooms.forEach((r) => {
    const places = r.config.places || {};
    /* A group of lights that are all here adds nothing: its lamps already show */
    const lights = r.devices.filter((id) => domainOf(id) === 'light');
    const groups = new Set(lights.filter((id) => { const m: unknown = hass.states[id].attributes.entity_id; return Array.isArray(m) && m.length && m.every((x) => lights.includes(x)); }));
    const lamps = lights.filter((id) => !groups.has(id));
    r.lamps = lamps.map((id, i) => {
      const p = places[id], [u, v] = p && finite(p[0]) && finite(p[1]) ? p as [number, number] : spotOf(i, lamps.length);
      return { id, u: clamp(u, 0.04, 0.96), v: clamp(v, 0.04, 0.96) };
    });
    const doors = r.outdoor && !Object.keys(places).length ? [] : r.devices.filter((id) => isOpening(hass, id));
    const sides: Side[] = [];
    r.openings = doors.map((id) => {
      const p = places[id], type = typeOf(hass, id);
      if (p && isSide(p[0]) && finite(p[1])) return { id, type, side: p[0], at: clamp(p[1], 0, 1) };
      /* One per side while there are enough sides to the outside */
      const side = outerSide(r, rooms.filter((q) => q.floor === r.floor), sides);
      sides.push(side); if (sides.length === 4) sides.length = 0;
      return { id, type, side, at: 0.5 };
    });
  });
  const taken = new Set(rooms.map((r) => r.config.area));
  return {
    floors: floors.filter((f) => floorIds.includes(f.floor_id) || !list?.length).map((f) => ({ id: f.floor_id, name: f.name })),
    main: floorIds.includes(main) ? main : floorIds[0] ?? main, rooms,
    spare: Object.values(areas).filter((a) => !taken.has(a.area_id)).map((a) => ({ area: a.area_id, name: a.name, icon: a.icon || roomIcon(a.name) })),
  };
};
/** The rooms as they go into the configuration, once drawn: every place is written */
export const toConfig = (rooms: PlanRoom[]): RoomConfig[] => rooms.map((r) => ({ ...r.config, x: r.x, y: r.y, w: r.w, h: r.h }));
/** All the lights of these rooms, without counting a group and its lamps twice */
export const lightsOf = (hass: Hass, rooms: Room[]): string[] => withoutMembers(hass, [...new Set(rooms.flatMap((r) => r.lamps.map((l) => l.id)))]);
/** Checks a configuration written by hand; returns the index of the first wrong room, or -1 */
export const wrongRoom = (c: CardConfig): number => (c.rooms as RoomConfig[]).findIndex((r) => !r || typeof r !== 'object' || !(r.area || r.name));
