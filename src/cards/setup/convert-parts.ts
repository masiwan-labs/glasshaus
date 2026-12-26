import type { ActionConfig, CardConfig, Hass } from '../../types.ts';
import { domainOf } from '../../core/domain.ts';
import { shortType } from './arrange.ts';
import { stripAccents } from './generator.ts';
/* ------------------------------------------------------------------ */
/* What the conversions share (mushroom.ts, standard.ts, convert.ts)    */
/* ------------------------------------------------------------------ */

export type Reason = 'text' | 'action' | 'other';
export interface Kept { view: string; type: string; name: string; reason: Reason }
export interface Report {
  /** Cards that became Glasshaus cards (or Home Assistant's own, for a number, a list or an update) */
  converted: number;
  /** Cards left as they are although their kind has a Glasshaus card, and why */
  kept: Kept[];
  /** Double taps, and buttons that Home Assistant already has (menu, back): left out */
  doubleTaps: number;
  buttons: number;
  /** Switches at the top of a list, that turned it all on or off: left out */
  switches: number;
}

export type Any = Record<string, any>;
export interface Page { hass: Hass; name: string; report: Report }

/* ---------- Templates ---------- */
/* Glasshaus cards show entities, not computed texts. The usual templates only read an entity: that entity is found again */
export const isTemplate = (s: unknown): boolean => typeof s === 'string' && /\{[{%#]/.test(s);
export const text = (s: unknown): string | undefined => (typeof s === 'string' && s.trim() && !isTemplate(s) ? s.trim() : undefined);

/* ---------- Actions ---------- */
const KNOWN_ACTIONS = new Set(['toggle', 'more-info', 'navigate', 'url', 'call-service', 'perform-action', 'none']);
/* A pop-up of another extension, the voice assistant: Glasshaus cards would drop them. A confirmation asked first is kept with its action */
export const isKnown = (a: ActionConfig | undefined) => !a || KNOWN_ACTIONS.has(a.action || '');
export const actsFine = (c: Any) => isKnown(c.tap_action) && isKnown(c.hold_action);
/* Glasshaus tiles act on a tap where Mushroom opens the details: a door must not unlock because the card changed */
export const ACTS = new Set(['light', 'switch', 'fan', 'input_boolean', 'lock', 'cover', 'scene', 'script', 'button', 'input_button', 'media_player', 'vacuum', 'automation']);
/** `acts`: a tap acted already, before the conversion */
export const actions = (c: Any, acts = false, entity?: string): Any => ({
  ...(c.tap_action ? { tap_action: c.tap_action } : entity && ACTS.has(domainOf(entity)) && !acts ? { tap_action: { action: 'more-info' } } : {}),
  ...(c.hold_action ? { hold_action: c.hold_action } : {}),
});

/* ---------- One card ---------- */
export const nameOf = (c: Any): Any => { const n = text(c.name) ?? text(c.name?.type === 'text' ? c.name.text : undefined); return n ? { name: n } : {}; };
export const iconOf = (c: Any): Any => (text(c.icon) ? { icon: text(c.icon) } : {});
export const tile = (c: Any, acts: boolean, entity: string = c.entity): CardConfig => ({ type: 'custom:glasshaus-tile-card', entity, ...nameOf(c), ...iconOf(c), ...actions(c, acts, entity) });
/* Home Assistant's own tile, for what Glasshaus has no controls for: it takes the glass of the theme too */
export const haTile = (c: Any, ...features: Any[]): CardConfig => ({ type: 'tile', entity: c.entity, ...(c.name ? { name: c.name } : {}), ...iconOf(c), ...(features.length ? { features } : {}),
  ...(c.tap_action ? { tap_action: c.tap_action } : {}), ...(c.hold_action ? { hold_action: c.hold_action } : {}) });

/* The modes chosen on the card; without a choice, those of the alarm */
export const armModes = (states?: string[]): Any => { const modes = (states || []).map((s) => String(s).replace(/^arm(ed)?_/, '')).filter((m) => ['home', 'night', 'away', 'vacation'].includes(m)); return modes.length ? { modes } : {}; };
export const plain = (s: string) => stripAccents(s).toLowerCase().trim();
export const areaOf = (hass: Hass, name: string, id?: string): string | undefined => (id && hass.areas?.[id] ? id : Object.values(hass.areas || {}).find((a) => plain(a.name) === plain(name))?.area_id);
/* What a button without an entity starts, when it is one script or one scene */
export const startedBy = (a: ActionConfig | undefined): string | undefined => {
  const service = a?.perform_action || a?.service || '';
  if (/^script\.(?!turn_on|turn_off|toggle|reload)/.test(service)) return service;
  const target = [a?.target?.entity_id, a?.data?.entity_id, a?.service_data?.entity_id].flat().filter(Boolean);
  return /^(script|scene)\.turn_on$/.test(service) && target.length === 1 ? target[0] : undefined;
};

export const doubleTap = (c: Any, page: Page) => { if (['double_tap_action', 'icon_double_tap_action'].some((k) => c[k] && c[k].action !== 'none')) page.report.doubleTaps += 1; };
export const keep = (c: Any, reason: Reason, page: Page) => {
  const name = [c.primary, c.name, c.title].map(text).find(Boolean) || c.entity || '';
  page.report.kept.push({ view: page.name, type: shortType(c), name, reason });
};
