import type { Hass, HassEntity } from '../types.ts';
import { domainOf } from './domain.ts';
/* ------------------------------------------------------------------ */
/* What a request changed in the house, and how to put it back          */
/* ------------------------------------------------------------------ */
type States = Hass['states'];
/** Attributes that a request sets, per kind of device. Everything else (what is playing, the power used) moves by itself. */
const SET: Record<string, string[]> = {
  light: ['brightness', 'rgb_color', 'color_temp_kelvin'], switch: [], input_boolean: [], siren: [], fan: ['percentage', 'preset_mode'],
  humidifier: ['humidity'], cover: ['current_position'], valve: ['current_position'], climate: ['temperature', 'target_temp_low', 'target_temp_high', 'preset_mode'],
  media_player: ['volume_level', 'is_volume_muted'], lock: [], vacuum: [], number: [], input_number: [], select: [], input_select: [],
};
const facts = (st: HassEntity) => JSON.stringify([st.state, ...SET[domainOf(st.entity_id)].map((a) => st.attributes[a] ?? null)]);
const lost = (st: HassEntity) => st.state === 'unavailable' || st.state === 'unknown';

/** Devices that changed since `before`: those the answer names, and those changed in this person's name (a scene, a script).
    A light that someone else turns on at the same moment stays out. */
export const changedSince = (hass: Hass, before: States, named: string[]): string[] => {
  const ours = new Set(named), me = hass.user?.id;
  return Object.values(hass.states).filter((st) => {
    const old = before[st.entity_id];
    return old !== st && !!old && domainOf(st.entity_id) in SET && !lost(st) && !lost(old)
      && (ours.has(st.entity_id) || (!!me && st.context?.user_id === me)) && facts(st) !== facts(old);
  }).map((st) => st.entity_id);
};

const members = (st: HassEntity | undefined): string[] => (Array.isArray(st?.attributes.entity_id) ? st!.attributes.entity_id : []);
/** Without the lamps of a group that is itself in the list */
export const withoutMembers = (hass: Hass, ids: string[]): string[] => {
  const inside = new Set(ids.flatMap((id) => members(hass.states[id])));
  return ids.filter((id) => !inside.has(id));
};

/** The action that gives a device its earlier state back; null when there is none, or when it would unlock a door */
export const undoCall = (old: HassEntity): [string, string, Record<string, unknown>] | null => {
  const id = old.entity_id, d = domainOf(id), a = old.attributes, on = old.state === 'on';
  const call = (service: string, data: Record<string, unknown> = {}): [string, string, Record<string, unknown>] => [d, service, { entity_id: id, ...data }];
  if (d === 'light' && on) {
    const colour = a.color_mode === 'color_temp' ? (a.color_temp_kelvin ? { color_temp_kelvin: a.color_temp_kelvin } : {})
      : a.rgb_color && !['onoff', 'brightness'].includes(a.color_mode) ? { rgb_color: a.rgb_color } : {};
    return call('turn_on', { ...(a.brightness != null ? { brightness: a.brightness } : {}), ...colour });
  }
  if (d === 'fan' && on) return call('turn_on', a.percentage != null ? { percentage: a.percentage } : {});
  if (['light', 'fan', 'switch', 'input_boolean', 'siren'].includes(d)) return call(on ? 'turn_on' : 'turn_off');
  if (d === 'humidifier') return on && a.humidity != null ? call('set_humidity', { humidity: a.humidity }) : call(on ? 'turn_on' : 'turn_off');
  if (d === 'cover' || d === 'valve') {
    /* Feature 4: it can go to a position */
    if (a.current_position != null && (a.supported_features & 4)) return call(`set_${d}_position`, { position: a.current_position });
    return call(`${['open', 'opening'].includes(old.state) ? 'open' : 'close'}_${d}`);
  }
  if (d === 'climate') {
    if (old.state === 'off') return call('set_hvac_mode', { hvac_mode: 'off' });
    const at = a.temperature != null ? { temperature: a.temperature } : a.target_temp_low != null ? { target_temp_low: a.target_temp_low, target_temp_high: a.target_temp_high } : null;
    return at ? call('set_temperature', { ...at, hvac_mode: old.state }) : call('set_hvac_mode', { hvac_mode: old.state });
  }
  if (d === 'media_player') {
    return old.state === 'off' ? call('turn_off') : old.state === 'playing' ? call('media_play') : old.state === 'paused' ? call('media_pause') : null;
  }
  if (d === 'lock') return old.state === 'locked' ? call('lock') : null;
  if (d === 'vacuum') return old.state === 'cleaning' ? call('start') : old.state === 'docked' ? call('return_to_base') : null;
  if (d === 'number' || d === 'input_number') return call('set_value', { value: Number(old.state) });
  if (d === 'select' || d === 'input_select') return call('select_option', { option: old.state });
  return null;
};
/** Everything needed to put these devices back as they were */
export const undoCalls = (before: States, ids: string[], hass: Hass): [string, string, Record<string, unknown>][] => {
  const groups = new Set(ids.filter((id) => members(hass.states[id]).some((m) => ids.includes(m))));
  return ids.filter((id) => !groups.has(id)).flatMap((id) => {
    const old = before[id], now = hass.states[id];
    if (!old || !now) return [];
    const back = undoCall(old);
    /* A media player: its volume too, when that is what changed */
    const volume = domainOf(id) === 'media_player' && old.attributes.volume_level != null && old.attributes.volume_level !== now.attributes.volume_level
      ? [['media_player', 'volume_set', { entity_id: id, volume_level: old.attributes.volume_level }] as [string, string, Record<string, unknown>]] : [];
    return [...(back && !(volume.length && old.state === now.state) ? [back] : []), ...volume];
  });
};
