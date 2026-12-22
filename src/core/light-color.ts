import { domainOf } from './domain.ts';
import type { Hass, HassEntity } from '../types.ts';
/* ------------------------------------------------------------------ */
/* The colour a light really gives                                     */
/* ------------------------------------------------------------------ */
/* Home Assistant gives rgb_color for a coloured light, and usually for a white one too; otherwise the
   colour comes from its white temperature. A plain on/off lamp gives a warm white. */
export type Rgb = [number, number, number];
/** Light spread on the glass: its colour and how strong it is (0 to 1) */
export interface Glow { rgb: Rgb; level: number }

const WARM: Rgb = [255, 190, 110];

/** Colour of a white light, from its temperature (approximation of a black body, 1000 to 12000 K) */
export const kelvinToRgb = (kelvin: number): Rgb => {
  const k = Math.min(12000, Math.max(1000, kelvin)) / 100;
  const to = (v: number) => Math.round(Math.min(255, Math.max(0, v)));
  return [
    to(k <= 66 ? 255 : 329.7 * (k - 60) ** -0.1332),
    to(k <= 66 ? 99.47 * Math.log(k) - 161.12 : 288.12 * (k - 60) ** -0.0755),
    to(k >= 66 ? 255 : k <= 19 ? 0 : 138.52 * Math.log(k - 10) - 305.04),
  ];
};

/** Colour of a light that is on, at full strength (its brightness is apart); null when it is off */
export const lightColor = (st: HassEntity | undefined): Rgb | null => {
  if (!st || st.state !== 'on') return null;
  const a = st.attributes;
  const raw: unknown = a.rgb_color;
  const rgb = Array.isArray(raw) && raw.length === 3 && raw.every((v) => Number.isFinite(Number(v))) ? (raw.map(Number) as Rgb)
    : a.color_temp_kelvin ? kelvinToRgb(Number(a.color_temp_kelvin)) : WARM;
  const max = Math.max(...rgb);
  /* A little more vivid than the lamp says: seen through the glass, a pale colour would look grey */
  return max > 0 ? (rgb.map((v) => Math.max(0, Math.round(255 - (255 - (v * 255) / max) * 1.35))) as Rgb) : WARM;
};

const distance = (a: Rgb, b: Rgb) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** What a group of lights spreads: up to `max` distinct colours, the strongest first. Lights of nearly the
 *  same colour count as one; a violet strip and a warm lamp stay two (mixed, they would turn grey). */
export const glowOf = (hass: Hass, ids: string[], max = 3): Glow[] => {
  const groups: { rgb: Rgb; weight: number; level: number }[] = [];
  for (const id of new Set(ids)) {
    const st = domainOf(id) === 'light' ? hass.states[id] : undefined;
    const rgb = lightColor(st);
    if (!rgb) continue;
    const b = st!.attributes.brightness;
    const level = b == null ? 1 : Math.min(1, Math.max(0, Number(b) / 255));
    const w = Math.max(level, 0.05);
    const g = groups.find((x) => distance(x.rgb, rgb) < 60);
    if (!g) { groups.push({ rgb, weight: w, level }); continue; }
    g.rgb = g.rgb.map((v, i) => Math.round((v * g.weight + rgb[i] * w) / (g.weight + w))) as Rgb;
    g.weight += w;
    g.level = Math.max(g.level, level);
  }
  return groups.sort((a, b) => b.weight - a.weight).slice(0, max).map(({ rgb, level }) => ({ rgb, level }));
};
