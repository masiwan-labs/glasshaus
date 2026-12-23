import type { CardConfig } from '../../types.ts';
import { domainOf } from '../../core/domain.ts';
import { FR } from '../../core/i18n-fr.ts';
import { t } from '../../core/i18n.ts';
/* ------------------------------------------------------------------ */
/* Smart layout: cards grouped by theme, themes shared out in columns   */
/* ------------------------------------------------------------------ */
/* One layout for the wizard, the automatic dashboard and "Rearrange" (rearrange.ts). Pure functions. */

export const shortType = (c: CardConfig): string => String((c && c.type) || '').replace(/^custom:/, '');
export const title = (heading: string, icon?: string): CardConfig => ({ type: 'heading', heading, heading_style: 'subtitle', ...(icon ? { icon } : {}) });
/** What a sensor measures (its device class), to know its theme */
export type ClassOf = (id: string) => string | undefined;

/* ---------- Widths ---------- */
/* A section has 12 columns PER column it spans: in a wide one, a card must ask for the full width, or it keeps a quarter of it with a hole beside it */
const optionsOf = (c: CardConfig) => c.grid_options as Record<string, unknown> | undefined;
export const fullWidth = (c: CardConfig): CardConfig => ({ ...c, grid_options: { ...optionsOf(c), columns: 'full' } });
/* Cards that Home Assistant or Glasshaus draw at half a column unless told otherwise */
const SMALL = new Set(['glasshaus-tile-card', 'glasshaus-room-card', 'glasshaus-people-card', 'glasshaus-appliances-card', 'tile', 'button', 'entity', 'sensor', 'gauge']);
export const isSmall = (c: CardConfig): boolean => { const n = optionsOf(c)?.columns; return typeof n === 'number' ? n <= 6 : SMALL.has(shortType(c)) && !c.one_line; };
/** Large cards take the whole row, small ones go two by two: an odd last one takes the whole row */
export const lay = (cards: CardConfig[]): CardConfig[] => {
  const out: CardConfig[] = [];
  let run: CardConfig[] = [];
  const flush = () => {
    const free = run.every((c) => optionsOf(c)?.columns === undefined);
    out.push(...run.map((c, i) => (free && i === run.length - 1 && i % 2 === 0 ? fullWidth(c) : c))); run = [];
  };
  cards.forEach((c) => { if (isSmall(c)) run.push(c); else { flush(); out.push(fullWidth(c)); } });
  flush();
  return out;
};

/* ---------- Columns ---------- */
/* Home Assistant lines up its sections in rows: one short section next to a tall one leaves a hole under it. So a page
   has a single row of sections, one per column, and its blocks (a heading and its cards) are shared out between them. */
export interface Block { cards: CardConfig[]; height: number }
/* Usual heights, in pixels: only to even out the columns */
const HEIGHT: Record<string, number> = { weather: 396, calendar: 480, media: 208, room: 150, tile: 150, heating: 353, appliances: 125, vacuum: 200, graph: 155, 'energy-flow': 300, transport: 273, people: 240 };
const GAP = 8, HEADING = 32, MAX_COLUMNS = 3;
const heightOf = (c: CardConfig) => (c.type === 'heading' ? HEADING - GAP : c.one_line ? 70 : HEIGHT[shortType(c).replace(/^glasshaus-|-card$/g, '')] || 150);
/** Cards that stay together, under a heading or not */
export const group = (heading: CardConfig | null, cards: CardConfig[]): Block => {
  let height = 0, half = 0;
  cards.forEach((c) => { if (isSmall(c)) { half += 1; if (half % 2) height += heightOf(c) + GAP; } else { half = 0; height += heightOf(c) + GAP; } });
  return { cards: [...(heading ? [heading] : []), ...lay(cards)], height: height + (heading ? HEADING : 0) };
};
/** Cuts the list into `count` parts of the closest heights, without changing its order: on a phone the columns follow each other, so the page still reads in order */
const split = (blocks: Block[], count: number): Block[][] => {
  const sum = (l: Block[]) => l.reduce((n, b) => n + b.height, 0);
  let best: Block[][] = [blocks], score = Infinity;
  const cut = (from: number, parts: Block[][]) => {
    if (parts.length === count - 1) {
      const all = [...parts, blocks.slice(from)], s = all.reduce((n, l) => n + sum(l) ** 2, 0);
      if (s < score) { best = all; score = s; }
      return;
    }
    for (let to = from + 1; to <= blocks.length - (count - 1 - parts.length); to++) cut(to, [...parts, blocks.slice(from, to)]);
  };
  cut(0, []);
  return best;
};
export const inColumns = (top: CardConfig[], blocks: Block[]) => {
  const total = blocks.reduce((n, b) => n + b.height, 0), tallest = Math.max(1, ...blocks.map((b) => b.height));
  /* No more columns than the blocks can fill evenly */
  const count = Math.max(1, Math.min(MAX_COLUMNS, blocks.length, Math.max(2, Math.round(total / tallest))));
  const columns = split(blocks, count);
  return { type: 'sections', max_columns: count, sections: [...(top.length ? [{ type: 'grid', column_span: count, cards: top.map(fullWidth) }] : []),
    ...columns.map((l) => ({ type: 'grid', cards: l.flatMap((b) => b.cards) }))] };
};

/* ---------- Themes ---------- */
/* In the order of the page: what one looks at first, first */
const THEMES = {
  weather: ['theme|Weather', 'mdi:weather-partly-cloudy'],
  day: ['theme|My day', 'mdi:calendar-clock'],
  rooms: ['theme|Rooms', 'mdi:floor-plan'],
  lights: ['theme|Lights', 'mdi:lightbulb-group'],
  comfort: ['theme|Comfort', 'mdi:thermometer'],
  security: ['theme|Security', 'mdi:shield-home'],
  media: ['theme|Media', 'mdi:play-circle'],
  household: ['theme|Household', 'mdi:washing-machine'],
  energy: ['theme|Energy', 'mdi:flash'],
  devices: ['theme|Devices', 'mdi:devices'],
  other: ['theme|Other', 'mdi:dots-horizontal'],
} as const;
export type Theme = keyof typeof THEMES;
const ORDER = Object.keys(THEMES) as Theme[];
const themeTitle = (k: Theme): CardConfig => title(t(THEMES[k][0]), THEMES[k][1]);

const BY_CARD: Record<string, Theme> = {
  'glasshaus-weather-card': 'weather', 'weather-forecast': 'weather',
  'glasshaus-room-card': 'rooms', area: 'rooms',
  'glasshaus-calendar-card': 'day', 'glasshaus-transport-card': 'day', 'glasshaus-people-card': 'day', calendar: 'day', 'todo-list': 'day', 'shopping-list': 'day', clock: 'day', map: 'day',
  'glasshaus-heating-card': 'comfort', thermostat: 'comfort', humidifier: 'comfort',
  'glasshaus-appliances-card': 'household', 'glasshaus-vacuum-card': 'household',
  'glasshaus-media-card': 'media', 'media-control': 'media',
  'glasshaus-energy-flow-card': 'energy', 'alarm-panel': 'security',
};
const BY_DOMAIN: Record<string, Theme> = {
  weather: 'weather', sun: 'weather', person: 'day', device_tracker: 'day', calendar: 'day', todo: 'day', light: 'lights',
  climate: 'comfort', humidifier: 'comfort', water_heater: 'comfort', fan: 'comfort', cover: 'comfort',
  lock: 'security', alarm_control_panel: 'security', camera: 'security', siren: 'security', binary_sensor: 'security',
  vacuum: 'household', lawn_mower: 'household', media_player: 'media', remote: 'media',
};
const ENERGY_CLASS = new Set(['power', 'energy', 'gas', 'water', 'current', 'voltage', 'monetary', 'energy_storage', 'apparent_power', 'reactive_power', 'power_factor']);
const COMFORT_CLASS = new Set(['temperature', 'humidity', 'co2', 'carbon_dioxide', 'pm25', 'pm10', 'aqi', 'volatile_organic_compounds', 'atmospheric_pressure', 'illuminance']);
export const themeOf = (c: CardConfig, classOf: ClassOf): Theme => {
  const type = shortType(c);
  if (BY_CARD[type]) return BY_CARD[type];
  if (/^energy-/.test(type)) return 'energy';
  const id = typeof c.entity === 'string' ? c.entity : [(c.entities as unknown[] | undefined)?.[0]].map((x) => (typeof x === 'string' ? x : (x as { entity?: string } | undefined)?.entity))[0];
  if (!id) return 'other';
  if (domainOf(id) === 'sensor') { const dc = classOf(id) || ''; return ENERGY_CLASS.has(dc) ? 'energy' : COMFORT_CLASS.has(dc) ? 'comfort' : 'devices'; }
  return BY_DOMAIN[domainOf(id)] || 'devices';
};

/* Headings Glasshaus wrote itself: their cards can be sorted again. Any other heading is the person's own */
export const DOMAIN_TITLES: Record<string, string> = {
  light: 'Lights', cover: 'Shutters', climate: 'Climate', humidifier: 'Climate', water_heater: 'Climate', fan: 'Ventilation', switch: 'Outlets',
  lock: 'Locks', vacuum: 'Vacuums', media_player: 'Media players', binary_sensor: 'Sensors', sensor: 'Sensors',
};
const plain = (k: string) => k.replace(/^.*\|/, '');
const OURS = new Set([...Object.values(DOMAIN_TITLES), 'Rooms', 'Devices', ...ORDER.map((k) => THEMES[k][0])].flatMap((k) => [plain(k), FR[k]]));
export const isOurHeading = (c: CardConfig): boolean => c.type === 'heading' && !c.tap_action && !c.badges && (!c.heading || OURS.has(String(c.heading)));

/** Cards under a heading (none: null), as a page has them */
export interface Group { heading: CardConfig | null; cards: CardConfig[] }
/* In a theme: the large cards, then the small ones, then the graphs */
const rank = (c: CardConfig) => (/graph/.test(shortType(c)) ? 2 : isSmall(c) ? 1 : 0);
/** One block per theme; a group with the person's own heading stays whole, next to its theme */
export const byTheme = (groups: Group[], classOf: ClassOf): Block[] => {
  const cards = new Map<Theme, CardConfig[]>(), own = new Map<Theme, Block[]>();
  const add = <T>(m: Map<Theme, T[]>, k: Theme, x: T) => { m.set(k, [...(m.get(k) || []), x]); };
  groups.forEach((g) => {
    if (g.heading && !isOurHeading(g.heading)) add(own, g.cards.length ? themeOf(g.cards[0], classOf) : 'other', group(g.heading, g.cards));
    else g.cards.forEach((c) => add(cards, themeOf(c, classOf), c));
  });
  return ORDER.flatMap((k) => {
    const theirs = own.get(k) || [];
    if (!cards.has(k)) return theirs;
    const ours = group(themeTitle(k), cards.get(k)!.sort((a, b) => rank(a) - rank(b)));
    /* A single group of their own goes right under its theme ("Meters" under Energy); several find their own column */
    return theirs.length === 1 ? [{ cards: [...ours.cards, ...theirs[0].cards], height: ours.height + theirs[0].height }] : [ours, ...theirs];
  });
};
/** Already one group per theme, each with its heading? */
export const isByTheme = (groups: Group[], classOf: ClassOf): boolean => {
  const seen = new Set<string>();
  return groups.every(({ heading, cards }) => {
    if (!heading) return !cards.length;
    if (!isOurHeading(heading)) return true;
    const k = cards.length ? themeOf(cards[0], classOf) : null;
    if (!k || seen.has(k) || heading.heading !== themeTitle(k).heading) return false;
    seen.add(k);
    return cards.every((c) => themeOf(c, classOf) === k);
  });
};
