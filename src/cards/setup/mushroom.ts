import type { CardConfig, Hass } from '../../types.ts';
import { domainOf } from '../../core/domain.ts';
import { shortType } from './arrange.ts';
import { roomIcon } from './generator.ts';
import { actions, actsFine, areaOf, armModes, doubleTap, haTile, iconOf, isKnown, isTemplate, keep, nameOf, startedBy, text, tile, type Any, type Page, type Reason } from './convert-parts.ts';
/* ------------------------------------------------------------------ */
/* What each Mushroom card becomes (convert.ts lays them out)           */
/* ------------------------------------------------------------------ */

/** Is there a Mushroom card anywhere in it? */
export const hasMushroom = (x: unknown): boolean => (JSON.stringify(x) || '').includes('"custom:mushroom-');
export const PREFIX = 'mushroom-';
export const isMushroom = (c: Any): boolean => shortType(c).startsWith(PREFIX);

/* ---------- Templates ---------- */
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
export const isGreeting = (s: unknown) => isTemplate(s) && !entitiesOf(s).some((id) => domainOf(id) !== 'person') && /\buser\b|now\(\)\.hour|now\(\)\.strftime\(\s*['"]%-?H/.test(s as string);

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
  return { ...tile({ ...act, name: name || (value ? second : undefined) }, TOGGLES.has(kind), entity), ...(second && !value ? { label: second } : {}) };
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
export const chips = (c: Any, page: Page): CardConfig[] => {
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
export const TITLE = 'glasshaus-title';
const heading = (c: Any): CardConfig | Reason => {
  if (!isKnown(c.title_tap_action) || !isKnown(c.subtitle_tap_action)) return 'action';
  return { type: TITLE, title: c.title, subtitle: c.subtitle, ...(c.title_tap_action || c.subtitle_tap_action ? { tap_action: c.title_tap_action || c.subtitle_tap_action } : {}), source: c } as CardConfig;
};

/* These kinds act on a tap in Mushroom too */
const TOGGLES = new Set(['light', 'cover', 'fan', 'climate', 'humidifier', 'legacy-template']);
/** null: nothing to show */
export const one = (c: Any, hass: Hass): CardConfig | Reason | null => {
  const kind = shortType(c).slice(PREFIX.length, -'-card'.length);
  if (kind === 'empty') return null;
  if (kind === 'title') return heading(c);
  if (kind === 'template' || kind === 'legacy-template') return template(c, kind, hass);
  if (!c.entity) return 'other';
  if (!actsFine(c)) return 'action';
  switch (kind) {
    case 'light': case 'cover': case 'fan': case 'climate': case 'lock': case 'person': case 'entity': return tile(c, TOGGLES.has(kind));
    case 'media-player': return c.media_controls?.length || c.volume_controls?.length ? { type: 'custom:glasshaus-media-card', entity: c.entity, ...nameOf(c), ...iconOf(c), ...actions(c) } : tile(c, TOGGLES.has(kind));
    /* These cards have a tap of their own: an action chosen by hand needs a tile */
    case 'vacuum': case 'alarm-control-panel': if (c.tap_action || c.hold_action) return tile(c, TOGGLES.has(kind));
      return kind === 'vacuum' ? { type: 'custom:glasshaus-vacuum-card', entity: c.entity, ...nameOf(c), compact: true, show_rooms: false }
        : { type: 'custom:glasshaus-security-card', alarm: c.entity, compact: true, ...armModes(c.states) };
    case 'number': return haTile(c, { type: 'numeric-input', style: c.display_mode === 'buttons' ? 'buttons' : 'slider' });
    case 'select': return haTile(c, { type: 'select-options' });
    case 'humidifier': return haTile(c, { type: c.show_target_humidity_control ? 'target-humidity' : 'humidifier-toggle' });
    case 'update': return haTile(c, { type: 'update-actions' });
    default: return 'other';
  }
};
