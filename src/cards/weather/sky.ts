import type { Hass } from '../../types.ts';
import type { Moment } from './scenes.ts';
/* ------------------------------------------------------------------ */
/* Day or night, now and in the coming hours (sun.sun)                 */
/* ------------------------------------------------------------------ */
const DAY = 86400e3;
export const isNight = (hass: Hass): boolean => {
  const sun = hass.states['sun.sun'], h = new Date().getHours();
  return sun ? sun.state === 'below_horizon' : h < 7 || h >= 20;
};
/** Dawn and dusk: the sun close to the horizon */
export const momentNow = (hass: Hass): Moment => {
  const a = hass.states['sun.sun']?.attributes || {}, calm = isNight(hass) ? 'night' : 'day';
  if (typeof a.elevation !== 'number' || Math.abs(a.elevation) > 6) return calm;
  return a.rising ? 'dawn' : 'dusk';
};
/** The next sunrise and sunset (ms), if Home Assistant gives them */
export const sunTimes = (hass: Hass): { rise: number; set: number } | null => {
  const a = hass.states['sun.sun']?.attributes || {}, rise = Date.parse(a.next_rising), set = Date.parse(a.next_setting);
  return rise && set ? { rise, set } : null;
};
/** The moment of the day at a time of the coming days: within 40 minutes of the horizon, it is dawn or dusk */
export const momentAt = (hass: Hass, time: number): Moment => {
  const sun = sunTimes(hass), h = new Date(time).getHours();
  if (!sun) return h < 7 || h >= 20 ? 'night' : 'day';
  const near = (at: number) => { const d = (((time - at) % DAY) + DAY) % DAY; return Math.min(d, DAY - d) < 40 * 60e3; };
  if (near(sun.rise)) return 'dawn';
  if (near(sun.set)) return 'dusk';
  const sinceRise = (((time - sun.rise) % DAY) + DAY) % DAY, day = (((sun.set - sun.rise) % DAY) + DAY) % DAY;
  return sinceRise < day ? 'day' : 'night';
};
