import type { CardConfig, Hass } from '../types.ts';
import { deviceCount, detectRooms, generateDashboard, title as heading } from '../cards/setup/generator.ts';
import { domainOf } from '../core/domain.ts';
import { findThermostats } from '../core/heating.ts';
import { t } from '../core/i18n.ts';
/* ------------------------------------------------------------------ */
/* The automatic dashboard: its views, from the house                   */
/* ------------------------------------------------------------------ */
/* Home, Rooms, Lights, Climate and Energy, plus one sub-view per room, built from the areas, devices and entities of
   Home Assistant each time the dashboard opens (strategy.ts). Pure functions, like the wizard's generator they reuse:
   the wizard writes a dashboard once, for people who then arrange it; this one always follows the house. */

export const PAGES = ['rooms', 'lights', 'climate', 'energy'] as const;
export type Page = (typeof PAGES)[number];
export interface AutomaticOptions {
  title?: string;
  /** Pages besides Home (all of them by default) */
  pages?: Page[];
  hidden_areas?: string[];
  hidden_entities?: string[];
}
/** Home Assistant's energy dashboard settings (energy/get_prefs): only what is used here */
export interface EnergyPrefs {
  energy_sources?: { type: string; stat_rate?: string; stat_soc?: string }[];
  device_consumption?: { stat_rate?: string; name?: string }[];
}
type View = { title: string; path: string; icon?: string; [key: string]: unknown };
type Section = { type: 'grid'; column_span?: number; cards: CardConfig[] };

const HOME_ROOMS = 6;
const PAGE_ICON: Record<Page | 'home', string> = { home: 'mdi:home', rooms: 'mdi:floor-plan', lights: 'mdi:lightbulb-group', climate: 'mdi:thermometer', energy: 'mdi:flash' };
const PAGE_NAME: Record<Page | 'home', string> = { home: 'Home page', rooms: 'Rooms', lights: 'Lights', climate: 'Climate', energy: 'Energy' };

/** The house without what the options hide */
const visibleHouse = (hass: Hass, o: AutomaticOptions): Hass => {
  const areas = new Set(o.hidden_areas || []), ids = new Set(o.hidden_entities || []);
  if (!areas.size && !ids.size) return hass;
  const areaOf = (id: string) => { const e = hass.entities?.[id]; return e?.area_id || (e?.device_id ? hass.devices?.[e.device_id]?.area_id : undefined); };
  return { ...hass, states: Object.fromEntries(Object.entries(hass.states).filter(([id]) => !ids.has(id) && !areas.has(areaOf(id) || ''))) };
};
const tile = (entity: string, more: Record<string, unknown> = {}): CardConfig => ({ type: 'custom:glasshaus-tile-card', entity, ...more });
const full = (...cards: CardConfig[]): Section => ({ type: 'grid', column_span: 4, cards });
const isCard = (c: CardConfig, name: string) => c.type === `custom:glasshaus-${name}-card`;

export const automaticDashboard = (whole: Hass, options: AutomaticOptions = {}, url = 'lovelace', prefs: EnergyPrefs = {}) => {
  const hass = visibleHouse(whole, options);
  const name = options.title || t('My home');
  const base = `/${url}`;
  const { rooms: areas, withoutRoom } = detectRooms(hass);
  const rooms = [...areas, withoutRoom].filter((p) => deviceCount(p));
  const made = generateDashboard(hass, { title: name, url, rooms: rooms.map((p) => p.id) });
  const [home, ...roomViews] = made.views as View[];
  const pathOf = new Map(rooms.map((p, i) => [p.id, roomViews[i].path]));
  const header = (page: Page, badges: unknown[] = []): CardConfig => ({
    type: 'custom:glasshaus-header-card', title: t(PAGE_NAME[page]), subtitle: name, icon: PAGE_ICON[page], home_path: `${base}/home`, badges });
  /* A room's name above its tiles: a tap opens the room */
  const roomHeading = (p: (typeof rooms)[number]): CardConfig => ({ ...heading(p.name), icon: p.icon, tap_action: { action: 'navigate', navigation_path: `${base}/${pathOf.get(p.id)}` } } as CardConfig);
  const byRoom = (pick: (p: (typeof rooms)[number]) => string[]): Section[] => rooms.map((p) => ({ p, ids: pick(p) })).filter((x) => x.ids.length)
    .map(({ p, ids }) => ({ type: 'grid', cards: [roomHeading(p), ...ids.map((id) => tile(id))] }));

  /* Every room card of the home page, moved to the Rooms page when there are many */
  const roomCards = (home.sections as Section[]).flatMap((s) => s.cards).filter((c) => isCard(c, 'room'));

  const build: Record<Page, () => Section[]> = {
    rooms: () => {
      const floors = new Map<string, CardConfig[]>();
      rooms.forEach((p, i) => { const f = p.floorName?.name || ''; if (!floors.has(f)) floors.set(f, []); floors.get(f)!.push(roomCards[i]); });
      return rooms.length ? [...floors].map(([floor, cards]) => ({ type: 'grid', column_span: 2, cards: [heading(floor || t(floors.size > 1 ? 'Elsewhere' : 'Rooms')), ...cards] })) : [];
    },
    lights: () => byRoom((p) => p.lights),
    climate: () => {
      const temps = rooms.filter((p) => p.temperature);
      /* Several thermostats: together on the Heating card, instead of a tile each */
      const all = findThermostats(hass); const together = new Set(all.length > 1 ? all : []);
      const comfort = byRoom((p) => [...p.climateList.filter((id) => !together.has(id)), ...p.ventilation]);
      const shutters = rooms.flatMap((p) => p.covers);
      return [
        ...(together.size ? [{ type: 'grid' as const, cards: [{ type: 'custom:glasshaus-heating-card', thermostats: all }] }] : []),
        ...comfort,
        ...(temps.length ? [{ type: 'grid' as const, cards: [heading(t('Temperatures')), ...temps.map((p) => tile(p.temperature, { name: p.name }))] }] : []),
        ...(shutters.length ? [{ type: 'grid' as const, cards: [heading(t('Shutters')), ...shutters.map((id) => tile(id))] }] : []),
      ];
    },
    energy: () => {
      const known = (id?: string): id is string => !!id && !!hass.states[id];
      const source = (type: string) => prefs.energy_sources?.find((s) => s.type === type);
      const solar = source('solar')?.stat_rate, grid = source('grid')?.stat_rate, battery = source('battery');
      const sections: Section[] = [];
      if (known(solar) || (known(grid) && known(battery?.stat_rate))) {
        sections.push({ type: 'grid', cards: [{ type: 'custom:glasshaus-energy-flow-card', ...(known(solar) ? { solar } : {}), ...(known(grid) ? { grid } : {}),
          ...(known(battery?.stat_rate) ? { battery: battery!.stat_rate } : {}), ...(known(battery?.stat_soc) ? { battery_level: battery!.stat_soc } : {}) }] });
      }
      /* The appliances and plugs that measure their power, the biggest first at the time the page is built */
      const names = new Map((prefs.device_consumption || []).filter((d) => d.stat_rate && d.name).map((d) => [d.stat_rate!, d.name!]));
      const shown = new Set([solar, battery?.stat_rate].filter(Boolean));
      const watts = (id: string) => Number(hass.states[id].state) * (hass.states[id].attributes.unit_of_measurement === 'kW' ? 1000 : 1) || 0;
      const power = Object.keys(hass.states).filter((id) => {
        const e = hass.entities?.[id];
        return domainOf(id) === 'sensor' && hass.states[id].attributes.device_class === 'power' && !e?.hidden && !e?.entity_category && !shown.has(id);
      }).sort((a, b) => watts(b) - watts(a) || a.localeCompare(b));
      if (!power.length) return sections;
      const main = known(grid) ? grid : power[0];
      sections.push({ type: 'grid', cards: [{ type: 'custom:glasshaus-graph-card', entity: main, name: t('Power'), icon: 'mdi:flash' }] });
      const others = power.filter((id) => id !== main).slice(0, 16);
      if (others.length) sections.push({ type: 'grid', column_span: 2, cards: [heading(t('Power now')), ...others.map((id) => tile(id, { icon: 'mdi:flash', ...(names.has(id) ? { name: names.get(id) } : {}) }))] });
      return sections;
    },
  };
  const wanted = PAGES.filter((p) => !options.pages || options.pages.includes(p));
  const pages = wanted.map((p) => ({ p, sections: build[p]() })).filter((x) => x.sections.length);
  const has = (p: Page) => pages.some((x) => x.p === p);

  const go = (path: string, icon: string, label: string) => ({ icon, path: `${base}/${path}`, name: label });
  const footer = { card: { type: 'custom:glasshaus-nav-card', floating: false, items: [go('home', PAGE_ICON.home, t(PAGE_NAME.home)), ...pages.map(({ p }) => go(p, PAGE_ICON[p], t(PAGE_NAME[p])))] } };
  /* A room called "Lights" keeps its page: the pages' own paths come first */
  const taken = new Set(['home', ...PAGES]);
  const moved = new Map<string, string>();
  roomViews.forEach((v) => { const before = v.path; let path = before; while (taken.has(path)) path = `${path}-room`; taken.add(path); if (path !== before) moved.set(`${base}/${before}`, `${base}/${path}`); v.path = path; });
  const relink = <T>(x: T): T => (moved.size ? JSON.parse(JSON.stringify(x), (k, v) => (k === 'navigation_path' && moved.has(v) ? moved.get(v) : v)) : x);

  /* Home keeps a few rooms; the others are one tap away */
  if (has('rooms') && roomCards.length > HOME_ROOMS) {
    const kept = new Set(roomCards.slice(0, HOME_ROOMS));
    home.sections = (home.sections as Section[]).map((s) => ({ ...s, cards: s.cards.filter((c) => !isCard(c, 'room') || kept.has(c)) }));
  }
  const page = (p: Page, sections: Section[]): View => {
    const lights = rooms.flatMap((r) => r.lights);
    const badges = p === 'lights' ? [{ domain: 'light', icon: 'mdi:lightbulb' }] : [];
    return { title: t(PAGE_NAME[p]), path: p, icon: PAGE_ICON[p], type: 'sections', max_columns: 4, dense_section_placement: true,
      sections: [full(header(p, lights.length ? badges : [])), ...sections], footer };
  };
  return {
    title: name,
    views: [relink({ ...home, footer }), ...pages.map(({ p, sections }) => relink(page(p, sections))),
      ...roomViews.map((v) => ({ ...v, subview: true, back_path: `${base}/${has('rooms') ? 'rooms' : 'home'}`, footer }))],
  };
};
