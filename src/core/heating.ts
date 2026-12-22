import { domainOf } from './domain.ts';
import type { Hass, HassEntity } from '../types.ts';
/* ------------------------------------------------------------------ */
/* The heating of the house: one mode for every thermostat             */
/* ------------------------------------------------------------------ */
/* Comfort, eco, away: a thermostat that knows the mode (its presets) is simply told so; for the others, a mode is a
   temperature. No screen here: which thermostats, which mode they are in, and which calls put them in another. */

export type HeatMode = 'comfort' | 'eco' | 'away';
export const HEAT_MODES: HeatMode[] = ['comfort', 'eco', 'away'];
export type Temperatures = Partial<Record<HeatMode, number>>;
export interface Thermostat extends Temperatures { entity: string }
/** A call to Home Assistant's climate domain: [service, data] */
export type ClimateCall = [string, Record<string, unknown>];

/* The names thermostats give to each mode, best first */
const NAMES: Record<HeatMode, string[]> = { comfort: ['comfort', 'schedule', 'home', 'none'], eco: ['eco'], away: ['away', 'vacation', 'holiday'] };
/* The thermostat's normal life, without a mode of its own */
const NEUTRAL = ['none', 'schedule', 'home'];
const HEATING_STATES = ['heat', 'auto', 'heat_cool'];

const presetNamed = (st: HassEntity, names: string[]): string | undefined => {
  const presets: string[] = st.attributes.preset_modes || [];
  for (const n of names) { const p = presets.find((x) => String(x).toLowerCase() === n); if (p !== undefined) return p; }
  return undefined;
};
export const isReachable = (st: HassEntity | undefined): st is HassEntity => !!st && !['unavailable', 'unknown'].includes(st.state);
export const isOn = (st: HassEntity | undefined): boolean => isReachable(st) && st.state !== 'off';
/** Can it heat? An air conditioner that only cools is not part of the heating */
const canHeat = (st: HassEntity): boolean => !st.attributes.hvac_modes || st.attributes.hvac_modes.some((m: string) => HEATING_STATES.includes(m));

const shown = (hass: Hass, id: string): boolean => !hass.entities?.[id]?.hidden && !hass.entities?.[id]?.entity_category;

/** The thermostats of the house (not the groups: their members are there) */
export const findThermostats = (hass: Hass): string[] => Object.keys(hass.states)
  .filter((id) => domainOf(id) === 'climate' && shown(hass, id) && canHeat(hass.states[id]) && !Array.isArray(hass.states[id].attributes.entity_id)).sort();

/** Is it heating right now? Without the thermostat's word for it, the temperatures tell */
export const isHeating = (st: HassEntity): boolean => {
  const a = st.attributes;
  if (a.hvac_action) return a.hvac_action === 'heating' || a.hvac_action === 'preheating';
  return st.state === 'heat' && a.temperature != null && a.current_temperature != null && a.current_temperature < a.temperature;
};

/** Temperatures of the modes, for the thermostats that don't know them */
export const defaultTemperatures = (hass: Hass): Record<HeatMode, number> => (hass.config?.unit_system?.temperature === '°F' ? { comfort: 68, eco: 64, away: 61 } : { comfort: 20, eco: 18, away: 16 });

/* What a mode means for a thermostat: a preset, a temperature, or both.
   A temperature chosen for this thermostat wins over its own preset. */
const meaning = (st: HassEntity, mode: HeatMode, own: Temperatures, house: Record<HeatMode, number>): { preset?: string; temperature?: number } => {
  const preset = presetNamed(st, NAMES[mode]);
  const neutral = presetNamed(st, NEUTRAL);
  if (own[mode] !== undefined) return { preset: neutral, temperature: Number(own[mode]) };
  if (preset === undefined) return { preset: neutral, temperature: house[mode] };
  /* "None" or "home" only say that no other mode is on: the temperature has to be said too */
  return NEUTRAL.includes(preset.toLowerCase()) && preset.toLowerCase() !== 'schedule' ? { preset, temperature: house[mode] } : { preset };
};
const within = (st: HassEntity, v: number): number => Math.min(st.attributes.max_temp ?? v, Math.max(st.attributes.min_temp ?? v, v));

/** The mode a thermostat is in, if it is one of the three */
export const modeOf = (st: HassEntity | undefined, own: Temperatures, house: Record<HeatMode, number>): HeatMode | undefined => {
  if (!isOn(st)) return undefined;
  const a = st!.attributes;
  const means = HEAT_MODES.map((mode) => ({ mode, ...meaning(st!, mode, own, house) })).filter((m) => m.preset === undefined || m.preset === a.preset_mode);
  /* A mode with its own temperature first: the thermostat may still be in the preset it had before */
  return (means.find((m) => m.temperature !== undefined && (a.temperature ?? a.target_temp_low) === within(st!, m.temperature)) || means.find((m) => m.temperature === undefined))?.mode;
};

/** The state that makes a thermostat heat: the one it had before, or the plainest it knows */
const heatingState = (st: HassEntity, before?: string): string => {
  const modes: string[] = st.attributes.hvac_modes || ['heat'];
  return before && before !== 'off' && modes.includes(before) ? before : HEATING_STATES.find((m) => modes.includes(m)) || modes.find((m) => m !== 'off') || 'heat';
};
export const turnOn = (st: HassEntity | undefined, before?: string): ClimateCall[] => (isReachable(st) && !isOn(st) ? [['set_hvac_mode', { hvac_mode: heatingState(st, before) }]] : []);
export const turnOff = (st: HassEntity | undefined): ClimateCall[] => {
  if (!isOn(st)) return [];
  return !st!.attributes.hvac_modes || st!.attributes.hvac_modes.includes('off') ? [['set_hvac_mode', { hvac_mode: 'off' }]] : [['turn_off', {}]];
};

/** The calls, in order, that put a thermostat in a mode (it is turned on first if it was off) */
export const callsFor = (st: HassEntity | undefined, mode: HeatMode, own: Temperatures, house: Record<HeatMode, number>, before?: string): ClimateCall[] => {
  if (!isReachable(st)) return [];
  const a = st.attributes;
  const out = turnOn(st, before);
  const state = out.length ? String(out[0][1].hvac_mode) : st.state;
  const { preset, temperature } = meaning(st, mode, own, house);
  /* Already in its preset: asked again, for a thermostat whose temperature was changed by hand since */
  if (preset !== undefined && (preset !== a.preset_mode || temperature === undefined)) out.push(['set_preset_mode', { preset_mode: preset }]);
  /* Cooling or drying: a heating temperature would make it cool harder */
  if (temperature === undefined || !HEATING_STATES.includes(state)) return out;
  const v = within(st, temperature);
  /* Between two temperatures (heat_cool): the low one is the heating's */
  if (state === 'heat_cool' && a.target_temp_high != null) out.push(['set_temperature', { target_temp_low: v, target_temp_high: Math.max(a.target_temp_high, v + 1) }]);
  else out.push(['set_temperature', { temperature: v }]);
  return out;
};
