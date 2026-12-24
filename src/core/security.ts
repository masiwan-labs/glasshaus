import { OPENING, isDoorbell } from './alerts.ts';
import { domainOf } from './domain.ts';
import { reg, visible } from './editor.ts';
import { defaultIcon, stateLabel } from './utils.ts';
import type { Hass, HassEntity } from '../types.ts';
/* ------------------------------------------------------------------ */
/* Security: the alarm, and the ways into the house                    */
/* ------------------------------------------------------------------ */
export type AlarmMode = 'home' | 'night' | 'away' | 'vacation';
/* What the alarm can do (AlarmControlPanelEntityFeature of Home Assistant), in the order shown */
const FEATURES: [AlarmMode, number][] = [['home', 1], ['night', 4], ['away', 2], ['vacation', 32]];
export const modesOf = (st: HassEntity): AlarmMode[] => FEATURES.filter(([, bit]) => (Number(st.attributes.supported_features) || 0) & bit).map(([m]) => m);
/** A code must be typed: always to disarm when the alarm has one, to arm only if it asks for it */
export const needsCode = (st: HassEntity, mode: string): boolean => !!st.attributes.code_format && (mode === 'disarm' || st.attributes.code_arm_required !== false);

const DOORS = new Set(['garage', 'gate', 'door']);
export const findAlarm = (hass: Hass): string | undefined => Object.keys(hass.states).filter((id) => id.startsWith('alarm_control_panel.') && visible(hass, id)).sort()[0];
/** Every door, window, lock and garage of the house. A garage with its own sensor counts once */
export const findAccess = (hass: Hass, exclude: string[] = []): string[] => {
  const out = Object.values(hass.states).filter((st) => {
    const id = st.entity_id; const d = domainOf(id); const dc = st.attributes.device_class;
    if (exclude.includes(id) || !visible(hass, id)) return false;
    return d === 'lock' || (d === 'cover' && DOORS.has(dc)) || (d === 'binary_sensor' && OPENING.has(dc) && !isDoorbell(id, st.attributes));
  }).map((st) => st.entity_id);
  const covers = new Set(out.filter((id) => id.startsWith('cover.')).map((id) => reg(hass, id).device_id).filter(Boolean));
  const rank = { lock: 0, cover: 1, binary_sensor: 2 } as Record<string, number>;
  return out.filter((id) => domainOf(id) !== 'binary_sensor' || !covers.has(reg(hass, id).device_id))
    .sort((a, b) => rank[domainOf(a)] - rank[domainOf(b)]);
};
export const isLost = (st: HassEntity | undefined): boolean => !st || ['unavailable', 'unknown'].includes(st.state);
export const isSafe = (st: HassEntity | undefined): boolean => !!st && ['off', 'locked', 'closed'].includes(st.state);
export const accessIcon = (st: HassEntity | undefined): string =>
  (st && st.entity_id.startsWith('cover.') && !st.attributes.icon ? (st.state === 'closed' ? 'mdi:garage' : 'mdi:garage-open') : defaultIcon(st));
export const accessText = (hass: Hass, st: HassEntity): string => stateLabel(hass, st);
