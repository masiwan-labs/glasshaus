import type { CardConfig } from '../../types.ts';
import { domainOf } from '../../core/domain.ts';
import { DICTIONARIES, t } from '../../core/i18n.ts';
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
/* A tile whose value fits beside its icon needs no more height: it makes room for more of the house. Thermostats keep theirs for their buttons, players for their title */
const LOW = 100, TALL = new Set(['climate', 'media_player']);
const isTile = (c: CardConfig) => shortType(c) === 'glasshaus-tile-card';
const lowered = (c: CardConfig): CardConfig => (isTile(c) && c.height === undefined && !c.image && !TALL.has(domainOf(String(c.entity))) ? { ...c, height: LOW } : c);
const isLow = (c: CardConfig) => isTile(c) && Number(c.height || 150) < 145;
const THIRD = 4;
/* Their value stays short enough for a third of a phone ("Locked" or "Open 40 %" would be cut) */
const SHORT = new Set(['light', 'switch', 'fan', 'input_boolean', 'sensor']);
const fitsThird = (c: CardConfig) => isLow(c) && SHORT.has(domainOf(String(c.entity)));
const withoutThird = (c: CardConfig): CardConfig => {
  const { columns, ...others } = optionsOf(c) || {};
  const { grid_options: _, ...card } = c;
  return (Object.keys(others).length ? { ...card, grid_options: others } : card) as CardConfig;
};
/** Small cards of the same height: two by two; when their number is odd, the last three tiles share a row if their values are short, otherwise the last card takes the whole row */
const inPairs = (cards: CardConfig[]): CardConfig[] => {
  const n = cards.length;
  if (n % 2 === 0) return cards;
  if (n >= 3 && cards.slice(-3).every(fitsThird)) return cards.map((c, i) => (i >= n - 3 ? { ...c, grid_options: { ...optionsOf(c), columns: THIRD } } : c));
  return cards.map((c, i) => (i === n - 1 ? fullWidth(c) : c));
};
/** Large cards take the whole row, small ones share theirs */
export const lay = (cards: CardConfig[]): CardConfig[] => {
  const out: CardConfig[] = [];
  let run: CardConfig[] = [];
  const flush = () => {
    /* Three thirds: the row this function made, to be made again */
    const thirds = run.filter((c) => isTile(c) && optionsOf(c)?.columns === THIRD);
    const small = (thirds.length === 3 ? run.map((c) => (thirds.includes(c) ? withoutThird(c) : c)) : run).map(lowered);
    /* A width chosen by hand: the row is theirs */
    if (small.some((c) => optionsOf(c)?.columns !== undefined)) out.push(...small);
    else out.push(...inPairs(small.filter((c) => !isLow(c))), ...inPairs(small.filter(isLow)));
    run = [];
  };
  cards.forEach((c) => { if (isSmall(c)) run.push(c); else { flush(); out.push(fullWidth(c)); } });
  flush();
  return out;
};

/* ---------- Columns ---------- */
/* Home Assistant lines up its sections in rows: one short section next to a tall one leaves a hole under it. So a page
   has a single row of sections, one per column, and its blocks (a heading and its cards) are shared out between them. */
export interface Block { cards: CardConfig[]; height: number; /** One card that already says what its heading says */ plain?: boolean }
/* Usual heights, in pixels: only to even out the columns */
const HEIGHT: Record<string, number> = { weather: 396, calendar: 480, media: 208, room: 150, 'room-scene': 400, tile: 150, heating: 353, 'air-quality': 280, appliances: 125, vacuum: 200, graph: 155, 'energy-flow': 300, transport: 273, people: 240 };
const COMPACT: Record<string, number> = { 'glasshaus-people-card': 170, 'glasshaus-security-card': 130, 'glasshaus-room-scene-card': 196, 'glasshaus-vacuum-card': 90 };
const GAP = 8, HEADING = 32, MAX_COLUMNS = 3;
/* The weather without its hours, or on two lines, is much lower */
const weatherHeight = (c: CardConfig) => (c.compact ? 170 : c.show_hourly === false ? (c.show_daily ? 285 : 230) : HEIGHT.weather);
const heightOf = (c: CardConfig) => (c.type === 'heading' ? HEADING - GAP : c.one_line ? 70 : shortType(c) === 'glasshaus-weather-card' ? weatherHeight(c) : isLow(c) ? LOW : c.compact && COMPACT[shortType(c)] ? COMPACT[shortType(c)] : HEIGHT[shortType(c).replace(/^glasshaus-|-card$/g, '')] || 150);
/** Cards that stay together, under a heading or not */
export const group = (heading: CardConfig | null, cards: CardConfig[]): Block => {
  const laid = lay(cards);
  let height = 0, used = 12;
  laid.forEach((c) => {
    const n = optionsOf(c)?.columns, width = typeof n === 'number' ? Math.min(n, 12) : n === 'full' || !isSmall(c) ? 12 : 6;
    if (used + width > 12) { used = 0; height += heightOf(c) + GAP; }
    used += width;
  });
  return { cards: [...(heading ? [heading] : []), ...laid], height: height + (heading ? HEADING : 0) };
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
/* "Weather" over the weather says it twice. Only at the top of a column: lower down, the card would seem to belong to the heading above it */
const withoutRepeats = (column: Block[]): CardConfig[] => {
  const first = column.findIndex((b) => !b.plain);
  return column.flatMap((b, i) => (first < 0 || i < first ? b.cards.slice(1) : b.cards));
};
/** Evens out the columns further, by moving a block to another column or by exchanging two: only as long as it is worth it. The first block stays first */
const even = (columns: Block[][], order: Block[]): Block[][] => {
  const score = (l: Block[][]) => l.reduce((n, c) => n + c.reduce((m, b) => m + b.height, 0) ** 2, 0);
  const at = new Map<Block, number>();
  columns.forEach((c, i) => c.forEach((b) => at.set(b, i)));
  const shared = (m: Map<Block, number>) => columns.map((_, i) => order.filter((b) => m.get(b) === i));
  let best = columns;
  for (let turn = 0; turn < order.length; turn++) {
    let better: Block[][] | undefined;
    const attempt = (...moves: [Block, number][]) => {
      const m = new Map(at); moves.forEach(([b, i]) => m.set(b, i));
      const next = shared(m);
      if (next.every((c) => c.length) && score(next) < score(better || best) * (better ? 1 : 0.99)) better = next;
    };
    order.slice(1).forEach((b, n, rest) => {
      columns.forEach((_, i) => { if (i !== at.get(b)) attempt([b, i]); });
      rest.slice(n + 1).forEach((o) => { if (at.get(o) !== at.get(b)) attempt([b, at.get(o)!], [o, at.get(b)!]); });
    });
    if (!better) break;
    best = better;
    best.forEach((c, i) => c.forEach((b) => at.set(b, i)));
  }
  return best;
};
/** `free`: the columns count more than the order of the groups */
export const inColumns = (top: CardConfig[], blocks: Block[], free = false) => {
  const total = blocks.reduce((n, b) => n + b.height, 0), tallest = Math.max(1, ...blocks.map((b) => b.height));
  /* No more columns than the blocks can fill evenly */
  const count = Math.max(1, Math.min(MAX_COLUMNS, blocks.length, Math.max(2, Math.round(total / tallest))));
  const inOrder = split(blocks, count), columns = free ? even(inOrder, blocks) : inOrder;
  return { type: 'sections', max_columns: count, sections: [...(top.length ? [{ type: 'grid', column_span: count, cards: top.map(fullWidth) }] : []),
    ...columns.map((l) => ({ type: 'grid', cards: withoutRepeats(l) }))] };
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
  'glasshaus-room-card': 'rooms', 'glasshaus-room-scene-card': 'rooms', area: 'rooms',
  'glasshaus-calendar-card': 'day', 'glasshaus-transport-card': 'day', 'glasshaus-people-card': 'day', calendar: 'day', 'todo-list': 'day', 'shopping-list': 'day', clock: 'day', map: 'day',
  'glasshaus-heating-card': 'comfort', 'glasshaus-air-quality-card': 'comfort', thermostat: 'comfort', humidifier: 'comfort',
  'glasshaus-appliances-card': 'household', 'glasshaus-vacuum-card': 'household',
  'glasshaus-media-card': 'media', 'media-control': 'media',
  'glasshaus-energy-flow-card': 'energy', 'alarm-panel': 'security', 'glasshaus-security-card': 'security',
};
const BY_DOMAIN: Record<string, Theme> = {
  weather: 'weather', sun: 'weather', person: 'day', device_tracker: 'day', calendar: 'day', todo: 'day', light: 'lights',
  climate: 'comfort', humidifier: 'comfort', water_heater: 'comfort', fan: 'comfort', cover: 'comfort',
  lock: 'security', alarm_control_panel: 'security', camera: 'security', siren: 'security', binary_sensor: 'security',
  vacuum: 'household', lawn_mower: 'household', media_player: 'media', remote: 'media',
};
const ENERGY_CLASS = new Set(['power', 'energy', 'gas', 'water', 'current', 'voltage', 'monetary', 'energy_storage', 'apparent_power', 'reactive_power', 'power_factor']);
const COMFORT_CLASS = new Set(['temperature', 'humidity', 'co2', 'carbon_dioxide', 'pm25', 'pm10', 'aqi', 'volatile_organic_compounds', 'volatile_organic_compounds_parts', 'nitrogen_dioxide', 'carbon_monoxide', 'radon', 'atmospheric_pressure', 'illuminance']);
export const themeOf = (c: CardConfig, classOf: ClassOf): Theme => {
  const type = shortType(c);
  if (BY_CARD[type]) return BY_CARD[type];
  if (/^energy-/.test(type)) return 'energy';
  const id = typeof c.entity === 'string' ? c.entity : [(c.entities as unknown[] | undefined)?.[0]].map((x) => (typeof x === 'string' ? x : (x as { entity?: string } | undefined)?.entity))[0];
  if (!id) return 'other';
  if (domainOf(id) === 'sensor') { const dc = classOf(id) || ''; return ENERGY_CLASS.has(dc) ? 'energy' : COMFORT_CLASS.has(dc) ? 'comfort' : 'devices'; }
  return BY_DOMAIN[domainOf(id)] || 'devices';
};
/** The place of a card's theme on the page */
export const themeRank = (c: CardConfig, classOf: ClassOf): number => ORDER.indexOf(themeOf(c, classOf));

/* Headings Glasshaus wrote itself: their cards can be sorted again. Any other heading is the person's own */
export const DOMAIN_TITLES: Record<string, string> = {
  light: 'Lights', cover: 'Shutters', climate: 'Climate', humidifier: 'Climate', water_heater: 'Climate', fan: 'Ventilation', switch: 'Outlets',
  lock: 'Locks', vacuum: 'Vacuums', media_player: 'Media players', binary_sensor: 'Sensors', sensor: 'Sensors',
};
const plain = (k: string) => k.replace(/^.*\|/, '');
const OURS = new Set([...Object.values(DOMAIN_TITLES), 'Rooms', 'Devices', ...ORDER.map((k) => THEMES[k][0])].flatMap((k) => [plain(k), ...Object.values(DICTIONARIES).map((d) => d[k])]));
export const isOurHeading = (c: CardConfig): boolean => c.type === 'heading' && !c.tap_action && !c.badges && (!c.heading || OURS.has(String(c.heading)));

/* Large cards that carry their own name */
const NAMED = /^glasshaus-(weather|calendar|transport|heating|air-quality|security|vacuum|media|energy-flow|graph)-card$/;
const isNamed = (c: CardConfig) => NAMED.test(shortType(c)) && !isSmall(c);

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
    return theirs.length === 1 ? [{ cards: [...ours.cards, ...theirs[0].cards], height: ours.height + theirs[0].height }]
      : [{ ...ours, plain: cards.get(k)!.length === 1 && isNamed(cards.get(k)![0]) }, ...theirs];
  });
};
/** Already one group per theme, each with its heading unless its only card has the name? */
export const isByTheme = (groups: Group[], classOf: ClassOf): boolean => {
  const seen = new Set<string>();
  return groups.every(({ heading, cards }) => {
    if (!heading) return cards.every((c) => { const k = themeOf(c, classOf), fresh = !seen.has(k); seen.add(k); return fresh && isNamed(c); });
    if (!isOurHeading(heading)) return true;
    const k = cards.length ? themeOf(cards[0], classOf) : null;
    if (!k || seen.has(k) || heading.heading !== themeTitle(k).heading) return false;
    seen.add(k);
    return cards.every((c) => themeOf(c, classOf) === k);
  });
};
