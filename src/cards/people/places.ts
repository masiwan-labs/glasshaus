import { t } from '../../core/i18n.ts';
import { dcOf, deviceOf, find, onDevice } from '../../core/editor.ts';
import { domainOf } from '../../core/domain.ts';
import type { Hass, HassEntity } from '../../types.ts';
/* ------------------------------------------------------------------ */
/* Where someone is, and the battery of their phone                    */
/* ------------------------------------------------------------------ */
/* Zone icon when the zone has none of its own (Home Assistant gives every zone mdi:map-marker) */
const ZONE_GUESS: [RegExp, string][] = [
  [/work|office|bureau|travail|boulot/i, 'mdi:briefcase-outline'], [/school|[ée]cole|coll[èe]ge|lyc[ée]e|universit/i, 'mdi:school-outline'],
  [/gym|sport|salle/i, 'mdi:dumbbell'], [/shop|store|magasin|courses|supermarch/i, 'mdi:cart-outline'],
];
export interface Place { text: string; icon: string; kind: 'home' | 'zone' | 'away' | 'unknown' }
/** The state of a person: Home, Away, or the zone's own name ("Work"), with its icon */
export const zoneOf = (hass: Hass, s: string): Place => {
  if (s === 'home') return { text: t('Home'), icon: 'mdi:home', kind: 'home' };
  if (s === 'not_home') return { text: t('Away'), icon: 'mdi:map-marker-outline', kind: 'away' };
  if (s === 'unknown' || s === 'unavailable') return { text: t('Unknown'), icon: 'mdi:help', kind: 'unknown' };
  const z = Object.values(hass.states).find((x) => domainOf(x.entity_id) === 'zone' && x.attributes.friendly_name === s);
  const own = z && z.attributes.icon && z.attributes.icon !== 'mdi:map-marker' ? z.attributes.icon : undefined;
  const guess = ZONE_GUESS.find(([re]) => re.test(s));
  return { text: s, icon: own || (guess ? guess[1] : 'mdi:map-marker'), kind: 'zone' };
};
/** The battery sensor of the person's tracker: same device, or the Companion app's sensor.<phone>_battery_level */
export const phoneBattery = (hass: Hass, st: HassEntity | undefined): string | undefined => {
  const sources: string[] = [].concat(st && st.attributes.source || [], st && st.attributes.device_trackers || []);
  for (const src of sources) {
    const dev = deviceOf(hass, src);
    const same = dev ? find(hass, (id) => domainOf(id) === 'sensor' && dcOf(hass, id) === 'battery' && onDevice(hass, dev)(id))[0] : undefined;
    if (same) return same;
    const obj = String(src).split('.')[1];
    const named = [`sensor.${obj}_battery_level`, `sensor.${obj}_battery`].find((id) => hass.states[id]);
    if (named) return named;
  }
  return undefined;
};
