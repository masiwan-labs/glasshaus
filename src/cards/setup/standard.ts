import type { ActionConfig, CardConfig, Hass } from '../../types.ts';
import { domainOf } from '../../core/domain.ts';
import { shortType } from './arrange.ts';
import { detectRooms, roomCard, roomIcon } from './generator.ts';
import { ACTS, actions, actsFine, areaOf, armModes, doubleTap, haTile, iconOf, isKnown, nameOf, startedBy, text, tile, type Any, type Page, type Reason } from './convert-parts.ts';
/* ------------------------------------------------------------------ */
/* What each of Home Assistant's own cards becomes (convert.ts lays them out) */
/* ------------------------------------------------------------------ */
/* A card that shows several devices (a list, a glance) becomes a group: its title, then one tile per device.
   A card without a Glasshaus equivalent (map, markdown, picture…) isn't converted, and nothing is said of it: it takes the glass of the theme. */

/** Opens a group of its own inside the page, until CLOSE: the title of a list, not of what follows it */
export const GROUP = 'glasshaus-group', CLOSE: CardConfig = { type: 'glasshaus-group-end' };
/** Cards that become their group, in the order of the page */
export const inGroup = (name: unknown, cards: CardConfig[]): CardConfig[] => (text(name) ? [{ type: GROUP, title: text(name) }, ...cards, CLOSE] : cards);

/* ---------- Names ---------- */
/** A name made of parts (the device, its room…), as Home Assistant's editor writes them. Its own name: nothing, the card shows it */
const readName = (c: Any, hass: Hass): string | undefined => {
  const name = c.primary ?? c.name;
  if (!name || typeof name === 'string') return text(name);
  const entry = hass.entities?.[c.entity], device = entry?.device_id ? hass.devices?.[entry.device_id] : undefined;
  const deviceName = device?.name_by_user || device?.name || undefined, area = entry?.area_id || device?.area_id;
  const part = (p: Any): string | undefined => {
    const kind = p.type === 'name' ? p.name : p.type;
    if (kind === 'text') return p.text;
    if (kind === 'device') return deviceName;
    if (kind === 'area') return area ? hass.areas?.[area]?.name : undefined;
    return kind === 'entity' ? entry?.name || deviceName : undefined;
  };
  return [name].flat().map(part).filter(Boolean).join(' ') || undefined;
};
const named = (c: Any, hass: Hass): Any => ({ ...c, name: readName(c, hass) });

/* ---------- One device ---------- */
/* No controls for these on a Glasshaus tile: Home Assistant's own, with the ones of the device */
const FEATURE: Record<string, string | null> = {
  number: 'numeric-input', input_number: 'numeric-input', select: 'select-options', input_select: 'select-options', humidifier: 'humidifier-toggle', water_heater: 'target-temperature',
  valve: 'valve-open-close', counter: 'counter-actions', lawn_mower: 'lawn-mower-commands', update: 'update-actions', date: 'date-set', siren: 'toggle', remote: 'toggle', group: 'toggle',
  time: null, datetime: null, input_datetime: null, text: null, input_text: null, timer: null, camera: null, image: null, todo: null,
};
const isTheirs = (id: string) => domainOf(id) in FEATURE;
const theirs = (c: Any, controls = true): CardConfig => { const f = controls ? FEATURE[domainOf(c.entity)] : null; return haTile(c, ...(f ? [{ type: f }] : [])); };
/* What Home Assistant turns on and off with one tap, or with the switch of a row. A script, a lock or a button of a device waits for the details:
   a whole tile is easier to touch by mistake than a small switch */
const TOGGLES = new Set(['light', 'switch', 'fan', 'input_boolean', 'automation']);
const ONE_TAP = new Set([...TOGGLES, 'scene', 'input_button']);
const doesSomething = (a: ActionConfig | undefined): boolean => !!a && a.action !== 'none' && a.action !== 'more-info';
const isNumber = (hass: Hass, id: string) => { const st = hass.states[id]; return domainOf(id) === 'sensor' && (!st || !!st.attributes.unit_of_measurement || !!st.attributes.state_class); };
const graph = (c: Any, hours?: number): CardConfig => ({ type: 'custom:glasshaus-graph-card', entity: c.entity, ...nameOf(c), ...iconOf(c), ...(hours ? { hours } : {}), ...actions(c) });
const device = (c: Any, acts: boolean, controls = true): CardConfig => (isTheirs(c.entity) ? theirs(c, controls) : tile(c, acts));

/* ---------- Tile ---------- */
/* What a Glasshaus tile does by itself, by a tap, a slide, or in its details */
const COVERED = /^(light-|cover-|fan-|climate-|target-temperature$|lock-|toggle$|media-player-(volume|source|sound)|bar-gauge$)/;
/* The icon of Home Assistant's tile has a tap of its own. A Glasshaus tile has one tap: the icon's when the rest only opens the details */
const tapOf = (c: Any): ActionConfig | undefined | 'lost' => {
  const own = c.tap_action as ActionConfig | undefined, icon = c.icon_tap_action as ActionConfig | undefined, oneTap = ONE_TAP.has(domainOf(c.entity));
  if (doesSomething(own)) return doesSomething(icon) && JSON.stringify(icon) !== JSON.stringify(own) && icon!.action !== 'toggle' ? 'lost' : own;
  if (own?.action === 'none' && !doesSomething(icon)) return own;
  if (!icon) return oneTap ? undefined : own;
  if (!doesSomething(icon)) return own || { action: 'more-info' };
  if (icon.action === 'toggle') return oneTap ? icon : own;
  return icon.action === 'navigate' || icon.action === 'url' ? icon : 'lost';
};
const fromTile = (c: Any, hass: Hass): CardConfig | Reason | null => {
  /* Already what it would become */
  if (isTheirs(c.entity)) return null;
  if (!actsFine(c) || !isKnown(c.icon_tap_action) || !isKnown(c.icon_hold_action)) return 'action';
  const tap = tapOf(c);
  if (tap === 'lost') return 'action';
  const features = (c.features || []) as Any[], has = (type: string) => features.some((f) => f.type === type);
  const { tap_action: _, ...rest } = c, card: Any = { ...rest, ...(tap ? { tap_action: tap } : {}) };
  const free = !doesSomething(tap) && !c.hold_action, only = (...types: string[]) => features.every((f) => types.includes(f.type) || COVERED.test(f.type));
  if (has('alarm-modes') && free && only('alarm-modes')) return { type: 'custom:glasshaus-security-card', alarm: c.entity, compact: true, ...armModes(features.find((f) => f.type === 'alarm-modes')!.modes) };
  if (has('vacuum-commands') && free && only('vacuum-commands', 'vacuum-fan-speed')) return { type: 'custom:glasshaus-vacuum-card', entity: c.entity, ...nameOf(c), compact: true, show_rooms: false };
  if (has('media-player-playback') && only('media-player-playback')) return { type: 'custom:glasshaus-media-card', entity: c.entity, ...nameOf(c), ...iconOf(c), ...actions(card) };
  if (has('trend-graph') && only('trend-graph') && isNumber(hass, c.entity)) return graph(card, features.find((f) => f.type === 'trend-graph')!.hours_to_show);
  return only() ? tile(card, ONE_TAP.has(domainOf(c.entity))) : 'other';
};

/* ---------- Button ---------- */
const button = (c: Any, hass: Hass): CardConfig | Reason => {
  if (!actsFine(c)) return 'action';
  if (c.entity) return device(c, TOGGLES.has(domainOf(c.entity)));
  const name = text(c.name) || text(c.label), icon = text(c.icon);
  if (!doesSomething(c.tap_action) || !(name || icon)) return 'other';
  /* A button that opens the page of a room: the room */
  const area = name && c.tap_action.action === 'navigate' ? areaOf(hass, name) : undefined;
  if (area) return { ...roomOf(hass, area), name, ...(icon ? { icon } : {}), navigation_path: c.tap_action.navigation_path, ...(c.hold_action ? { hold_action: c.hold_action } : {}) };
  const entity = startedBy(c.tap_action);
  return entity ? tile({ ...c, name }, false, entity) : chip({ ...c, name });
};
/** A row of one button. Those that follow each other join on one row (convert.ts) */
export const isButtons = (c: CardConfig): boolean => !!c.buttons_only;
const chips = (list: Any[]): CardConfig => ({ type: 'custom:glasshaus-chips-card', chips: list, buttons_only: true });
const chipOf = (c: Any): Any => ({ ...(c.entity ? { entity: c.entity } : {}), ...nameOf(c), ...iconOf(c), ...(c.tap_action ? { tap_action: c.tap_action } : {}), ...(c.hold_action ? { hold_action: c.hold_action } : {}) });
const chip = (c: Any): CardConfig => chips([chipOf(c)]);

/* ---------- Room ---------- */
const houses = new WeakMap<Hass, ReturnType<typeof detectRooms>>();
const roomOf = (hass: Hass, id: string): CardConfig => {
  if (!houses.has(hass)) houses.set(hass, detectRooms(hass));
  const found = houses.get(hass)!.rooms.find((r) => r.id === id), name = hass.areas?.[id]?.name || id;
  const { navigation_path: _, buttons, ...card } = found ? roomCard(found, '') : { type: 'custom:glasshaus-room-card', name, icon: roomIcon(name), area: id } as CardConfig;
  /* The sensors chosen for the area in Home Assistant come first */
  const { temperature_entity_id: temperature, humidity_entity_id: humidity } = hass.areas?.[id] || {};
  return { ...card, ...(temperature ? { temperature } : {}), ...(humidity ? { humidity } : {}), ...(buttons?.length ? { buttons } : {}) };
};
const area = (c: Any, hass: Hass): CardConfig | Reason | null => {
  if (c.show_camera || c.display_type === 'camera') return null;
  if (!actsFine(c)) return 'action';
  if (!hass.areas?.[c.area]) return 'other';
  return { ...roomOf(hass, c.area), ...nameOf(c), ...(c.navigation_path ? { navigation_path: c.navigation_path } : {}), ...(c.tap_action ? { tap_action: c.tap_action } : {}) };
};

/* ---------- Lists ---------- */
/** What the rows of a list become: cards, buttons, and the rows that only Home Assistant can show */
interface Rows { cards: CardConfig[]; buttons: Any[]; rest: any[]; why: Reason }
/** Older conditions ({ entity, state }) carry no kind: Home Assistant asks for one on a card */
export const conditionsOf = (c: Any): Any[] => [c.conditions || []].flat().map((x: Any) => (x.condition ? x : { condition: 'state', ...x }));
const link = (url: string, newTab?: boolean): ActionConfig => (url.startsWith('/') && !url.startsWith('/local/') && !newTab ? { action: 'navigate', navigation_path: url } : { action: 'url', url_path: url });
/* A row can ask before its switch or its button acts */
const asked = (tap: ActionConfig, r: Any): ActionConfig => (r.confirmation && doesSomething(tap) && tap.confirmation === undefined ? { ...tap, confirmation: r.confirmation } : tap);
const row = (raw: any, page: Page, out: Rows, visibility: Any[] = []): void => {
  const r: Any = typeof raw === 'string' ? { entity: raw } : raw, type = String(r?.type || '');
  const add = (c: CardConfig) => { out.cards.push(visibility.length ? { ...c, visibility } : c); doubleTap(r, page); };
  const leave = (why: Reason) => { out.rest.push(visibility.length ? { type: 'conditional', conditions: visibility, row: raw } : raw); out.why = why; };
  if (!r || type === 'divider') return;
  if (!actsFine(r)) { leave('action'); return; }
  if (type === 'conditional' && r.row) { row(r.row, page, out, [...visibility, ...conditionsOf(r)]); return; }
  /* A button on a row of chips can't be hidden alone */
  const press = (c: Any) => { if (visibility.length) add(chip(c)); else out.buttons.push(chipOf(c)); };
  if (type === 'weblink' && r.url) { press({ name: r.name || r.url, icon: r.icon || 'mdi:link', tap_action: link(r.url, r.new_tab || r.download) }); return; }
  if (['button', 'call-service', 'perform-action'].includes(type)) {
    const service = r.action || r.service, data = r.data || r.service_data;
    const tap = type === 'button' ? r.tap_action || (r.entity && TOGGLES.has(domainOf(r.entity)) ? { action: 'toggle' } : undefined) : service ? { action: 'perform-action', perform_action: service, ...(data ? { data } : {}) } : undefined;
    if (!doesSomething(tap)) { leave('other'); return; }
    /* A button without an entity needs a name or an icon of its own */
    press({ ...named(r, page.hass), name: readName(r, page.hass) || (r.entity ? undefined : text(r.action_name)), tap_action: asked(tap!, r) });
    return;
  }
  if (type === 'buttons' && Array.isArray(r.entities)) {
    const list = r.entities.map((x: any) => named(typeof x === 'string' ? { entity: x } : x, page.hass));
    if (!list.every(actsFine)) { leave('action'); return; }
    list.forEach((x: Any) => press({ ...x, tap_action: asked(x.tap_action || (TOGGLES.has(domainOf(x.entity)) || ['scene', 'script'].includes(domainOf(x.entity)) ? { action: 'toggle' } : { action: 'more-info' }), x) }));
    return;
  }
  if (!r.entity || (type && !type.endsWith('-entity')) || type.startsWith('custom:')) { leave('other'); return; }
  const acts = type !== 'simple-entity' && ONE_TAP.has(domainOf(r.entity)) && !(r.tap_action && r.confirmation);
  /* Behind the details, nothing would ask */
  if (r.confirmation && (!acts || isTheirs(r.entity)) && domainOf(r.entity) !== 'lock') { leave('action'); return; }
  const c = isTheirs(r.entity) ? r : named(r, page.hass);
  add(device(r.confirmation && acts ? { ...c, tap_action: asked({ action: 'toggle' }, r) } : c, acts));
};
/* The picture, the graph or the buttons above and under a list */
const edge = (x: Any | undefined, page: Page, out: Rows): CardConfig[] => {
  if (!x) return [];
  if (x.type === 'buttons' || (!x.type && x.entities)) { row({ ...x, type: 'buttons' }, page, out); return []; }
  if (x.type === 'graph' && x.entity) return [isNumber(page.hass, x.entity) ? graph(x, x.hours_to_show) : tile(x, false)];
  return x.image ? [{ ...x, type: 'picture' }] : [];
};
const list = (c: Any, page: Page): CardConfig[] | Reason => {
  const out: Rows = { cards: [], buttons: [], rest: [], why: 'other' }, entities = (c.entities || []) as any[];
  const head = edge(c.header, page, out);
  /* A "section" row opens a group of its own */
  const groups: { name?: string; out: Rows }[] = [{ out }];
  entities.forEach((r) => {
    if (r?.type === 'section') groups.push({ name: text(r.label), out: { cards: [], buttons: [], rest: [], why: 'other' } });
    else row(r, page, groups[groups.length - 1].out);
  });
  const foot = edge(c.footer, page, groups[groups.length - 1].out);
  const all = groups.map((g) => g.out), left = all.filter((o) => o.rest.length);
  if (!all.some((o) => o.cards.length || o.buttons.length)) return left[0]?.why || 'other';
  if (left.length) page.report.kept.push({ view: page.name, type: 'entities', name: [text(c.title), left.flatMap((o) => o.rest).map((r) => text(r.name) || r.entity || String(r.type || '').replace(/^custom:/, '')).filter(Boolean).slice(0, 3).join(', ')].filter(Boolean).join(' · '), reason: left[0].why });
  /* Home Assistant shows this switch by itself above two devices that turn on and off */
  if (c.show_header_toggle ?? (!!c.title && all.flatMap((o) => o.cards).filter((x) => TOGGLES.has(domainOf(x.entity))).length > 1)) page.report.switches += 1;
  const { header: _h, footer: _f, title: _t, visibility: _v, grid_options: _g, layout_options: _l, view_layout: _w, icon: _i, show_header_toggle: _s, ...options } = c;
  const cardsOf = (o: Rows): CardConfig[] => [...(o.buttons.length ? [chips(o.buttons)] : []), ...o.cards, ...(o.rest.length ? [{ ...options, show_header_toggle: false, entities: o.rest } as CardConfig] : [])];
  return groups.flatMap((g, i) => inGroup(i ? g.name : c.title, [...(i ? [] : head), ...cardsOf(g.out), ...(i === groups.length - 1 ? foot : [])]));
};
const glance = (c: Any, page: Page): CardConfig[] | Reason => {
  const rows = (c.entities || []).filter(Boolean).map((x: any) => (typeof x === 'string' ? { entity: x } : x)) as Any[];
  if (!rows.length || !rows.every((r) => r.entity)) return 'other';
  if (!rows.every(actsFine)) return 'action';
  rows.forEach((r) => doubleTap(r, page));
  /* Its icons open the details; only what was chosen by hand acts */
  return inGroup(c.title, rows.map((r) => device(isTheirs(r.entity) ? r : named(r, page.hass), c.type === 'toggle-group', c.type === 'toggle-group')));
};

/* ---------- Every kind ---------- */
const VIEWS: Record<string, Any> = { listWeek: { view: 'list' }, dayGridDay: { view: 'list', days: 1 }, dayGridWeek: { view: 'week' } };
/** A card of Home Assistant in Glasshaus cards; why it stays; or null when its kind has no Glasshaus card. The mini-graph-card, often found beside them, too */
export const standard = (raw: Any, page: Page): CardConfig | CardConfig[] | Reason | null => {
  const { hass } = page, type = shortType(raw);
  if (raw.type === 'entities') return list(raw, page);
  if (raw.type === 'glance' || raw.type === 'toggle-group') return glance(raw, page);
  if (raw.type === 'tile') return raw.entity ? fromTile(named(raw, hass), hass) : null;
  /* A number, a list…: Home Assistant's own tile reads its name by itself */
  const c = raw.entity && isTheirs(raw.entity) ? raw : named(raw, hass);
  if (['button', 'entity-button', 'shortcut'].includes(raw.type)) return button(c, hass);
  if (raw.type === 'area') return area(c, hass);
  if (raw.type === 'calendar') return { type: 'custom:glasshaus-calendar-card', content: 'calendar', ...(text(c.title) ? { title: text(c.title) } : {}), calendars: c.entities || [], ...(VIEWS[c.initial_view] || { view: 'month' }) };
  if (raw.type === 'todo-list' || raw.type === 'shopping-list') {
    const id = c.entity || 'todo.shopping_list';
    if (!c.entity && !hass.states[id]) return null;
    return { type: 'custom:glasshaus-calendar-card', content: 'tasks', ...(text(c.title) ? { title: text(c.title) } : {}), lists: [id], ...(c.hide_create ? { add_items: false } : {}) };
  }
  if (raw.type === 'history-graph' || type === 'mini-graph-card') {
    const ids = (c.entities || [c.entity]).map((e: any) => (typeof e === 'string' ? { entity: e } : e)).filter((e: Any) => e?.entity);
    if (ids.length !== 1 || !isNumber(hass, ids[0].entity)) return null;
    const one = named(ids[0], hass);
    return graph({ ...c, entity: one.entity, name: text(c.title) || text(c.name) || one.name }, c.hours_to_show);
  }
  if (!c.entity) return null;
  if (!actsFine(c)) return ['weather-forecast', 'light', 'sensor', 'gauge', 'entity'].includes(raw.type) ? 'action' : null;
  switch (raw.type) {
    case 'light': return tile(c, true);
    case 'entity': return c.attribute ? 'other' : device(c, false, false);
    case 'gauge': return c.attribute ? 'other' : device(c, false, false);
    case 'sensor': return c.graph === 'line' && isNumber(hass, c.entity) ? graph(c, c.hours_to_show) : device(c, false, false);
    case 'thermostat': return isTheirs(c.entity) ? theirs(c) : tile(c, true);
    case 'humidifier': return haTile(c, { type: 'target-humidity' }, { type: 'humidifier-toggle' });
    case 'alarm-panel': return { type: 'custom:glasshaus-security-card', alarm: c.entity, compact: true, ...armModes(c.states) };
    case 'weather-forecast': return { type: 'custom:glasshaus-weather-card', entity: c.entity, ...nameOf(c), show_hourly: c.show_forecast !== false && c.forecast_type === 'hourly', show_daily: c.show_forecast !== false && c.forecast_type !== 'hourly', ...actions(c) };
    case 'media-control': return { type: 'custom:glasshaus-media-card', entity: c.entity, ...nameOf(c) };
    default: return null;
  }
};
