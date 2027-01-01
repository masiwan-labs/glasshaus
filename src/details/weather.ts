import { html, nothing, svg, type TemplateResult } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { clockText, num, weatherText } from '../core/utils.ts';
import { hourText, locale, pct, t } from '../core/i18n.ts';
import { reading } from '../core/lit.ts';
import { dayText, sameDay } from '../cards/calendar/events.ts';
import { heightAt, path, type Dot } from '../cards/graph/curve.ts';
import { weatherDrawing } from '../cards/weather/icons.ts';
import { SCENES, SCENE_CSS, sceneArt, type Moment, type Scene } from '../cards/weather/scenes.ts';
import { momentAt, momentNow, sunTimes } from '../cards/weather/sky.ts';
import type { CardConfig, HassEntity } from '../types.ts';
import type { Draw } from './parts.ts';
import type { GlassPopup } from './popup.ts';
/* ------------------------------------------------------------------ */
/* The weather: a day that scrolls                                     */
/* ------------------------------------------------------------------ */
/* One hour is chosen, always whole: the glass bead on the curve, the strip hour by hour and the sky above show the same one.
   Weather services don't all give the same facts (chance of rain or millimetres, wind, "feels like"…): what is missing isn't shown. */
const HOUR = 3600e3;
interface Hour { at: number; cond: string; moment: Moment; temp: number; feels?: number; chance?: number; mm?: number; wind?: number; from?: number }
const value = (x: unknown): number | undefined => (x == null || x === '' || !Number.isFinite(Number(x)) ? undefined : Number(x));
const bearing = (x: unknown): number | undefined => value(x) ?? (typeof x === 'string' ? [value(['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'].indexOf(x))].filter((i) => i! >= 0).map((i) => i! * 22.5)[0] : undefined);

/** Now, then each hour given for the next 24 */
const hoursOf = (p: GlassPopup, st: HassEntity): Hour[] => {
  const a = st.attributes, now = Date.now(), fc: any[] = p._fc.hourly || [];
  const read = (f: any, at: number, moment: Moment): Hour => ({
    at, moment, cond: moment === 'night' && f.condition === 'sunny' ? 'clear-night' : f.condition, temp: Number(f.temperature), feels: value(f.apparent_temperature),
    chance: value(f.precipitation_probability), mm: value(f.precipitation), wind: value(f.wind_speed), from: bearing(f.wind_bearing),
  });
  /* The current hour may still be in the forecast: its rain is the one of now */
  const current = fc.find((f) => { const at = Date.parse(f.datetime); return at <= now && at > now - HOUR; }) || {};
  const first = read({ ...current, ...Object.fromEntries(Object.entries(a).filter(([, v]) => v != null)), condition: st.state }, now, momentNow(p._hass));
  const next = fc.map((f) => ({ f, at: Date.parse(f.datetime) })).filter(({ f, at }) => at > now && at <= now + 24.5 * HOUR && value(f.temperature) !== undefined).slice(0, 24);
  return [first, ...next.map(({ f, at }) => read(f, at, momentAt(p._hass, at)))];
};

let drawn = ['', ''];
/** The sky of the card that opened the window: its drawing, or its own photos */
const sky = (p: GlassPopup, h: Hour): unknown => {
  const c = (p._node as { _config?: CardConfig } | null)?._config, own = c?.entity === p._shown ? c : undefined;
  const img = own?.images && (own.images[h.moment === 'night' ? `${h.cond}-night` : h.cond] || own.images[h.cond] || own.images.default);
  if (img) return html`<img class="art" src=${img} alt="">`;
  const scene: Scene = SCENES.includes(own?.scene) ? own!.scene : 'sky', key = `${scene}|${h.cond}|${h.moment}`;
  if (drawn[0] !== key) drawn = [key, sceneArt(scene, h.cond, h.moment)];
  return unsafeHTML(drawn[1]);
};

const arrow = (from: number): TemplateResult => html`<svg width="12" height="12" viewBox="0 0 14 14" style="transform:rotate(${from + 180}deg)" aria-hidden="true">${svg`<path d="M7 1L11.500 12.500L7 10L2.500 12.500Z" fill="currentColor"/>`}</svg>`;
const rainText = (h: { chance?: number; mm?: number }, unit: string): string => (h.chance !== undefined ? (h.chance >= 1 ? pct(Math.round(h.chance)) : '') : h.mm && h.mm >= 0.1 ? `${num(h.mm, 1)} ${unit}` : '');

const go = (p: GlassPopup, i: number, last: number, from: 'curve' | 'tap' | 'strip') => {
  const to = Math.max(0, Math.min(last, i));
  if (to === (p._ui.hour || 0) && from !== 'tap') return;
  p._ui.hour = to; p._ui.from = from;
  if (from !== 'strip') p._ui.mine = true; // the strip follows: its own scrolling doesn't choose an hour
  p._refresh();
};

export const weatherWindow: Draw = (p, st) => {
  const a = st.attributes, H = hoursOf(p, st), last = H.length - 1, i = Math.min(p._ui.hour || 0, last), h = H[i], daily = (p._fc.daily || []).slice(0, 7);
  const rainUnit = a.precipitation_unit || 'mm', windUnit = a.wind_speed_unit || 'km/h', sun = sunTimes(p._hass);
  const words = weatherText(h.cond), rain = rainText(h, rainUnit);
  const wet = h.chance !== undefined ? (h.chance >= 30 ? t('{weather}, {chance} chance of rain', { weather: words, chance: rain }) : words) : rain ? `${words}, ${rain}` : words;
  const more = [h.feels !== undefined ? t('feels like {temp}°', { temp: num(h.feels, 0) }) : '', h.wind !== undefined ? t('wind {speed}', { speed: `${num(h.wind, 0)} ${windUnit}` }) : '',
    h.feels === undefined && i === 0 && a.humidity != null ? t('humidity {value}', { value: pct(num(a.humidity, 0)) }) : ''].filter(Boolean).join(', ');
  return {
    cls: 'weather', sub: i ? `${dayText(new Date(h.at), new Date())}, ${hourText(h.at)}` : t('weather|Now'),
    behind: html`<div class="sky">${sky(p, h)}</div>`,
    body: html`<div class="hero"><div class="huge">${num(h.temp, 0)}°</div><div class="say">${wet}</div>${more ? html`<div class="soft">${more.charAt(0).toUpperCase() + more.slice(1)}</div>` : ''}</div>
      ${last > 1 ? html`${curveOf(p, H, i)}<h4>${t('Hour by hour')}</h4>${strip(p, H, i, rainUnit)}` : p._fc.hourly ? '' : html`<div class="wait"></div>`}
      ${daily.length ? html`<h4>${t('Next days')}</h4>${days(daily, rainUnit)}` : ''}`,
    foot: sun ? t('Sun from {from} to {to}', { from: clockText(sun.rise), to: clockText(sun.set) }) : undefined,
  };
};

const TOP = 12, LOW = 74; // where the curve passes, in % of its height: the rain is drawn below
const curveOf = (p: GlassPopup, H: Hour[], i: number): TemplateResult => {
  const last = H.length - 1, x = (k: number) => (k / last) * 100, temps = H.map((h) => h.temp), lo = Math.min(...temps), hi = Math.max(...temps);
  const dots = H.map((h, k): Dot => [x(k), hi === lo ? 44 : LOW - ((h.temp - lo) / (hi - lo)) * (LOW - TOP)]);
  const chance = H.some((h) => h.chance !== undefined), heavy = Math.max(2, ...H.map((h) => h.mm || 0));
  const wet = (h: Hour) => (chance ? (h.chance || 0) / 100 : (h.mm || 0) / heavy);
  /* The night: a soft band between dusk and dawn */
  const dark = H.map((h) => (h.moment === 'night' ? 1 : h.moment === 'day' ? 0 : 0.5));
  const night = `linear-gradient(90deg,${dark.map((d, k) => `rgba(70,90,190,${d * 0.3}) ${x(k).toFixed(1)}%`).join(',')})`;
  const marks = [0, 0.25, 0.5, 0.75, 1].map((f) => H[Math.round(f * last)]);
  return html`<div class="curve day" data-k="hour" role="slider" tabindex="0" aria-label=${t('Hour')} aria-valuemin="0" aria-valuemax=${last} aria-valuenow=${i} aria-valuetext=${i ? hourText(H[i].at) : t('weather|Now')}
      ${reading({ at: (f) => go(p, Math.round(f * last), last, 'curve'), step: (by) => go(p, (p._ui.hour || 0) + by, last, 'curve') })}>
      <div class="night" style="background:${night}"></div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${H.map((h, k) => (wet(h) >= 0.05 ? svg`<rect x=${x(k) - 1.4} y=${100 - wet(h) * 22} width="2.8" height=${wet(h) * 22} rx=".7" fill="#5aaef5"/>` : nothing))}
        ${svg`<path d=${path(dots)} fill="none" stroke="var(--_text)" stroke-width="2.5" vector-effect="non-scaling-stroke"/>`}</svg>
      <i class="bead" style="left:${x(i)}%;top:${heightAt(dots, x(i))}%"></i></div>
    <div class="axis">${marks.map((m, k) => html`<span>${k ? hourText(m.at) : t('Now')}</span>`)}</div>`;
};

/* The strip scrolls by finger, wheel or mouse; the hour in the middle is the chosen one */
const nearest = (el: HTMLElement): number => {
  const mid = el.scrollLeft + el.clientWidth / 2, b = [...el.querySelectorAll('button')];
  return b.reduce((best, x, k) => (Math.abs(x.offsetLeft + x.offsetWidth / 2 - mid) < Math.abs(b[best].offsetLeft + b[best].offsetWidth / 2 - mid) ? k : best), 0);
};
const strip = (p: GlassPopup, H: Hour[], i: number, unit: string): TemplateResult => {
  const last = H.length - 1, rain = H.some((h) => rainText(h, unit)), wind = H.some((h) => h.wind !== undefined), ui = p._ui;
  const free = () => { ui.mine = false; };
  const down = (e: PointerEvent) => { free(); if (e.pointerType === 'mouse') ui.pull = { x: e.clientX, left: (e.currentTarget as HTMLElement).scrollLeft, moved: false }; };
  const move = (e: PointerEvent) => {
    const g = ui.pull, el = e.currentTarget as HTMLElement;
    if (!g) return;
    if (!g.moved && Math.abs(e.clientX - g.x) > 4) { g.moved = true; el.setPointerCapture(e.pointerId); el.classList.add('pulled'); }
    if (g.moved) el.scrollLeft = g.left - (e.clientX - g.x);
  };
  const up = (e: PointerEvent) => { const g = ui.pull; ui.pull = null; if (g?.moved) { ui.pulledAt = performance.now(); (e.currentTarget as HTMLElement).classList.remove('pulled'); ui.placed = ''; p._ui.from = 'tap'; ui.mine = true; p._refresh(); } };
  return html`<div class="hours" @scroll=${(e: Event) => { if (!ui.mine) go(p, nearest(e.currentTarget as HTMLElement), last, 'strip'); }} @touchstart=${{ handleEvent: free, passive: true }} @wheel=${{ handleEvent: free, passive: true }}
      @pointerdown=${down} @pointermove=${move} @pointerup=${up} @pointercancel=${up}>
    ${H.map((h, k) => html`<button class=${k === i ? 'on' : ''} data-hour=${k} aria-pressed=${String(k === i)} @click=${() => { if (performance.now() - (ui.pulledAt || 0) > 100) go(p, k, last, 'tap'); }}>
      <span class="m">${k ? hourText(h.at) : t('Now')}</span>${unsafeHTML(weatherDrawing(h.cond, h.moment === 'night'))}<b>${num(h.temp, 0)}°</b>
      ${rain ? html`<span class="rn">${rainText(h, unit)}</span>` : ''}${wind ? html`<span class="wd">${h.from !== undefined ? arrow(h.from) : ''}${h.wind !== undefined ? num(h.wind, 0) : ''}</span>` : ''}</button>`)}</div>`;
};
/** After each drawing: the chosen hour in the middle of the strip */
export const centreHour = (p: GlassPopup) => {
  const el = p.renderRoot.querySelector<HTMLElement>('.hours'), b = el?.querySelector<HTMLElement>('.on');
  if (!el || !b) return;
  const key = `${b.dataset.hour}|${el.childElementCount}|${el.clientWidth}`;
  if (p._ui.placed === key) return;
  p._ui.placed = key;
  if (p._ui.from === 'strip') return;
  p._ui.mine = true;
  el.scrollTo({ left: b.offsetLeft + b.offsetWidth / 2 - el.clientWidth / 2, behavior: p._ui.from === 'tap' ? 'smooth' : 'auto' });
};

const days = (daily: any[], unit: string): TemplateResult => {
  const highs = daily.map((f) => Number(f.temperature)), lows = daily.map((f) => value(f.templow) ?? Number(f.temperature)), lo = Math.min(...lows), span = Math.max(...highs) - lo || 1;
  const rains = daily.map((f) => rainText({ chance: value(f.precipitation_probability), mm: value(f.precipitation) }, unit)), wet = rains.some(Boolean);
  return html`<div class="week ${wet ? '' : 'dry'}">${daily.map((f, i) => {
    const at = new Date(f.datetime), low = value(f.templow);
    return html`<div class="d"><span>${sameDay(at, new Date()) ? t('Today') : at.toLocaleDateString(locale(), { weekday: 'short' })}</span>${unsafeHTML(weatherDrawing(f.condition, false, 26))}${wet ? html`<span class="rn">${rains[i]}</span>` : ''}
      <span class="m">${low !== undefined ? `${num(low, 0)}°` : ''}</span><div class="rg"><i style="left:${((lows[i] - lo) / span) * 100}%;right:${100 - ((highs[i] - lo) / span) * 100}%"></i></div><span>${num(highs[i], 0)}°</span></div>`;
  })}</div>`;
};

export const WEATHER_CSS = `
    ${SCENE_CSS}
    .wx{display:block;flex:none}.sheet{--cl:color-mix(in srgb,var(--_text) 30%,#dfe6f2);--fl:color-mix(in srgb,var(--_text) 35%,#cfe3ff);--mo:color-mix(in srgb,var(--_text) 35%,#c9d2ff);--rain:color-mix(in srgb,var(--_text) 30%,#4ba3f0)}
    .sky{position:absolute;left:0;right:0;top:0;height:330px;overflow:hidden;-webkit-mask:linear-gradient(#000 72%,transparent);mask:linear-gradient(#000 72%,transparent)}
    .sky .art{position:absolute;top:0;left:-44%;width:170%;height:100%;object-fit:cover}.sky img.art{left:0;width:100%}
    .sky::after{content:'';position:absolute;inset:0;background:linear-gradient(100deg,rgba(10,18,34,.5),rgba(10,18,34,.12) 75%)}
    .weather .top,.weather .hero{color:#fff;text-shadow:0 1px 10px rgba(8,16,34,.35);--_muted:rgba(255,255,255,.9)}
    .weather .top .x,.music .top .x{background:rgba(255,255,255,.18);color:#fff;box-shadow:inset 0 0 0 1px rgba(255,255,255,.28)}
    .weather .grab,.music .grab{background:#fff}
    .hero{height:212px;padding-top:4px}.hero .say{margin-top:8px}.soft{margin-top:2px;font-size:14px;font-weight:600}
    .day{height:104px;margin-top:22px}.day svg{position:relative}.night{position:absolute;inset:-14px -20px -30px;-webkit-mask:linear-gradient(transparent,#000 45%,transparent);mask:linear-gradient(transparent,#000 45%,transparent)}
    .hours{position:relative;display:flex;margin:0 -20px;padding:0 calc(50% - 30px) 4px;overflow-x:auto;scrollbar-width:none;scroll-snap-type:x mandatory;touch-action:pan-x pan-y;cursor:grab;user-select:none;-webkit-user-select:none;
      -webkit-mask:linear-gradient(90deg,transparent,#000 12% 88%,transparent);mask:linear-gradient(90deg,transparent,#000 12% 88%,transparent)}.hours::-webkit-scrollbar,.seg::-webkit-scrollbar{display:none}.hours.pulled{scroll-snap-type:none;cursor:grabbing}
    .hours button{flex:0 0 60px;scroll-snap-align:center;border:0;background:none;color:inherit;border-radius:20px;padding:10px 0;display:grid;justify-items:center;align-content:start;gap:5px;font:inherit;font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap}
    .hours .on{background:var(--_chip);box-shadow:inset 0 0 0 1px var(--_line)}.hours b{font-size:16px}.rn{color:var(--rain);font-size:13px;min-height:17px;white-space:nowrap}.wd{display:flex;gap:4px;align-items:center;color:var(--_muted);min-height:17px}
    .week .d{display:grid;grid-template-columns:44px 28px 46px 30px 1fr 32px;gap:8px;align-items:center;min-height:40px;font-size:14px;font-weight:600}.week.dry .d{grid-template-columns:44px 28px 30px 1fr 32px}.week .d+.d{border-top:1px solid var(--_line)}.week .d>:last-child,.week .m{text-align:right}
    .rg{height:5px;border-radius:3px;background:var(--_track);position:relative}.rg i{position:absolute;top:0;bottom:0;min-width:5px;border-radius:3px;background:linear-gradient(90deg,#8cc7ff,#ffd27a)}.wait{height:230px}`;
