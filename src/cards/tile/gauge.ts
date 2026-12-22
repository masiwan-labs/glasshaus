import { html, svg, type TemplateResult } from 'lit';
import { deviceOf } from '../../core/editor.ts';
import { domainOf } from '../../core/utils.ts';
import { watts } from '../energy-flow/energy-flow.ts';
import type { CardConfig, Hass, HassEntity } from '../../types.ts';
/* ------------------------------------------------------------------ */
/* Gauges behind a sensor's tile                                       */
/* ------------------------------------------------------------------ */
/* The level drawn on the glass itself, under the text: humidity as rippling water, a battery that fills up,
   solar production as a sun that turns faster the more it gives. Colours come from the theme.
   Only transforms are animated (no repaint, light enough for an old tablet), and the shared rules apply:
   still when animations are off, paused off screen. The level always shows, animated or not. */
export type GaugeKind = 'water' | 'battery' | 'sun';
/** level: 0 to 100 */
export interface Gauge { kind: GaugeKind; level: number; charging?: boolean }

const KINDS: GaugeKind[] = ['water', 'battery', 'sun'];
/** Production of a sun at full strength when `gauge_max` is not set (W) */
const FULL_SUN = 3000;
/** Under this level a battery is low (same as the Alerts card) */
const LOW = 20;
const SOLAR = /(^|[^a-z])(solar|solaire|pv|photovolta\w*)([^a-z]|$)/i;

/** The gauge that suits a sensor by itself, from its device class (and its name for solar power) */
const gaugeFor = (st: HassEntity): GaugeKind | null => {
  const { device_class: dc, unit_of_measurement: unit, friendly_name: name } = st.attributes;
  if (domainOf(st.entity_id) !== 'sensor') return null;
  if (unit === '%' && (dc === 'humidity' || dc === 'moisture')) return 'water';
  if (unit === '%' && dc === 'battery') return 'battery';
  if (dc === 'power' && SOLAR.test(`${st.entity_id.split('.')[1]} ${name || ''}`)) return 'sun';
  return null;
};

/* The entity that says whether a battery is charging: on the same device, a "battery charging" binary sensor
   or the phone app's battery state. Looked up once per registry, not on every render. */
const chargers = new WeakMap<object, Map<string, string>>();
export const chargerOf = (hass: Hass | undefined, id: string): string | undefined => {
  if (!hass?.entities || hass.states[id]?.attributes.device_class !== 'battery') return undefined;
  let byDevice = chargers.get(hass.entities);
  if (!byDevice) {
    byDevice = new Map();
    for (const x of Object.keys(hass.entities)) {
      const dev = deviceOf(hass, x);
      if (dev && (hass.states[x]?.attributes.device_class === 'battery_charging' || /^sensor\..*_battery_state$/.test(x))) byDevice.set(dev, x);
    }
    chargers.set(hass.entities, byDevice);
  }
  return byDevice.get(deviceOf(hass, id) || '');
};

export const gaugeOf = (hass: Hass, st: HassEntity, c: CardConfig): Gauge | null => {
  if (c.gauge === 'none') return null;
  const kind = KINDS.includes(c.gauge) ? (c.gauge as GaugeKind) : gaugeFor(st);
  if (!kind || !st.state.trim()) return null;
  const value = kind === 'sun' ? watts(hass, st.entity_id) : Number(st.state);
  if (value == null || !Number.isFinite(value)) return null;
  const max = Number(c.gauge_max) > 0 ? Number(c.gauge_max) : kind === 'sun' ? FULL_SUN : 100;
  const level = Math.max(0, Math.min(100, (value / max) * 100));
  if (kind !== 'battery') return { kind, level };
  const charger = hass.states[chargerOf(hass, st.entity_id) || ''];
  return { kind, level, charging: !!charger && ['on', 'charging'].includes(charger.state.toLowerCase()) };
};

/** Colour of the round icon that goes with the gauge */
export const gaugeIcon = (g: Gauge): string => (g.kind === 'water' ? 'cool' : g.kind === 'battery' ? (g.level <= LOW ? 'heat' : 'ok') : g.level > 0 ? 'on' : '');

export const GAUGE_CSS = `
  .gauge{position:absolute;inset:0;pointer-events:none;overflow:hidden;border-radius:inherit}
  .gauge svg{position:absolute;display:block}
  .water{opacity:.78;transition:transform 1.2s cubic-bezier(.3,.7,.3,1);position:absolute;inset:0}
  .water svg{left:0;top:-6px;width:200%;height:320px;fill:var(--_cool)}
  .water .w1{animation:gh-wave 16s linear infinite}
  .water .w2{opacity:.55;animation:gh-wave 25s linear infinite reverse}
  .cell{position:absolute;inset:0;overflow:hidden;transform-origin:0 50%;transition:transform 1.2s cubic-bezier(.3,.7,.3,1),background-color .4s;background:var(--_ok)}
  .cell.low{background:var(--_heat)}
  .cell i{position:absolute;inset:0;transform:translateX(-100%);background:linear-gradient(90deg,transparent,var(--_ok),transparent);animation:gh-charge 4.5s ease-in-out infinite}
  .sun{position:absolute;right:-46px;top:-46px;width:168px;height:168px;color:var(--_on);transition:opacity 1.2s ease,transform 1.2s cubic-bezier(.3,.7,.3,1)}
  .sun::before{content:'';position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle,var(--_warm),transparent 70%)}
  .sun svg{inset:0;width:100%;height:100%}
  .sun .rays{animation:gh-spin 60s linear infinite}
  @keyframes gh-wave{to{transform:translateX(-50%)}}
  @keyframes gh-charge{60%,100%{transform:translateX(100%)}}`;

/* Two waves over one tile's width; the drawing is two tiles wide and slides by exactly one, so the loop has no seam.
   Its height is fixed (320 px, more than the tallest tile): the ripple keeps its height whatever the tile's. */
const wave = (dip: number) => `M0 6${[0, 1, 2, 3].map((i) => `Q${i * 100 + 25} ${6 - dip} ${i * 100 + 50} 6T${i * 100 + 100} 6`).join('')}V320H0Z`;
const waves = [['w2', wave(7)], ['w1', wave(9)]].map(([cls, d]) => html`<svg class=${cls} viewBox="0 0 400 320" preserveAspectRatio="none">${svg`<path d=${d}/>`}</svg>`);
const RAYS = Array.from({ length: 12 }, (_, i) => i * 30);

export const drawGauge = (g: Gauge): TemplateResult => {
  if (g.kind === 'water') return html`<div class="gauge" aria-hidden="true"><div class="water" style="transform:translateY(${100 - g.level}%)">${waves}</div></div>`;
  if (g.kind === 'battery') {
    return html`<div class="gauge" aria-hidden="true"><div class="cell ${g.level <= LOW ? 'low' : ''}" style="transform:scaleX(${g.level / 100})">${g.charging ? html`<i></i>` : ''}</div></div>`;
  }
  /* The sun rises with the production, and sets behind the edge of the tile at zero */
  const s = g.level / 100;
  return html`<div class="gauge" aria-hidden="true"><div class="sun" style="opacity:${g.level > 0 ? (0.45 + 0.55 * s).toFixed(2) : 0};transform:scale(${g.level > 0 ? (0.8 + 0.2 * s).toFixed(2) : 0.5})">
    <svg class="rays" viewBox="-95 -95 190 190" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity=".42">${RAYS.map((a) => svg`<line x1="0" y1=${a % 60 ? -52 : -50} x2="0" y2=${a % 60 ? -62 : -70} transform="rotate(${a})"/>`)}</svg>
    <svg viewBox="-95 -95 190 190">${svg`<circle r="36" fill="currentColor" opacity=".34"/>`}</svg></div></div>`;
};

/** The sun turns with the production: from one turn in two minutes to one in 15 seconds.
 *  Changing the speed of the running animation, not its duration: it speeds up without jumping. */
export const sunSpeed = (root: ParentNode, g: Gauge | null) => {
  if (g?.kind !== 'sun') return;
  root.querySelector('.rays')?.getAnimations?.().forEach((a) => a.updatePlaybackRate(g.level > 0 ? 0.5 + (3.5 * g.level) / 100 : 0));
};
