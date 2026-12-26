import type { ActionConfig, CardConfig, Hass } from '../../types.ts';
import { domainOf } from '../../core/domain.ts';
import { byTheme, fullWidth, group, inColumns, shortType, title, type Group } from './arrange.ts';
import { roomIcon, stripAccents } from './generator.ts';
import { oneLine, type Dashboard } from './rearrange.ts';
/* ------------------------------------------------------------------ */
/* From Mushroom to Glasshaus                                          */
/* ------------------------------------------------------------------ */
/* Reads a dashboard made with Mushroom cards and gives the same one in Glasshaus cards: same pages, same groups, same
   order, same actions. A card that Glasshaus can't match (a computed text, a pop-up of another extension…) stays as it is:
   nothing disappears without being told. Pure functions: the Glasshaus panel reads the dashboard and creates the new one. */

export type Reason = 'text' | 'action' | 'other';
export interface Kept { view: string; type: string; name: string; reason: Reason }
export interface Report {
  /** Mushroom cards that became Glasshaus cards (or Home Assistant's own, for a number, a list or an update) */
  converted: number;
  /** Mushroom cards left as they are, and why */
  kept: Kept[];
  /** Double taps, and buttons that Home Assistant already has (menu, back): left out */
  doubleTaps: number;
  buttons: number;
}

type Any = Record<string, any>;
/** Is there a Mushroom card anywhere in it? */
export const hasMushroom = (x: unknown): boolean => (JSON.stringify(x) || '').includes('"custom:mushroom-');
interface Page { hass: Hass; name: string; report: Report }

const PREFIX = 'mushroom-';
export const isMushroom = (c: Any): boolean => shortType(c).startsWith(PREFIX);
/* Cards that only hold others. Their cards join the page, which lays them out itself */
const BOXES = new Set(['vertical-stack', 'horizontal-stack', 'grid', 'stack-in-card', 'vertical-stack-in-card', 'layout-card']);

/* ---------- Templates ---------- */
/* Glasshaus cards show entities, not computed texts. The usual templates only read an entity: that entity is found again */
const isTemplate = (s: unknown): boolean => typeof s === 'string' && /\{[{%#]/.test(s);
const text = (s: unknown): string | undefined => (typeof s === 'string' && s.trim() && !isTemplate(s) ? s.trim() : undefined);
const withEntity = (s: string, entity?: string) => (entity ? s.replace(/\b(states|state_attr|is_state|is_state_attr)\(\s*(?:config\.)?entity\b/g, `$1('${entity}'`) : s);
const ID = String.raw`[a-z_]+\.[a-z0-9_]+`;
/** Every entity a template reads */
const entitiesOf = (s: unknown, entity?: string): string[] => {
  if (!isTemplate(s)) return [];
  const code = withEntity(s as string, entity);
  return [...new Set([...code.matchAll(new RegExp(String.raw`(?:states|state_attr|is_state|is_state_attr|has_value)\(\s*['"](${ID})['"]|states\.(${ID})\.(?:state|attributes)`, 'g'))].map((m) => m[1] || m[2]))];
};
/** The entity whose state is the whole text ("{{ states('sensor.x') | round(1) }} °C"), or nothing */
const stateOf = (s: unknown, entity?: string): string | undefined => {
  if (!isTemplate(s)) return undefined;
  const m = withEntity((s as string).trim(), entity).match(new RegExp(String.raw`^\{\{-?\s*(?:states\(\s*['"](${ID})['"][^)]*\)|states\.(${ID})\.state)\s*(?:\|\s*(?:float|int|round|default|title|capitalize)\s*(?:\([^)]*\))?\s*)*-?\}\}[^{}]{0,8}$`));
  return m ? m[1] || m[2] : undefined;
};
/** A text that is only the entity's name: the card shows it by itself */
const isOwnName = (s: unknown, entity?: string) => !!entity && isTemplate(s)
  && new RegExp(String.raw`^\{\{-?\s*(?:state_attr\(\s*['"]${entity.replace('.', '\\.')}['"]\s*,\s*['"]friendly_name['"]\s*\)|states\.${entity.replace('.', '\\.')}\.(?:name|attributes\.friendly_name))\s*-?\}\}$`).test(withEntity((s as string).trim(), entity));
/** "{{ states.light | selectattr('state', 'eq', 'on') | list | count }}": a counter, by the states that Glasshaus counts too */
const COUNTED: Record<string, string> = { light: 'on', switch: 'on', fan: 'on', lock: 'unlocked', cover: 'open', person: 'home', media_player: 'playing', binary_sensor: 'on' };
const countOf = (s: unknown): string | undefined => {
  if (typeof s !== 'string') return undefined;
  const m = s.trim().match(/^\{\{-?\s*states\.([a-z_]+)\s*\|\s*selectattr\(\s*['"]state['"]\s*,\s*['"](?:eq|equalto|==)['"]\s*,\s*['"]([a-z_]+)['"]\s*\)\s*(?:\|\s*list\s*)?\|\s*(?:count|length)\s*-?\}\}[^{}]{0,20}$/);
  return m && COUNTED[m[1]] === m[2] ? m[1] : undefined;
};
/* "Good morning, {{ user }}": the Glasshaus header greets by itself */
const isGreeting = (s: unknown) => isTemplate(s) && !entitiesOf(s).some((id) => domainOf(id) !== 'person') && /\buser\b|now\(\)\.hour|now\(\)\.strftime\(\s*['"]%-?H/.test(s as string);

/* ---------- Actions ---------- */
const KNOWN_ACTIONS = new Set(['toggle', 'more-info', 'navigate', 'url', 'call-service', 'perform-action', 'none']);
/* A pop-up of another extension, the voice assistant, a confirmation asked first: Glasshaus cards would drop them */
const isKnown = (a: ActionConfig | undefined) => !a || (KNOWN_ACTIONS.has(a.action || '') && !a.confirmation);
const actsFine = (c: Any) => isKnown(c.tap_action) && isKnown(c.hold_action);
/* Glasshaus tiles act on a tap where Mushroom opens the details: a door must not unlock because the card changed */
const ACTS = new Set(['light', 'switch', 'fan', 'input_boolean', 'lock', 'cover', 'scene', 'script', 'button', 'input_button', 'media_player', 'vacuum', 'automation']);
const TOGGLES = new Set(['light', 'cover', 'fan', 'climate', 'humidifier', 'legacy-template']);
const actions = (c: Any, kind = '', entity?: string): Any => ({
  ...(c.tap_action ? { tap_action: c.tap_action } : entity && ACTS.has(domainOf(entity)) && !TOGGLES.has(kind) ? { tap_action: { action: 'more-info' } } : {}),
  ...(c.hold_action ? { hold_action: c.hold_action } : {}),
});

/* ---------- One card ---------- */
const nameOf = (c: Any): Any => { const n = text(c.name) ?? text(c.name?.type === 'text' ? c.name.text : undefined); return n ? { name: n } : {}; };
const iconOf = (c: Any): Any => (text(c.icon) ? { icon: text(c.icon) } : {});
const tile = (c: Any, kind: string, entity: string = c.entity): CardConfig => ({ type: 'custom:glasshaus-tile-card', entity, ...nameOf(c), ...iconOf(c), ...actions(c, kind, entity) });
/* Home Assistant's own tile, for what Glasshaus has no controls for: it takes the glass of the theme too */
const haTile = (c: Any, feature: Any): CardConfig => ({ type: 'tile', entity: c.entity, ...(c.name ? { name: c.name } : {}), ...iconOf(c), features: [feature],
  ...(c.tap_action ? { tap_action: c.tap_action } : {}), ...(c.hold_action ? { hold_action: c.hold_action } : {}) });

/* The modes chosen in Mushroom; without a choice, those of the alarm */
const armModes = (states?: string[]): Any => { const modes = (states || []).map((s) => String(s).replace(/^armed_/, '')).filter((m) => ['home', 'night', 'away', 'vacation'].includes(m)); return modes.length ? { modes } : {}; };
const plain = (s: string) => stripAccents(s).toLowerCase().trim();
const areaOf = (hass: Hass, name: string, id?: string): string | undefined => (id && hass.areas?.[id] ? id : Object.values(hass.areas || {}).find((a) => plain(a.name) === plain(name))?.area_id);
/** A template card that opens a page: a room, with the sensors its text reads */
const room = (c: Any, name: string, hass: Hass): CardConfig => {
  const out: Any = { type: 'custom:glasshaus-room-card', name, icon: text(c.icon) || roomIcon(name) }, info: string[] = [];
  const area = areaOf(hass, name, c.area);
  if (area) out.area = area;
  entitiesOf(c.secondary, c.entity).forEach((id) => {
    const dc = hass.states[id]?.attributes.device_class;
    /* The lights already colour the card */
    if (domainOf(id) === 'light') out.lights = [...(out.lights || []), id];
    else if (dc === 'temperature' && !out.temperature) out.temperature = id;
    else if (dc === 'humidity' && !out.humidity) out.humidity = id;
    else info.push(id);
  });
  if (info.length) out.info = info;
  out.navigation_path = c.tap_action.navigation_path;
  if (c.hold_action) out.hold_action = c.hold_action;
  return out;
};
/* What a button without an entity starts, when it is one script or one scene */
const startedBy = (a: ActionConfig | undefined): string | undefined => {
  const service = a?.perform_action || a?.service || '';
  if (/^script\.(?!turn_on|turn_off|toggle|reload)/.test(service)) return service;
  const target = [a?.target?.entity_id, a?.data?.entity_id, a?.service_data?.entity_id].flat().filter(Boolean);
  return /^(script|scene)\.turn_on$/.test(service) && target.length === 1 ? target[0] : undefined;
};
const template = (c: Any, kind: string, hass: Hass): CardConfig | Reason => {
  if (text(c.picture) || isTemplate(c.picture) || c.features?.length) return 'other';
  /* Without an action on the card itself, the one on its icon */
  const act = c.tap_action || !c.icon_tap_action ? c : { ...c, tap_action: c.icon_tap_action };
  if (!actsFine(act)) return 'action';
  const own = isOwnName(c.primary, c.entity);
  const name = text(c.primary), second = text(c.secondary);
  if (act.tap_action?.action === 'navigate' && name && !second) {
    const read = entitiesOf(c.secondary, c.entity);
    if (!isTemplate(c.secondary) || read.length) return room(act, name, hass);
  }
  if (isTemplate(c.primary) && !own && !stateOf(c.primary, c.entity)) return 'text';
  const shown = stateOf(c.secondary, c.entity) || stateOf(c.primary, c.entity);
  /* A longer text that only speaks of the card's entity: the tile says its state */
  const about = entitiesOf(c.secondary, c.entity);
  if (isTemplate(c.secondary) && !shown && !(c.entity && about.length && about.every((id) => id === c.entity))) return 'text';
  if (c.entity && shown && shown !== c.entity && domainOf(c.entity) !== domainOf(shown)) return 'text';
  const entity = shown || c.entity || startedBy(act.tap_action);
  if (!entity) return 'text';
  /* Two texts: the second one stays above the name. A value and a text: the text is the name */
  const value = !!stateOf(c.primary, c.entity);
  return { ...tile({ ...act, name: name || (value ? second : undefined) }, kind, entity), ...(second && !value ? { label: second } : {}) };
};

const chip = (c: Any): Any | 'button' | Reason | null => {
  if (c.type === 'spacer') return null;
  if (c.type === 'menu' || c.type === 'back') return 'button';
  if (!actsFine(c)) return 'action';
  const base = { ...nameOf(c), ...iconOf(c), ...actions(c) };
  if (['entity', 'light', 'weather', 'alarm-control-panel'].includes(c.type)) return c.entity ? { entity: c.entity, ...base } : null;
  if (c.type === 'action') return text(c.icon) && c.tap_action ? base : 'other';
  if (c.type === 'template') {
    const domain = countOf(c.content);
    if (domain) return { domain, ...base };
    const entity = stateOf(c.content, c.entity);
    if (entity) return { entity, ...base };
    /* A text or an icon that never changes: a button */
    if (!isTemplate(c.content) && !isTemplate(c.icon) && !c.picture && c.tap_action) return { ...(text(c.content) ? { name: text(c.content) } : {}), ...base };
    return 'text';
  }
  return 'other';
};
const chips = (c: Any, page: Page): CardConfig[] => {
  const ours: Any[] = [], rest: Any[] = [];
  let why: Reason = 'other';
  (c.chips || []).forEach((x: Any) => {
    const r = chip(x);
    if (r === 'button') page.report.buttons += 1;
    else if (typeof r === 'string') { rest.push(x); why = r; } else if (r) { ours.push(r); doubleTap(x, page); }
  });
  if (rest.length) keep(c, why, page); else page.report.converted += 1;
  return [...(ours.length ? [{ type: 'custom:glasshaus-chips-card', chips: ours }] : []), ...(rest.length ? [{ ...c, chips: rest } as CardConfig] : [])];
};

/* Mushroom's titles stay a kind of their own until the page is laid out: header of the page, or heading of a group */
const TITLE = 'glasshaus-title';
const heading = (c: Any): CardConfig | Reason => {
  if (!isKnown(c.title_tap_action) || !isKnown(c.subtitle_tap_action)) return 'action';
  return { type: TITLE, title: c.title, subtitle: c.subtitle, ...(c.title_tap_action || c.subtitle_tap_action ? { tap_action: c.title_tap_action || c.subtitle_tap_action } : {}), source: c } as CardConfig;
};

const one = (c: Any, hass: Hass): CardConfig | Reason | null => {
  const kind = shortType(c).slice(PREFIX.length, -'-card'.length);
  if (kind === 'empty') return null;
  if (kind === 'title') return heading(c);
  if (kind === 'template' || kind === 'legacy-template') return template(c, kind, hass);
  if (!c.entity) return 'other';
  if (!actsFine(c)) return 'action';
  switch (kind) {
    case 'light': case 'cover': case 'fan': case 'climate': case 'lock': case 'person': case 'entity': return tile(c, kind);
    case 'media-player': return c.media_controls?.length || c.volume_controls?.length ? { type: 'custom:glasshaus-media-card', entity: c.entity, ...nameOf(c), ...iconOf(c), ...actions(c) } : tile(c, kind);
    /* These cards have a tap of their own: an action chosen by hand needs a tile */
    case 'vacuum': case 'alarm-control-panel': if (c.tap_action || c.hold_action) return tile(c, kind);
      return kind === 'vacuum' ? { type: 'custom:glasshaus-vacuum-card', entity: c.entity, ...nameOf(c), compact: true, show_rooms: false }
        : { type: 'custom:glasshaus-security-card', alarm: c.entity, compact: true, ...armModes(c.states) };
    case 'number': return haTile(c, { type: 'numeric-input', style: c.display_mode === 'buttons' ? 'buttons' : 'slider' });
    case 'select': return haTile(c, { type: 'select-options' });
    case 'humidifier': return haTile(c, { type: c.show_target_humidity_control ? 'target-humidity' : 'humidifier-toggle' });
    case 'update': return haTile(c, { type: 'update-actions' });
    default: return 'other';
  }
};
/* Cards of Home Assistant often found beside Mushroom's, that have their Glasshaus card */
const beside = (c: Any): CardConfig | null => {
  if (!c.entity && c.type !== 'custom:mini-graph-card') return null;
  switch (c.type) {
    case 'weather-forecast': return { type: 'custom:glasshaus-weather-card', entity: c.entity, ...nameOf(c), show_hourly: c.show_forecast !== false && c.forecast_type === 'hourly', show_daily: c.show_forecast !== false && c.forecast_type !== 'hourly', ...actionsOnly(c) };
    case 'media-control': return { type: 'custom:glasshaus-media-card', entity: c.entity, ...nameOf(c) };
    case 'custom:mini-graph-card': {
      const list = (c.entities || [c.entity]).map((e: any) => (typeof e === 'string' ? e : e?.entity)).filter(Boolean);
      return list.length === 1 && domainOf(list[0]) === 'sensor' ? { type: 'custom:glasshaus-graph-card', entity: list[0], ...nameOf(c), ...iconOf(c), ...(c.hours_to_show ? { hours: c.hours_to_show } : {}) } : null;
    }
    default: return null;
  }
};
const actionsOnly = (c: Any): Any => ({ ...(c.tap_action ? { tap_action: c.tap_action } : {}), ...(c.hold_action ? { hold_action: c.hold_action } : {}) });

const doubleTap = (c: Any, page: Page) => { if (['double_tap_action', 'icon_double_tap_action'].some((k) => c[k] && c[k].action !== 'none')) page.report.doubleTaps += 1; };
const keep = (c: Any, reason: Reason, page: Page) => {
  const name = [c.primary, c.name, c.title].map(text).find(Boolean) || c.entity || '';
  page.report.kept.push({ view: page.name, type: shortType(c), name, reason });
};

/* ---------- A list of cards ---------- */
/** Older conditions ({ entity, state }) carry no kind: Home Assistant asks for one on a card */
const conditionsOf = (c: Any): Any[] => [c.conditions || []].flat().map((x: Any) => (x.condition ? x : { condition: 'state', ...x }));
const hidden = (c: Any, more: Any[]): Any[] => [...more, ...(c.visibility || [])];
const withRule = (c: CardConfig, visibility: Any[]): CardConfig => (visibility.length ? { ...c, visibility } : c);
/* A width chosen in numbers stays, unless it is too narrow for a Glasshaus card. A height was made for another card */
const widthOf = (c: Any): Any => { const n = c.grid_options?.columns ?? c.layout_options?.grid_columns * 3; return typeof n === 'number' && n > 0 && n <= 12 ? { grid_options: { columns: n < 4 ? 6 : n } } : {}; };

/** Every card of the list converted, those of the stacks too, as one list. `inPlace`: inside a card that isn't ours, where a title and a stack stay */
const convertCards = (cards: Any[], page: Page, rules: Any[] = [], inPlace = false): CardConfig[] => (cards || []).filter(Boolean).flatMap((c): CardConfig[] => {
  const type = shortType(c), rule = hidden(c, rules);
  if (type === `${PREFIX}chips-card`) return chips(c, page).map((x) => withRule(x, rule));
  if (isMushroom(c)) {
    const r = one(c, page.hass);
    if (r === null) return [];
    if (typeof r === 'string' || (inPlace && r.type === TITLE)) { keep(c, typeof r === 'string' ? r : 'other', page); return [withRule(c, rule)]; }
    page.report.converted += 1;
    doubleTap(c, page);
    return [withRule({ ...r, ...(r.type === TITLE ? {} : widthOf(c)) }, rule)];
  }
  if (!inPlace && BOXES.has(type) && Array.isArray(c.cards)) {
    const inside = convertCards(c.cards, page, rule);
    return c.title ? [{ type: TITLE, title: c.title } as CardConfig, ...inside] : inside;
  }
  if (!inPlace && type === 'conditional' && c.card) return convertCards([c.card], page, [...rule, ...conditionsOf(c)]);
  const known = beside(c);
  if (known) return [withRule({ ...known, ...widthOf(c) }, rule)];
  /* Another card that holds some: they are converted where they are */
  const { view_layout: _, ...own } = c;
  const next: Any = { ...own };
  if (Array.isArray(c.cards)) next.cards = convertCards(c.cards, page, [], true);
  if (c.card?.type) { const inside = convertCards([c.card], page, [], true); if (inside.length === 1) [next.card] = inside; }
  /* Cards written elsewhere (the options of auto-entities…): they stay */
  if (hasMushroom({ ...own, cards: null, card: null })) keep(c, 'other', page);
  return [withRule(next as CardConfig, rule)];
});

/* Several people share one card; one alone keeps a tile */
const together = (cards: CardConfig[]): CardConfig[] => {
  const people = cards.filter((c) => shortType(c) === 'glasshaus-tile-card' && domainOf(c.entity) === 'person' && !c.visibility);
  if (people.length < 2) return cards;
  const all: CardConfig = { type: 'custom:glasshaus-people-card', compact: true, entities: people.map(({ type: _, icon: __, grid_options: ___, ...p }) => p) };
  return cards.flatMap((c) => (c === people[0] ? [all] : people.includes(c) ? [] : [c]));
};
/* A Mushroom card that stays is lower than a tile: they go together, after the others, two by two */
const keptLast = (cards: CardConfig[]): CardConfig[] => {
  const low = cards.filter((c) => isMushroom(c) && shortType(c) !== `${PREFIX}chips-card` && !c.grid_options);
  return [...cards.filter((c) => !low.includes(c)), ...low.map((c, i) => ({ ...c, grid_options: { columns: i === low.length - 1 && low.length % 2 ? 12 : 6 } }))];
};
const grouped = (g: Group) => group(g.heading, keptLast(together(g.cards)));

/* ---------- Titles ---------- */
const toHeading = (c: Any, page: Page): CardConfig => {
  if (c.source && [c.title, c.subtitle].some(isTemplate)) { page.report.converted -= 1; keep(c.source, 'text', page); return withRule(fullWidth(c.source), c.visibility || []); }
  return withRule({ ...title([text(c.title), text(c.subtitle)].filter(Boolean).join(' · ')), ...(c.tap_action ? { tap_action: c.tap_action } : {}) }, c.visibility || []);
};
const isTitle = (c: CardConfig | undefined) => c?.type === TITLE;
const isChips = (c: CardConfig | undefined) => !!c && /^(glasshaus|mushroom)-chips-card$/.test(shortType(c));
/** The title at the top is the page's when another title, or the chips, follow it, when it says the page's name, when it greets, or when it is alone. Otherwise it is the first group's */
const isPageTitle = (list: CardConfig[], view: Any): boolean => {
  const first = list.find((c) => !isChips(c)) as Any;
  if (!isTitle(first)) return false;
  if (isGreeting(first.title) || isGreeting(first.subtitle)) return true;
  if (isTemplate(first.title) || !text(first.title)) return false;
  const next = list[list.indexOf(first) + 1];
  return isTitle(next) || isChips(next) || (!!view.title && plain(String(view.title)) === plain(first.title)) || list.filter(isTitle).length === 1;
};

/* ---------- A page ---------- */
interface House { title: string; home: string }
const convertView = (v: Any, i: number, hass: Hass, house: House, report: Report): Any => {
  if (v.strategy || !hasMushroom([v.cards, v.sections])) return v;
  const page: Page = { hass, name: String(v.title || i + 1), report };
  (v.badges || []).filter(isMushroom).forEach((b: Any) => keep(b, 'other', page));
  /* In a sections view, each section is a group already */
  const sections = (v.sections || []) as Any[];
  const lists = [...(v.cards?.length ? [convertCards(v.cards, page)] : []), ...sections.map((s) => [...(s.title ? [title(s.title)] : []), ...convertCards(s.cards, page, s.visibility || [])])];
  const all = lists.flat();
  const top: CardConfig[] = [];
  const taken = new Set<CardConfig>();
  if (isPageTitle(all, v)) {
    const first = all.find((c) => !isChips(c)) as Any;
    taken.add(first);
    const name = text(first.title) || (i ? text(v.title) : undefined) || house.title, sub = text(first.subtitle);
    top.push(withRule({ type: 'custom:glasshaus-header-card', title: name, ...(sub ? { subtitle: sub } : i ? { subtitle: house.title } : {}), ...(i ? { icon: 'mdi:chevron-left' } : {}), home_path: house.home, ...(first.tap_action ? { tap_action: first.tap_action } : {}) }, first.visibility || []));
  }
  /* The chips at the very top go over the columns */
  const start = all.filter((c) => !taken.has(c));
  for (const c of start) { if (!isChips(c)) break; top.push(c); taken.add(c); }

  /* A title, or Home Assistant's own heading, opens a group */
  const groupsOf = (list: CardConfig[]): Group[] => {
    const out: Group[] = [];
    list.filter((c) => !taken.has(c)).forEach((c) => {
      if (isTitle(c) || c.type === 'heading') out.push({ heading: isTitle(c) ? toHeading(c, page) : c, cards: [] });
      else if (out.length) out[out.length - 1].cards.push(c);
      else out.push({ heading: null, cards: [c] });
    });
    return out;
  };
  const { cards: _c, sections: _s, type: _t, layout: _l, theme: _th, max_columns: columns, dense_section_placement: dense, ...rest } = v;
  if (sections.length) {
    /* A sections view keeps its sections: their width, their background */
    const max = Number(columns) || 4, own = lists.slice(lists.length - sections.length);
    const filled = own.flatMap((list, n) => {
      const { cards: _1, title: _2, visibility: _3, ...section } = sections[n], cards = groupsOf(list).flatMap((g) => grouped(g).cards);
      return cards.length ? [{ type: 'grid', ...section, cards }] : [];
    });
    return { ...rest, type: 'sections', max_columns: max, ...(dense ? { dense_section_placement: true } : {}),
      sections: [...(top.length ? [{ type: 'grid', column_span: max, cards: oneLine(top).map(fullWidth) }] : []), ...filled] };
  }
  /* The page's own groups stay, in their order. Without any, its cards are sorted by theme, as the wizard does */
  const groups = groupsOf(lists.flat());
  if (groups.some((g) => g.heading)) return { ...rest, ...inColumns(oneLine(top), groups.map(grouped)) };
  const cards = groups.flatMap((g) => g.cards), row = cards.filter(isChips);
  return { ...rest, ...inColumns(oneLine([...top, ...row]), byTheme([{ heading: null, cards: keptLast(together(cards.filter((c) => !row.includes(c)))) }], (id) => hass.states[id]?.attributes.device_class)) };
};

/* ---------- The dashboard ---------- */
/** Links from one page to another lead to the new dashboard's pages, wherever they are written */
const moved = <T>(x: T, from: string, to: string): T => {
  if (typeof x === 'string') return (x === from || x.startsWith(`${from}/`) || x.startsWith(`${from}?`) ? to + x.slice(from.length) : x) as T;
  if (Array.isArray(x)) return x.map((y) => moved(y, from, to)) as T;
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, y]) => [k, moved(y, from, to)])) as T;
  return x;
};
export interface Choice { /** The dashboard's address now (Home Assistant's first one: "lovelace") */ from: string; /** Its address once converted */ to: string; title: string }
export const fromMushroom = (config: Dashboard, hass: Hass, choice: Choice): { config: Dashboard; report: Report } => {
  const report: Report = { converted: 0, kept: [], doubleTaps: 0, buttons: 0 };
  const views = config.views || [];
  const house: House = { title: choice.title, home: `/${choice.to}/${views[0]?.path || 0}` };
  return { config: { ...config, views: moved(views.map((v, i) => convertView(v, i, hass, house, report)), `/${choice.from}`, `/${choice.to}`) }, report };
};
/** Something to convert here? A dashboard that builds itself has no cards of its own */
export const fromMushroomReport = (config: Dashboard | null, hass: Hass): Report | null => {
  if (!config || config.strategy || !hasMushroom(config.views)) return null;
  const { report } = fromMushroom(config, hass, { from: 'lovelace', to: 'lovelace', title: '' });
  return report.converted ? report : null;
};
