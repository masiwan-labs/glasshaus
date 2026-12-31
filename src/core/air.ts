import type { Hass, HassEntity } from '../types.ts';
import { plain } from './appliances.ts';
import { domainOf } from './domain.ts';
import { pct, t } from './i18n.ts';
import { num } from './utils.ts';
/* ------------------------------------------------------------------ */
/* The air of the house: what the sensors say, and what to do about it */
/* ------------------------------------------------------------------ */
/* CO₂, particles, VOC… of each room, found from the entities themselves, then one piece of advice per room: open the
   window, close it, run the purifier. The air outside counts: no window is opened on pollution, nor on damper air.
   No screen here. Used by the Air quality card, the Alerts card and the glass notifications. */

export type AirKind = 'co' | 'co2' | 'pm25' | 'pm10' | 'voc' | 'no2' | 'radon' | 'humidity';
/** 0 good, 1 fair, 2 poor (time to act), 3 bad */
export type AirLevel = 0 | 1 | 2 | 3;
interface KindInfo { name: string; icon: string; /** Where fair, poor and bad start, in `unit` */ steps: [number, number, number]; unit: string }
/* Where the steps come from:
   - CO₂ (ppm): a sign of stale air, not a poison at these levels. Standards for homes, schools and offices stop at 1000 to 1500.
   - PM2.5, PM10, NO₂ (µg/m³): World Health Organization 2021, the daily value to stay under, then its interim targets.
   - VOC (µg/m³): the hygiene levels of the German environment agency (0.3, 1 and 3 mg/m³).
   - Radon (Bq/m³): 100 is the WHO's reference, 300 the European one.
   - CO (ppm): the WHO's values over a day, 8 hours and 1 hour. The card is no substitute for a real alarm. */
export const AIR: Record<AirKind, KindInfo> = {
  co: { name: 'air|CO', icon: 'mdi:molecule-co', steps: [4, 9, 30], unit: 'ppm' },
  co2: { name: 'air|CO₂', icon: 'mdi:molecule-co2', steps: [800, 1000, 1500], unit: 'ppm' },
  pm25: { name: 'air|PM2.5', icon: 'mdi:blur', steps: [15, 37.5, 75], unit: 'µg/m³' },
  pm10: { name: 'air|PM10', icon: 'mdi:blur', steps: [45, 75, 150], unit: 'µg/m³' },
  voc: { name: 'air|VOC', icon: 'mdi:spray', steps: [300, 1000, 3000], unit: 'µg/m³' },
  no2: { name: 'air|NO₂', icon: 'mdi:gas-burner', steps: [25, 50, 120], unit: 'µg/m³' },
  radon: { name: 'Radon', icon: 'mdi:radioactive', steps: [100, 300, 1000], unit: 'Bq/m³' },
  humidity: { name: 'Humidity', icon: 'mdi:water-percent', steps: [60, 70, 80], unit: '%' },
};
export const AIR_KINDS = Object.keys(AIR) as AirKind[];
/** Under this, the air is dry */
export const DRY = 30;
export const LEVEL_NAMES = ['air|Good', 'air|Fair', 'air|Poor', 'air|Bad'] as const;

const CLASS: Record<string, AirKind> = {
  carbon_monoxide: 'co', carbon_dioxide: 'co2', co2: 'co2', pm25: 'pm25', pm10: 'pm10', volatile_organic_compounds: 'voc', volatile_organic_compounds_parts: 'voc',
  nitrogen_dioxide: 'no2', radon: 'radon', humidity: 'humidity',
};
export const AIR_CLASSES = Object.keys(CLASS);
export const kindOf = (st: HassEntity | undefined): AirKind | undefined => (st && domainOf(st.entity_id) === 'sensor' ? CLASS[st.attributes.device_class] : undefined);

/* From the sensor's unit to the one of the steps */
const FACTOR: Partial<Record<AirKind, Record<string, number>>> = {
  co: { ppb: 0.001, 'mg/m³': 0.87, 'µg/m³': 0.00087 },
  voc: { 'mg/m³': 1000, ppb: 4.5, ppm: 4500 },
  no2: { ppb: 1.91, ppm: 1910 },
  radon: { 'pCi/L': 37 },
};
/** Where fair and poor start, in the unit of this sensor */
export const stepsOf = (st: HassEntity | undefined): [number, number] | undefined => {
  const kind = kindOf(st);
  if (!st || !kind) return undefined;
  const by = FACTOR[kind]?.[String(st.attributes.unit_of_measurement || '').replace('μ', 'µ')] ?? 1;
  return [AIR[kind].steps[0] / by, AIR[kind].steps[1] / by];
};
/** One measure of a room's air */
export interface Measure { kind: AirKind; entity: string; value: number; unit: string; level: AirLevel; /** 0 to 1 on the scale of the levels, a quarter each */ at: number; /** Too dry rather than too damp */ dry?: boolean }
export const measure = (st: HassEntity | undefined): Measure | undefined => {
  const kind = kindOf(st);
  if (!st || !kind || st.state === '' || !Number.isFinite(Number(st.state))) return undefined;
  const value = Number(st.state), unit = String(st.attributes.unit_of_measurement || AIR[kind].unit);
  const v = value * (FACTOR[kind]?.[unit.replace('μ', 'µ')] ?? 1);
  const steps = AIR[kind].steps;
  const level = steps.filter((s) => v >= s).length as AirLevel;
  const from = level ? steps[level - 1] : 0, to = level < 3 ? steps[level as 0 | 1 | 2] : steps[2] * 2;
  const dry = kind === 'humidity' && v < DRY;
  return { kind, entity: st.entity_id, value, unit, level: dry ? 1 : level, at: (level + Math.min(1, Math.max(0, (v - from) / (to - from)))) / 4, ...(dry ? { dry } : {}) };
};
export const valueText = (m: Measure): string => { const s = num(m.value, Math.abs(m.value) >= 20 ? 0 : 1); return m.kind === 'humidity' ? pct(s) : `${s} ${m.unit}`; };
export const measureText = (m: Measure): string => `${t(AIR[m.kind].name)} ${valueText(m)}`;

/* ---------------- Rooms ---------------- */
/** A room as written in the card: an area, or a name and its sensors */
export interface RoomConfig { area?: string; name?: string; icon?: string; sensors?: string[]; windows?: string[]; purifier?: string }
export interface AirRoom { id: string; name: string; icon?: string; sensors: string[]; windows: string[]; purifier?: string; humidifier?: string; dehumidifier?: string }

const OUTSIDE = /\b(outdoors?|outside|exterieure?|dehors|jardin|garden|terrasse|terrace|balcon|balcony|patio|aussen|buiten)\b/;
/* Integrations that give the air of the town, not of a room */
const STATIONS = new Set(['waqi', 'airnow', 'openaq', 'airly', 'gios', 'luftdaten', 'nam', 'accuweather', 'openweathermap', 'google_air_quality', 'aqicn', 'atmofrance', 'atmo_france']);
const PURIFIER = /\b(purifi\w*|air cleaner|luftreiniger|luchtreiniger)\b/;
const shown = (hass: Hass, id: string) => !hass.entities?.[id]?.hidden && !hass.entities?.[id]?.entity_category;
const deviceOf = (hass: Hass, id: string) => hass.entities?.[id]?.device_id || undefined;
const areaOf = (hass: Hass, id: string) => hass.entities?.[id]?.area_id || hass.devices?.[deviceOf(hass, id) || '']?.area_id || undefined;
const nameOf = (hass: Hass, id: string): string => hass.states[id]?.attributes.friendly_name || id;
const wordsOf = (hass: Hass, id: string) => plain(`${id.split('.')[1]} ${nameOf(hass, id)}`);

export const isOutside = (hass: Hass, id: string): boolean => {
  const area = areaOf(hass, id);
  return STATIONS.has(hass.entities?.[id]?.platform || '') || OUTSIDE.test(area ? plain(`${area} ${hass.areas?.[area]?.name || ''}`) : '') || OUTSIDE.test(wordsOf(hass, id));
};
/** Every air sensor of Home Assistant, inside and outside (humidity included) */
const airSensors = (hass: Hass) => Object.keys(hass.states).filter((id) => kindOf(hass.states[id]) && shown(hass, id)).sort();
/** Is there a sensor that says more than humidity, inside? */
export const hasAir = (hass: Hass): boolean => airSensors(hass).some((id) => kindOf(hass.states[id]) !== 'humidity' && !isOutside(hass, id));

/* What a room has besides its sensors: windows, purifier, humidifiers */
const equipment = (hass: Hass, area: string | undefined, sensors: string[]) => {
  const devices = new Set(sensors.map((id) => deviceOf(hass, id)).filter(Boolean));
  const particles = new Set(sensors.filter((id) => /^pm/.test(kindOf(hass.states[id]) || '')).map((id) => deviceOf(hass, id)).filter(Boolean));
  const here = Object.keys(hass.states).filter((id) => ['binary_sensor', 'fan', 'switch', 'humidifier'].includes(domainOf(id)) && shown(hass, id)
    && (area ? areaOf(hass, id) === area : devices.has(deviceOf(hass, id)))).sort();
  const is = (id: string, domain: string, dc?: string) => domainOf(id) === domain && (!dc || hass.states[id].attributes.device_class === dc);
  return {
    windows: here.filter((id) => is(id, 'binary_sensor', 'window')),
    purifier: here.find((id) => is(id, 'fan') && (particles.has(deviceOf(hass, id)) || PURIFIER.test(wordsOf(hass, id)))) || here.find((id) => is(id, 'switch') && PURIFIER.test(wordsOf(hass, id))),
    humidifier: here.find((id) => is(id, 'humidifier') && hass.states[id].attributes.device_class !== 'dehumidifier'),
    dehumidifier: here.find((id) => is(id, 'humidifier', 'dehumidifier')),
  };
};
/** The sensors of an area. Humidity: the one of the device that measures the air, else the area's own; not the fridge's */
const sensorsOf = (hass: Hass, area: string, ids: string[]): string[] => {
  const here = ids.filter((id) => areaOf(hass, id) === area && !isOutside(hass, id));
  const air = here.filter((id) => kindOf(hass.states[id]) !== 'humidity'), damp = here.filter((id) => !air.includes(id));
  const devices = new Set(air.map((id) => deviceOf(hass, id)).filter(Boolean));
  const own = hass.areas?.[area]?.humidity_entity_id;
  const humidity = damp.find((id) => id === own) || damp.find((id) => devices.has(deviceOf(hass, id))) || damp[0];
  return [...air, ...(humidity ? [humidity] : [])];
};

/** The rooms whose air is measured. Without a list: every area with an air sensor, and the sensors that have no area */
export const airRooms = (hass: Hass, list?: (string | RoomConfig)[]): AirRoom[] => {
  const ids = airSensors(hass);
  const make = (c: RoomConfig, id: string): AirRoom => {
    const area = c.area;
    const sensors = c.sensors?.length ? c.sensors : area ? sensorsOf(hass, area, ids) : [];
    const e = equipment(hass, area, sensors);
    return { id, name: c.name || (area && hass.areas?.[area]?.name) || (sensors[0] ? nameOf(hass, sensors[0]) : area || ''), icon: c.icon || (area && hass.areas?.[area]?.icon) || undefined,
      sensors, ...e, ...(c.windows?.length ? { windows: c.windows } : {}), ...(c.purifier ? { purifier: c.purifier } : {}) };
  };
  if (list?.length) return list.map((x, i) => { const c = typeof x === 'string' ? { area: x } : x || {}; return make(c, c.area && !c.sensors?.length ? c.area : `${c.area || ''}#${i}`); });
  const inside = ids.filter((id) => !isOutside(hass, id));
  const air = inside.filter((id) => kindOf(hass.states[id]) !== 'humidity');
  /* A house without any air sensor: humidity still says when to open */
  const found = air.length ? air : inside.filter((id) => areaOf(hass, id));
  const areas = [...new Set(found.map((id) => areaOf(hass, id)).filter((a): a is string => !!a))];
  const loose = new Map<string, string[]>();
  found.filter((id) => !areaOf(hass, id)).forEach((id) => { const k = deviceOf(hass, id) || id; loose.set(k, [...(loose.get(k) || []), id]); });
  return [
    ...areas.map((area) => make({ area }, area)).sort((a, b) => a.name.localeCompare(b.name)),
    ...[...loose].map(([k, l]) => { const d = hass.devices?.[k]; return make({ name: d?.name_by_user || d?.name || nameOf(hass, l[0]), sensors: l }, k); }),
  ];
};

/** The card for these rooms only, for a dashboard that hides some of the house */
export const airCardFor = (hass: Hass) => ({ type: 'custom:glasshaus-air-quality-card',
  rooms: airRooms(hass).map((r) => (hass.areas?.[r.id] ? { area: r.id } : { name: r.name, sensors: r.sensors })) });

/* ---------------- Outside ---------------- */
export interface Outside { measures: Measure[]; level?: AirLevel; /** °C */ temperature?: number; humidity?: number }
/** Keeps the worst of each kind */
const worstOfEach = (l: Measure[]): Measure[] => AIR_KINDS.flatMap((k) => { const same = l.filter((m) => m.kind === k); return same.length ? [same.reduce((a, b) => (b.at > a.at ? b : a))] : []; });
export const outsideAir = (hass: Hass, sensors?: string[], weather?: string): Outside => {
  const ids = sensors?.length ? sensors : airSensors(hass).filter((id) => isOutside(hass, id));
  const all = ids.map((id) => measure(hass.states[id])).filter((m): m is Measure => !!m);
  const measures = worstOfEach(all.filter((m) => m.kind !== 'humidity' && m.kind !== 'co2'));
  const w = hass.states[weather || ''] || Object.values(hass.states).find((s) => domainOf(s.entity_id) === 'weather' && !['unavailable', 'unknown'].includes(s.state));
  const degrees = w?.attributes.temperature;
  const temperature = degrees == null ? undefined : (w!.attributes.temperature_unit || hass.config?.unit_system?.temperature) === '°F' ? (degrees - 32) / 1.8 : Number(degrees);
  const humidity = all.find((m) => m.kind === 'humidity')?.value ?? w?.attributes.humidity;
  return { measures, ...(measures.length ? { level: Math.max(...measures.map((m) => m.level)) as AirLevel } : {}), temperature, humidity: humidity == null ? undefined : Number(humidity) };
};
/** Water in the air, g/m³ (Magnus): what tells if the air outside would dry the room */
const water = (celsius: number, humidity: number) => (6.112 * Math.exp((17.62 * celsius) / (243.12 + celsius)) * humidity * 2.1674) / (273.15 + celsius);

/* ---------------- Advice ---------------- */
export type AdviceKind = 'leave' | 'open' | 'brief' | 'opened' | 'shut' | 'close' | 'purify' | 'purifying' | 'dehumidify' | 'humidify';
export interface Advice { kind: AdviceKind; level: AirLevel; because?: Measure; /** The device that would help, still off */ device?: string }
export interface RoomAir { room: AirRoom; measures: Measure[]; level?: AirLevel; worst?: Measure; advice?: Advice; open: boolean }

const ON = (st: HassEntity | undefined) => st?.state === 'on';
const usable = (hass: Hass, id: string | undefined) => (id && hass.states[id] && !['unavailable', 'unknown'].includes(hass.states[id].state) ? id : undefined);

const adviceFor = (hass: Hass, room: AirRoom, measures: Measure[], open: boolean, out: Outside): Advice | undefined => {
  const of = (k: AirKind) => measures.find((m) => m.kind === k);
  const worst = (kinds: AirKind[], from = 2) => measures.filter((m) => kinds.includes(m.kind) && !m.dry && m.level >= from).sort((a, b) => b.at - a.at)[0];
  const co = of('co');
  if (co && co.level >= 3) return { kind: 'leave', level: co.level, because: co };

  const dirtyOut = [...out.measures].sort((a, b) => b.at - a.at)[0];
  const polluted = !!dirtyOut && dirtyOut.level >= 2;
  /* Is the air outside cleaner for these particles? Unknown: we don't say so */
  const cleaner = (m: Measure) => { const o = out.measures.find((x) => x.kind === m.kind); return o ? o.at < m.at * 0.8 : undefined; };

  /* Stale air: only fresh air helps */
  const stale = worst(['co', 'co2', 'voc', 'no2', 'radon']);
  if (stale) {
    if (open) return { kind: 'opened', level: stale.level, because: stale };
    return { kind: polluted && stale.kind !== 'co' ? 'brief' : 'open', level: stale.level, because: stale };
  }
  const purifier = usable(hass, room.purifier);
  const dust = worst(['pm25', 'pm10']);
  if (dust) {
    if (open && (polluted || cleaner(dust) === false)) return { kind: 'shut', level: dust.level, because: dirtyOut };
    if (open) return { kind: 'opened', level: dust.level, because: dust };
    if (purifier) return ON(hass.states[purifier]) ? { kind: 'purifying', level: dust.level, because: dust } : { kind: 'purify', level: dust.level, because: dust, device: purifier };
    /* Without a purifier: often the kitchen; the window helps unless the outside is no better */
    return cleaner(dust) === false || polluted ? undefined : { kind: 'open', level: dust.level, because: dust };
  }
  if (open && polluted) return { kind: 'shut', level: dirtyOut.level, because: dirtyOut };

  const damp = worst(['humidity']);
  if (damp) {
    /* 20 °C when the room's temperature isn't known: close enough to compare */
    const dries = out.temperature === undefined || out.humidity === undefined || water(out.temperature, out.humidity) < water(20, damp.value) * 0.85;
    const machine = usable(hass, room.dehumidifier);
    if (open && dries) return { kind: 'opened', level: damp.level, because: damp };
    if (machine && (!dries || polluted) && !ON(hass.states[machine])) return { kind: 'dehumidify', level: damp.level, because: damp, device: machine };
    return dries && !polluted ? { kind: 'open', level: damp.level, because: damp } : undefined;
  }
  /* Aired enough: in the cold or in a heatwave, the window can be closed */
  if (open && measures.some((m) => m.kind !== 'humidity') && measures.every((m) => !m.level || m.kind === 'humidity') && out.temperature !== undefined && (out.temperature < 15 || out.temperature > 28)) return { kind: 'close', level: 0 };
  const dry = measures.find((m) => m.dry), humidifier = usable(hass, room.humidifier);
  if (dry && !ON(hass.states[humidifier || ''])) return { kind: 'humidify', level: 1, because: dry, device: humidifier };
  return undefined;
};

export const roomAir = (hass: Hass, room: AirRoom, out: Outside): RoomAir => {
  const measures = worstOfEach(room.sensors.map((id) => measure(hass.states[id])).filter((m): m is Measure => !!m));
  if (!measures.length) return { room, measures, open: false };
  const worst = measures.reduce((a, b) => (b.level > a.level || (b.level === a.level && b.at > a.at) ? b : a));
  const open = room.windows.some((id) => ON(hass.states[id]));
  return { room, measures, worst, level: worst.level, open, advice: adviceFor(hass, room, measures, open, out) };
};

/* ---------------- Words ---------------- */
const TEXT: Record<AdviceKind, [string, string, string]> = {
  leave: ['Carbon monoxide, open the windows and get out', 'Carbon monoxide, open the windows and get out', 'mdi:alert'],
  open: ['Open the window', 'Open the windows', 'mdi:window-open-variant'],
  brief: ['Open the window, 5 minutes at most', 'Open the windows, 5 minutes at most', 'mdi:window-open-variant'],
  opened: ['Window open, the air is clearing', 'Windows open, the air is clearing', 'mdi:weather-windy'],
  shut: ['Close the window, the air outside is polluted', 'Close the windows, the air outside is polluted', 'mdi:window-closed-variant'],
  close: ['Fresh air is in, you can close the window', 'Fresh air is in, you can close the windows', 'mdi:window-closed-variant'],
  purify: ['Turn on the air purifier', 'Turn on the air purifiers', 'mdi:air-purifier'],
  purifying: ['The purifier is cleaning the air', 'The purifiers are cleaning the air', 'mdi:air-purifier'],
  dehumidify: ['Turn on the dehumidifier', 'Turn on the dehumidifiers', 'mdi:air-humidifier-off'],
  humidify: ['The air is dry', 'The air is dry', 'mdi:air-humidifier'],
};
export const adviceIcon = (kind: AdviceKind): string => TEXT[kind][2];
export const adviceTitle = (kind: AdviceKind, rooms = 1): string => t(TEXT[kind][rooms > 1 ? 1 : 0]);
/** What goes with "open the window": how long, given the cold or the pollution outside */
export const adviceHint = (kind: AdviceKind, out: Outside): string => {
  if (kind === 'brief' || (kind === 'opened' && (out.level ?? 0) >= 2)) return t('the air outside is polluted too');
  if (kind !== 'open') return '';
  if (out.temperature !== undefined && out.temperature < 10) return t('5 minutes are enough in this cold');
  return t('10 minutes are enough');
};
/** Something to do now (what the alerts repeat), rather than something going well */
export const mustAct = (a: Advice | undefined): a is Advice => !!a && ['leave', 'open', 'brief', 'shut', 'purify'].includes(a.kind) && a.level >= 2;

/* Asked by several parts of the page for each new state: worked out once per state of the house */
const known = new WeakMap<object, { rooms: RoomAir[]; out: Outside }>();
/** The air of the whole house, as the card shows it without any setting */
export const houseAir = (hass: Hass): { rooms: RoomAir[]; out: Outside } => {
  let r = known.get(hass.states);
  if (!r) {
    const out = outsideAir(hass);
    r = { out, rooms: hasAir(hass) ? airRooms(hass).map((x) => roomAir(hass, x, out)) : [] };
    known.set(hass.states, r);
  }
  return r;
};
/** What the alerts say of a room. Damp air alone isn't one: every shower would call */
export const airAlert = (x: RoomAir): Advice | undefined => (mustAct(x.advice) && x.advice.because?.kind !== 'humidity' ? x.advice : undefined);

/** Air quality cards on the page: what they show isn't announced on top of them */
const cards = new Set<HTMLElement>();
export const addAirCard = (card: HTMLElement): void => { cards.add(card); };
export const removeAirCard = (card: HTMLElement): void => { cards.delete(card); };
/** Is one of them on screen? (class off: scrolled away, see base.ts) */
export const airCardOnScreen = (): boolean => [...cards].some((c) => c.isConnected && !c.classList.contains('off'));
