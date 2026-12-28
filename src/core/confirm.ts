import { ask, type Question } from '../details/confirm.ts';
import { since } from '../details/history.ts';
import type { ActionConfig, Hass, HassEntity } from '../types.ts';
import { domainOf } from './domain.ts';
import { t } from './i18n.ts';
import { houseSettings } from './settings.ts';
import { defaultIcon, isActive, stateLabel } from './utils.ts';
/* ------------------------------------------------------------------ */
/* Sensitive actions: a question comes first                           */
/* ------------------------------------------------------------------ */
/* What opens the home: unlocking a door, opening a garage or a gate, turning the alarm off. Closing and locking are never
   asked. The house can turn it off in the Glasshaus panel (HouseSettings.confirm). Any other action asks too when its
   configuration says so, with Home Assistant's own option: `confirmation: true`, or a text; `confirmation: false` never asks. */

export type Call = [domain: string, service: string, data: Record<string, any>];
export interface Risk { kind: 'unlock' | 'open' | 'disarm'; ids: string[] }

const ENTRANCES = new Set(['garage', 'gate', 'door']);
const list = (v: unknown): string[] => (Array.isArray(v) ? v : v == null ? [] : String(v).split(',')).map((x) => String(x).trim());

/** The entities an action aims at: named, or through their device, area, floor or label */
const targets = (hass: Hass, data: Record<string, any>): string[] => {
  const named = list(data.entity_id), [devices, areas, floors, labels] = ['device_id', 'area_id', 'floor_id', 'label_id'].map((k) => list(data[k]));
  if (named.includes('all')) return Object.keys(hass.states);
  if (!devices.length && !areas.length && !floors.length && !labels.length) return named;
  return [...new Set([...named, ...Object.keys(hass.states).filter((id) => {
    const entry: any = hass.entities?.[id]; if (!entry) return false;
    const device: any = hass.devices?.[entry.device_id], area: any = hass.areas?.[entry.area_id || device?.area_id];
    return devices.includes(entry.device_id) || areas.includes(area?.area_id) || floors.includes(area?.floor_id)
      || [entry, device, area].some((x) => (x?.labels || []).some((l: string) => labels.includes(l)));
  })])];
};

/** What this action would open in the home, or null */
export const riskOf = (hass: Hass, [domain, service, data]: Call): Risk | null => {
  if (domain === 'lock' && (service === 'unlock' || service === 'open')) return { kind: service, ids: targets(hass, data).filter((id) => domainOf(id) === 'lock') };
  if (domain === 'alarm_control_panel' && service === 'alarm_disarm') return { kind: 'disarm', ids: targets(hass, data).filter((id) => domainOf(id) === domain) };
  const opens = (st: HassEntity): boolean => {
    if (service === 'open_cover' || (domain === 'homeassistant' && service === 'turn_on')) return true;
    /* One that is moving stops */
    if (service === 'toggle') return !['open', 'opening', 'closing'].includes(st.state);
    return service === 'set_cover_position' && Number(data.position) > (st.attributes.current_position ?? 0);
  };
  if (domain !== 'cover' && domain !== 'homeassistant') return null;
  const ids = targets(hass, data).filter((id) => { const st = hass.states[id]; return !!st && domainOf(id) === 'cover' && ENTRANCES.has(st.attributes.device_class) && opens(st); });
  return ids.length ? { kind: 'open', ids } : null;
};

const nameOf = (hass: Hass, id: string): string => hass.states[id]?.attributes.friendly_name || id;
/** "Closed · 2 h ago" */
const stateLine = (hass: Hass, ids: string[]): string => {
  const st = ids.length === 1 ? hass.states[ids[0]] : undefined;
  return st ? [stateLabel(hass, st), st.last_changed ? since(st.last_changed) : ''].filter(Boolean).join(' · ') : '';
};
const riskQuestion = (hass: Hass, { kind, ids }: Risk): Question => {
  const name = ids.map((id) => nameOf(hass, id)).join(', '), text = stateLine(hass, ids);
  if (kind === 'disarm') return { title: t('Turn the alarm off?'), text, icon: 'mdi:shield-off-outline', yes: t('alarm|Turn off') };
  if (kind === 'unlock') return { title: name ? t('Unlock {name}?', { name }) : t('Unlock the door?'), text, icon: 'mdi:lock-open-variant', yes: t('Unlock') };
  return { title: name ? t('Open {name}?', { name }) : t('Open the door?'), text, icon: domainOf(ids[0]) === 'cover' ? 'mdi:garage-open' : 'mdi:door-open', yes: t('voice|Open') };
};

/** Runs a Home Assistant action, once confirmed if it opens the home. Gives back false when the answer was no */
export const safeCall = (hass: Hass, call: Call, asked = false): Promise<unknown> => {
  const risk = !asked && houseSettings().confirm ? riskOf(hass, call) : null;
  const run = () => Promise.resolve(hass.callService(...call));
  return risk ? ask(riskQuestion(hass, risk)).then((yes) => (yes ? run() : false)) : run();
};

/** Did an action change nothing? The person answered no, or Home Assistant refused it (it shows the reason itself) */
export const refused = (sent: unknown): Promise<boolean> => Promise.resolve(sent).then((done) => done === false, () => true);

/** Home Assistant's `confirmation` option of an action: true, false, or its texts and the people who are not asked */
type Confirmation = boolean | { title?: string; text?: string; confirm_text?: string; dismiss_text?: string; exemptions?: { user: string }[] } | null | undefined;
/** Must this action be confirmed? 'auto': only if it opens the home */
export const confirmMode = (hass: Hass, c: Confirmation): 'ask' | 'never' | 'auto' => {
  if (c === undefined || c === null) return 'auto';
  if (c === false) return 'never';
  return typeof c === 'object' && c.exemptions?.some((x) => x.user === hass.user?.id) ? 'never' : 'ask';
};
/** Asks the question of an action's `confirmation` option. `call`: what the action would run, if it runs something */
export const askAction = (hass: Hass, a: ActionConfig, entityId: string | undefined, call: Call | null): Promise<boolean> => {
  const own = typeof a.confirmation === 'object' ? a.confirmation : {};
  const risk = call && riskOf(hass, call), st = hass.states[entityId || ''], name = entityId ? nameOf(hass, entityId) : '';
  const runs = ['scene', 'script', 'button', 'input_button'].includes(domainOf(entityId));
  const q: Question = risk ? riskQuestion(hass, risk)
    : a.action === 'toggle' && st && runs ? { title: t('Run {name}?', { name }), icon: defaultIcon(st), yes: t('Run') }
      : a.action === 'toggle' && st && ['light', 'switch', 'fan', 'input_boolean', 'automation'].includes(domainOf(entityId))
        ? { title: t(isActive(st) ? 'Turn off {name}?' : 'Turn on {name}?', { name }), icon: defaultIcon(st), yes: t(isActive(st) ? 'Turn off' : 'Turn on') }
        : { title: t('Are you sure?'), text: name, icon: st ? defaultIcon(st) : 'mdi:help-circle-outline', yes: t('Confirm') };
  return ask({ ...q, title: own.title || q.title, text: own.text || q.text, yes: own.confirm_text || q.yes, no: own.dismiss_text });
};
