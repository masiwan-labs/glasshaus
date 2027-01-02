import type { CardConfig, Hass, HassEntityRegistryEntry } from '../../types.ts';
import { domainOf } from '../../core/domain.ts';
import { findAppliances } from '../../core/appliances.ts';
import { hasAir } from '../../core/air.ts';
import { findThermostats } from '../../core/heating.ts';
import { locale, plural, t } from '../../core/i18n.ts';
import { shortNames } from '../../core/device-names.ts';
import { byTheme, DOMAIN_TITLES, fullWidth, inColumns, shortType, title } from './arrange.ts';
/* ------------------------------------------------------------------ */
/* Setup wizard: room detection and dashboard generation               */
/* ------------------------------------------------------------------ */
/* Reads Home Assistant areas, devices and entities, then builds a
   complete dashboard with Glasshaus cards. Pure functions:
   they touch neither the DOM nor Home Assistant. */

export const stripAccents = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '');
export const slug = (s) => stripAccents(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'room';

/* Icon guessed from the room name, when Home Assistant doesn't provide one */
export const ROOM_ICONS: [RegExp, string][] = [
  [/salon|sejour|living|lounge|wohnzimmer/, 'mdi:sofa-outline'],
  [/cuisine|kitchen|(?<!wasch)kuche|cocina/, 'mdi:silverware-fork-knife'],
  [/salle a manger|dining|esszimmer|comedor/, 'mdi:table-chair'],
  [/salle de bain|sdb|bain|douche|bath|shower|badezimmer|\bbad\b|dusche|\bbano|ducha/, 'mdi:shower-head'],
  [/toilette|wc|\baseo/, 'mdi:toilet'],
  [/enfant|bebe|kid|nursery|kinder|\bnino|infantil/, 'mdi:teddy-bear'],
  [/chambre|bedroom|dortoir|schlafzimmer|gastezimmer|dormitorio|habitacion/, 'mdi:bed-outline'],
  [/bureau|office|study|\bburo|arbeitszimmer|despacho|oficina|estudio/, 'mdi:desk'],
  [/garage|garaje/, 'mdi:garage-variant'],
  [/jardin|exterieur|terrasse|balcon|cour|garden|outdoor|outside|patio|garten|balkon|draussen|draußen|aussenbereich|exterior|terraza/, 'mdi:pine-tree'],
  [/entree|couloir|hall|palier|escalier|entrance|hallway|eingang|\bflur|diele|treppe|entrada|pasillo|recibidor|escalera/, 'mdi:door'],
  [/buanderie|cellier|laundry|waschkuche|hauswirtschaft|lavadero|lavanderia/, 'mdi:washing-machine'],
  [/cave|grenier|sous-sol|basement|attic|keller|dachboden|sotano|\batico|desvan/, 'mdi:stairs-down'],
  [/dressing|ankleide|vestidor/, 'mdi:hanger'],
];
export const roomIcon = (name: string): string => {
  const n = stripAccents(name).toLowerCase();
  const match = ROOM_ICONS.find(([re]) => re.test(n));
  return match ? match[1] : 'mdi:home-outline';
};

/* What deserves a place on the dashboard, per domain */
export const USEFUL_DOMAINS = new Set(['light', 'switch', 'fan', 'cover', 'climate', 'media_player', 'lock', 'vacuum', 'binary_sensor', 'sensor', 'humidifier', 'water_heater']);
export const USEFUL_BINARY = new Set(['door', 'window', 'garage_door', 'opening', 'motion', 'occupancy', 'presence', 'moisture', 'smoke', 'gas', 'carbon_monoxide']);
export const USEFUL_CLASSES = new Set(['temperature', 'humidity', 'co2', 'carbon_dioxide', 'pm25']);
export const TILE_ORDER = ['light', 'cover', 'climate', 'fan', 'humidifier', 'switch', 'lock', 'vacuum', 'water_heater', 'binary_sensor', 'sensor'];

/* Groups entities by room. Returns { rooms: [...], withoutRoom, total } */
export const detectRooms = (hass: Hass) => {
  const areas = hass.areas || {};
  const devices = hass.devices || {};
  const entities: Record<string, HassEntityRegistryEntry> = hass.entities || {};
  const floors = hass.floors || {};
  const rooms = new Map();
  const newOne = (id, a) => ({
    id, name: a ? a.name : t('Other devices'), icon: (a && a.icon) || (a ? roomIcon(a.name) : 'mdi:devices'),
    floorName: a && a.floor_id && floors[a.floor_id] ? floors[a.floor_id] : null,
    lights: [], covers: [], climateList: [], ventilation: [], mediaList: [], plugs: [], locks: [], vacuums: [], sensorList: [],
    temperature: null, humidityEntity: null, motionList: null, others: [],
  });
  Object.values(areas).forEach((a) => rooms.set(a.area_id, newOne(a.area_id, a)));
  const withoutRoom = newOne('_others', null);
  let total = 0;

  Object.keys(hass.states).sort().forEach((id) => {
    const st = hass.states[id];
    const d = domainOf(id);
    if (!USEFUL_DOMAINS.has(d)) return;
    const e = entities[id];
    if (e && (e.hidden || e.entity_category)) return;
    const dc = st.attributes.device_class;
    if (d === 'binary_sensor' && !USEFUL_BINARY.has(dc)) return;
    if (d === 'sensor' && !USEFUL_CLASSES.has(dc)) return;
    const areaId = e && (e.area_id || (e.device_id && devices[e.device_id] && devices[e.device_id].area_id));
    const p = (areaId && rooms.get(areaId)) || withoutRoom;
    total += 1;
    if (d === 'sensor' && (dc === 'temperature' || dc === 'humidity')) { (p[dc === 'temperature' ? '_temps' : '_hums'] ||= []).push(id); return; }
    if (d === 'binary_sensor' && ['motion', 'occupancy', 'presence'].includes(dc) && !p.motionList) p.motionList = id;
    ({
      light: p.lights, cover: p.covers, climate: p.climateList, humidifier: p.climateList, water_heater: p.climateList, fan: p.ventilation,
      media_player: p.mediaList, switch: p.plugs, lock: p.locks, vacuum: p.vacuums,
    }[d] || p.sensorList).push(id);
  });

  /* Room temperature and humidity: prefer an ambient sensor (plausible value, "temperature" in the name) over a device's (fridge, water heater…) */
  const ambiance = (id, min, max) => {
    const v = Number(hass.states[id].state);
    return (Number.isFinite(v) && v >= min && v <= max ? 2 : 0) + (/temp|humid|ambian|climat/.test(id) ? 1 : 0);
  };
  [...rooms.values(), withoutRoom].forEach((p) => {
    [['_temps', 'temperature', 5, 35], ['_hums', 'humidityEntity', 10, 95]].forEach(([k, targetEl, min, max]) => {
      const ids = (p[k] || []).sort((a, b) => ambiance(b, min, max) - ambiance(a, min, max));
      if (ids.length) { [p[targetEl]] = ids; p.others.push(...ids.slice(1)); }
      delete p[k];
    });
  });

  const list = [...rooms.values()].sort((a, b) => ((a.floorName && a.floorName.level) ?? 99) - ((b.floorName && b.floorName.level) ?? 99) || a.name.localeCompare(b.name, locale()));
  return { rooms: list, withoutRoom, total };
};

export const deviceCount = (p) => p.lights.length + p.covers.length + p.climateList.length + p.ventilation.length + p.mediaList.length + p.plugs.length
  + p.locks.length + p.vacuums.length + p.sensorList.length + (p.temperature ? 1 : 0) + (p.humidityEntity ? 1 : 0) + p.others.length;

/* Short room summary: "3 lights · 2 covers · 1 media" */
export const roomSummary = (p) => {
  const pl = (n, one, several) => (n ? plural(n, one, several) : '');
  return [pl(p.lights.length, '{n} light', '{n} lights'), pl(p.covers.length, '{n} shutter', '{n} shutters'), pl(p.climateList.length, '{n} thermostat', '{n} thermostats'),
    pl(p.mediaList.length, '{n} media player', '{n} media players'), pl(p.plugs.length, '{n} outlet', '{n} outlets'), pl(p.locks.length, '{n} lock', '{n} locks'), pl(p.vacuums.length, '{n} vacuum', '{n} vacuums'),
    pl(p.sensorList.length + (p.temperature ? 1 : 0) + (p.humidityEntity ? 1 : 0) + p.others.length, '{n} sensor', '{n} sensors')].filter(Boolean).slice(0, 3).join(' · ') || t('No device');
};

/* ------------------------------------------------------------------ */
/* Sections views: each card is a real Home Assistant card  */
/* ------------------------------------------------------------------ */
/* Home Assistant can then do everything natively: drag and drop, tap a card to edit it,
   Layout tab for the size. The navigation bar goes in the view's footer (always visible). */
export const HEADER_CARDS = new Set(['glasshaus-header-card', 'glasshaus-alerts-card', 'glasshaus-chips-card']);
export const tileHeading = (c) => t((c.entity && DOMAIN_TITLES[domainOf(c.entity)]) || 'Devices');
export const withoutSize = ({ span, mobile_span: ms, row_span: rs, ...c }) => c;

/* Arranges a list of cards (those of an old "Layout" card) into sections */
export const sectionsFromCards = (cards) => {
  const sections = [];
  let footer = null;
  let currentSection = null; // tiles or rooms section being filled
  cards.forEach((c) => {
    const type = shortType(c);
    if (type === 'glasshaus-nav-card' && !footer) { footer = { card: { ...withoutSize(c), floating: false } }; currentSection = null; return; }
    if (type === 'glasshaus-layout-card' && Array.isArray(c.cards)) {
      const sub = sectionsFromCards(c.cards);
      sections.push(...sub.sections); footer = footer || sub.footer; currentSection = null; return;
    }
    const card = withoutSize(c);
    if (HEADER_CARDS.has(type) || (c.span || 1) >= 4) {
      const d = sections[sections.length - 1];
      if (d && d._header) d.cards.push(fullWidth(card)); else sections.push({ type: 'grid', column_span: 4, cards: [fullWidth(card)], _header: true });
      currentSection = null; return;
    }
    const key = type === 'glasshaus-tile-card' ? `tile:${tileHeading(c)}` : type === 'glasshaus-room-card' ? 'rooms' : null;
    if (key && currentSection && currentSection._key === key) { currentSection.cards.push(card); return; }
    if (key === 'rooms') { currentSection = { type: 'grid', column_span: 2, cards: [title(t('Rooms')), card], _key: key }; sections.push(currentSection); return; }
    if (key) { currentSection = { type: 'grid', cards: [title(tileHeading(c)), card], _key: key }; sections.push(currentSection); return; }
    currentSection = null;
    sections.push(c.span >= 2 ? { type: 'grid', column_span: Math.min(c.span, 4), cards: [fullWidth(card)] } : { type: 'grid', cards: [card] });
  });
  /* A single tile under its heading leaves a gap: neighbouring isolated tiles are grouped under "Devices" */
  const ranges = [];
  sections.forEach((x) => {
    const alone = x._key && x._key.startsWith('tile:') && x.cards.length === 2;
    const prevSection = ranges[ranges.length - 1];
    if (alone && prevSection && prevSection._alone) { prevSection.cards.push(x.cards[1]); prevSection.cards[0] = title(t('Devices')); return; }
    if (alone) x._alone = true;
    ranges.push(x);
  });
  ranges.forEach((x) => { delete x._key; delete x._header; delete x._alone; });
  return { sections: ranges, footer };
};

export const viewInSections = (base, cards) => {
  const { sections, footer } = sectionsFromCards(cards);
  return { ...base, type: 'sections', max_columns: 4, dense_section_placement: true, sections, ...(footer ? { footer } : {}) };
};

/* A view made with the old "Layout" card (a single glasshaus-layout-card)? */
export const isLegacyView = (v) => v && !v.strategy && Array.isArray(v.cards) && v.cards.some((c) => shortType(c) === 'glasshaus-layout-card')
  && !(v.sections && v.sections.length);
export const needsConversion = (config) => !!(config && Array.isArray(config.views) && config.views.some(isLegacyView));

/* Converts an existing dashboard, keeping its cards and their settings */
export const convertDashboard = (config) => ({
  ...config,
  views: config.views.map((v) => {
    if (!isLegacyView(v)) return v;
    const { cards, type, ...rest } = v;
    return viewInSections(rest, cards);
  }),
});

/* Number of cards in a dashboard (section headings and navigation bar excluded) */
export const countCards = (config) => config.views.reduce((n, v) => n + (v.sections || []).reduce((m, s) => m + (s.cards || []).filter((c) => c.type !== 'heading').length, 0), 0);

/* The card of a room: its sensors, and buttons for its first devices */
export const roomCard = (p, path: string): CardConfig => ({
  type: 'custom:glasshaus-room-card', name: p.name, icon: p.icon, navigation_path: path,
  buttons: [...p.lights, ...p.covers, ...p.ventilation, ...p.mediaList, ...p.plugs].slice(0, 4),
  /* The area: every light of the room colours the card's glass, not only those with a button */
  ...(p.id !== '_others' ? { area: p.id } : {}),
  ...(p.temperature ? { temperature: p.temperature } : {}),
  ...(p.humidityEntity ? { humidity: p.humidityEntity } : {}),
  ...(p.motionList ? { active_entity: p.motionList } : {}),
});

/* Builds the dashboard. choice = { title, url, rooms: [ids in order], homeRooms: how many rooms the home page shows (all by default),
   airCard: the Air quality card, if not the plain one }.
   No theme on the views: the theme is chosen for the whole page (profile, or the Glasshaus panel) */
export const generateDashboard = (hass, choice) => {
  const { rooms: allOnes, withoutRoom } = detectRooms(hass);
  const index = new Map([...allOnes, withoutRoom].map((p) => [p.id, p]));
  const rooms = (choice.rooms || []).map((id) => index.get(id)).filter((p) => p && deviceCount(p));
  const base = `/${choice.url}`;
  const statesMap = Object.keys(hass.states);
  const ofDomain = (d) => statesMap.filter((id) => domainOf(id) === d).sort();
  const paths = new Set(['home']);
  rooms.forEach((p) => { let s = slug(p.name); while (paths.has(s)) s += '-2'; paths.add(s); p.path = s; });

  const footer = { card: {
    type: 'custom:glasshaus-nav-card', floating: false,
    items: [{ icon: 'mdi:home', path: `${base}/home`, name: t('Home page') }, ...rooms.map((p) => ({ icon: p.icon, path: `${base}/${p.path}`, name: p.name }))],
  } };
  const view = (path: string, title: string, icon: string, top: CardConfig[], cards: CardConfig[]) => ({ title, path, icon, ...inColumns(top, byTheme([{ heading: null, cards }], classOf)), footer });
  const classOf = (id: string) => hass.states[id]?.attributes.device_class;
  const tile = (entity: string): CardConfig => ({ type: 'custom:glasshaus-tile-card', entity });

  /* Home view (arrange.ts sorts its cards by theme) */
  const temperatures = rooms.map((p) => p.temperature).filter(Boolean);
  const lockList = ofDomain('lock');
  const top: CardConfig[] = [
    { type: 'custom:glasshaus-header-card', title: choice.title || t('My home'), home_path: `${base}/home`, summary: true, show_alerts: true, chips_icons: true,
      badges: lockList.length ? [{ domain: 'lock', icon: 'mdi:lock-open-variant' }] : [] },
  ];
  const chips: CardConfig[] = [];
  if (temperatures.length) chips.push({ name: t('Climate'), temperature: temperatures });
  [['light'], ['person'], ['media_player'], ['cover', t('Shutters')]].forEach(([d, name]) => {
    if (ofDomain(d).length) chips.push(name ? { domain: d, name } : { domain: d });
  });
  if (chips.length) top[0].chips = chips;

  const home: CardConfig[] = [];
  const weatherEnt = ofDomain('weather')[0];
  if (weatherEnt) home.push({ type: 'custom:glasshaus-weather-card', entity: weatherEnt, show_daily: true, days: 3 });
  if (rooms.length) home.push(...rooms.slice(0, choice.homeRooms).map((p) => roomCard(p, `${base}/${p.path}`)));
  if (ofDomain('calendar').length || ofDomain('todo').length) home.push({ type: 'custom:glasshaus-calendar-card' });
  const mediaList = rooms.flatMap((p) => p.mediaList);
  /* The first player in full, two others on one line each */
  mediaList.slice(0, 3).forEach((entity, i) => home.push({ type: 'custom:glasshaus-media-card', entity, ...(i ? { one_line: true } : {}) }));
  if (lockList.length) home.push(...lockList.slice(0, 2).map(tile));
  if (findThermostats(hass).length > 1) home.push({ type: 'custom:glasshaus-heating-card' });
  if (hasAir(hass)) home.push(choice.airCard || { type: 'custom:glasshaus-air-quality-card' });
  if (findAppliances(hass).length) home.push({ type: 'custom:glasshaus-appliances-card' });
  ofDomain('vacuum').filter((id) => !hass.entities?.[id]?.hidden).slice(0, 2).forEach((entity) => home.push({ type: 'custom:glasshaus-vacuum-card', entity }));
  const powerEnt = statesMap.find((id) => domainOf(id) === 'sensor' && hass.states[id].attributes.device_class === 'power');
  if (powerEnt) home.push({ type: 'custom:glasshaus-graph-card', entity: powerEnt, name: t('Energy'), icon: 'mdi:flash' });

  /* One view per room */
  const viewList = rooms.map((p) => {
    const header: CardConfig = {
      type: 'custom:glasshaus-header-card', title: p.name, subtitle: choice.title || t('My home'), icon: 'mdi:chevron-left',
      home_path: `${base}/home`, badges: [p.temperature && { entity: p.temperature }, p.humidityEntity && { entity: p.humidityEntity }].filter(Boolean),
    };
    const byDomain = [...p.lights, ...p.covers, ...p.climateList, ...p.ventilation, ...p.plugs, ...p.locks, ...p.vacuums, ...p.sensorList, ...p.others]
      .sort((a, b) => TILE_ORDER.indexOf(domainOf(a)) - TILE_ORDER.indexOf(domainOf(b)));
    /* On the page of the living room, "Living room motion" is "Motion" */
    const short = shortNames(new Map([...byDomain, ...p.mediaList].map((id) => [id, String(hass.states[id].attributes.friendly_name || id)])), p.name);
    const named = (id: string) => (short.has(id) ? { name: short.get(id) } : {});
    const cards: CardConfig[] = [...byDomain.map((id) => ({ ...tile(id), ...named(id) })), ...p.mediaList.map((id) => ({ type: 'custom:glasshaus-media-card', entity: id, ...named(id) }))];
    if (p.temperature) {
      cards.push({ type: 'custom:glasshaus-graph-card', entity: p.temperature, name: t('Temperature'), icon: 'mdi:thermometer',
        ...(p.humidityEntity ? { secondary_entity: p.humidityEntity, secondary_name: t('Humidity') } : {}) } as CardConfig);
    }
    return view(p.path, p.name, p.icon, [header], cards);
  });

  return { title: choice.title || t('My home'), views: [view('home', t('Home page'), 'mdi:home', top, home), ...viewList] };
};

/* Minimal YAML (no dependency) for manual copying */
export const toYaml = (v, ind = '') => {
  const scal = (x) => (typeof x === 'string' ? (/^[\w./-]+$/.test(x) && !/^(true|false|null|yes|no|on|off|\d.*)$/i.test(x) ? x : JSON.stringify(x)) : String(x));
  if (Array.isArray(v)) {
    if (!v.length) return ' []';
    return v.map((x) => (x && typeof x === 'object' ? `\n${ind}- ${toYaml(x, `${ind}  `).trimStart()}` : `\n${ind}- ${scal(x)}`)).join('');
  }
  if (v && typeof v === 'object') {
    if (!Object.keys(v).length) return ' {}';
    return Object.entries(v).map(([k, x]) => (x && typeof x === 'object' ? `\n${ind}${k}:${toYaml(x, `${ind}  `)}` : `\n${ind}${k}: ${scal(x)}`)).join('');
  }
  return ` ${scal(v)}`;
};
export const dashboardToYaml = (config) => `${toYaml(config).trimStart()}\n`;

