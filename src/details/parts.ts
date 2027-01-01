import { html, nothing, svg, type TemplateResult } from 'lit';
import { live } from 'lit/directives/live.js';
import { CURVE_LOOK } from '../cards/graph/look.ts';
import { path, type Dot } from '../cards/graph/curve.ts';
import type { Hass, HassEntity } from '../types.ts';
import { clockText, domainOf, domainText, durationText, icon, toggleEntity } from '../core/utils.ts';
import { hourText, locale, t } from '../core/i18n.ts';
import { dayText, sameDay, startOfDay } from '../cards/calendar/events.ts';
import { fetchHistory, type Point } from './history.ts';
import type { GlassPopup } from './popup.ts';
/* ------------------------------------------------------------------ */
/* What the details windows share                                      */
/* ------------------------------------------------------------------ */
/** What a kind of device puts in the window */
export interface View {
  /** The line above the name */
  sub?: unknown;
  body: TemplateResult;
  /** A background drawn behind the whole window */
  behind?: TemplateResult;
  /** A class of the window, for its own style */
  cls?: string;
  /** At the bottom left, instead of "Changed 5 min ago" */
  foot?: unknown;
}
export type Draw = (p: GlassPopup, st: HassEntity) => View;
const HOUR = 3600e3;

export const PARTS_CSS = `
    .pb{min-height:48px;padding:0 12px;border-radius:999px;border:1px solid var(--_line);background:var(--_btn);color:var(--_btnT);font:inherit;font-size:14px;font-weight:700;flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;touch-action:manipulation}
    .pb ha-icon{--mdc-icon-size:20px}.pb.pri{background:var(--_accent);color:var(--_accentT);border-color:transparent}.pb.on{background:var(--_on);color:var(--_onT);border-color:transparent}.pb:disabled{opacity:.5;cursor:default}.pb:active{transform:scale(.98)}
    /* One slider for a light, a fan, a white, a volume: a lying capsule and a round button, the shapes of the switch and the thermostat */
    .beam{position:relative;height:60px;--b:60px;border-radius:30px;background:var(--_track);box-shadow:inset 0 0 0 1px var(--_line);overflow:hidden;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none}
    .beam .vf{position:absolute;left:0;top:0;bottom:0;width:calc(var(--b) + (100% - var(--b)) * var(--v) / 100);border-radius:inherit;background:linear-gradient(90deg,var(--c,var(--_on)),color-mix(in srgb,var(--c,var(--_on)) 72%,#fff))}.beam.none .vf{display:none}
    .beam b{position:absolute;top:5px;left:calc(5px + (100% - var(--b)) * var(--v) / 100);width:calc(var(--b) - 10px);height:calc(var(--b) - 10px);border-radius:50%;display:grid;place-items:center;background:#fff;color:#4a3208;box-shadow:0 2px 8px rgba(0,0,0,.2)}.beam ha-icon{--mdc-icon-size:24px}.beam.none b{background:var(--_btn);color:var(--_btnT)}
    .pw{width:58px;height:58px;padding:0;border:1px solid var(--_line);border-radius:50%;background:var(--_btn);color:var(--_btnT);display:grid;place-items:center;flex:none;cursor:pointer;touch-action:manipulation}.pw ha-icon{--mdc-icon-size:26px}.pw.on{background:var(--_on);color:var(--_onT);border-color:transparent;box-shadow:0 0 30px -10px var(--_on)}.pw:active{transform:scale(.95)}
    .read{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px}.read .huge{font-size:min(64px,15vw);letter-spacing:-3px;white-space:nowrap}.read .huge.off{letter-spacing:-1.5px}
    .duo{display:flex;align-items:center;gap:12px}.duo.sb{justify-content:space-between;align-items:baseline}
    .huge{font-size:84px;font-weight:700;letter-spacing:-4px;line-height:1}.say{font-size:22px;font-weight:700;line-height:1.25;letter-spacing:-.2px;text-wrap:balance}
    .sm{font-size:13px}h4{margin:20px 0 8px;font-size:14px;font-weight:700}
    .seg{display:flex;gap:2px;padding:4px;border-radius:28px;background:var(--_chip);box-shadow:inset 0 0 0 1px var(--_line);overflow-x:auto;scrollbar-width:none}.seg+.seg{margin-top:8px}
    .seg button{flex:1 0 auto;min-height:44px;padding:0 12px;border:0;border-radius:999px;background:none;color:inherit;font:inherit;font-size:13px;font-weight:600;display:flex;gap:6px;align-items:center;justify-content:center;cursor:pointer}
    .seg ha-icon{--mdc-icon-size:18px}.seg .on{background:var(--_on);color:var(--_onT)}.seg button:disabled{opacity:.5;cursor:default}
    .ranges{display:flex;justify-content:center;gap:2px;margin-top:10px}.ranges button{border:0;background:none;color:var(--_muted);font:inherit;font-size:13px;font-weight:600;min-width:44px;min-height:40px;border-radius:20px;cursor:pointer}.ranges .on{background:var(--_chip);color:var(--_text);box-shadow:inset 0 0 0 1px var(--_line)}
    .curve{position:relative;height:150px;touch-action:pan-y;cursor:pointer;user-select:none;-webkit-user-select:none}.curve svg{display:block;position:relative;width:100%;height:100%;overflow:visible}
    .curve:focus-visible,.beam:focus-visible,.pane:focus-visible{outline:2px solid var(--_accent);outline-offset:4px}.curve:focus-visible{border-radius:12px}
    ${CURVE_LOOK}.curve .bead{width:20px;height:20px}
    .huge+.say{margin-top:8px}.when{margin-top:6px;font-size:14px;color:var(--_muted)}.when b{color:var(--_text)}
    .axis{display:flex;justify-content:space-between;font-size:13px;color:var(--_muted);margin-top:6px}
    .ribbon{position:relative;height:34px;border-radius:9px;background:var(--_track);overflow:hidden}.ribbon i{position:absolute;top:0;bottom:0;min-width:3px;border-radius:4px}
    .li{display:flex;align-items:center;gap:12px;min-height:50px;width:100%;padding:4px 0;border:0;background:none;color:inherit;font:inherit;font-size:14px;font-weight:600;text-align:left}.li+.li{border-top:1px solid var(--_line)}
    .li>.n{flex:1;min-width:0;overflow-wrap:anywhere}.li>.m{text-align:right}.li .dt{width:12px;height:12px;margin:0 6px;border-radius:50%;flex:none}.li>ha-icon{--mdc-icon-size:20px;width:24px;text-align:center;flex:none}`;

/** "since 18:12" today, "since Monday" before */
export const sinceWhen = (iso: string): string => {
  const at = new Date(iso), now = new Date();
  if (!Number.isFinite(at.getTime())) return '';
  return t('since {time}', { time: sameDay(at, now) ? clockText(at) : dayText(at, now).toLowerCase() });
};
/** How long a device has been in its state: "35 min" */
export const lasting = (st: HassEntity): string => durationText((Date.now() - Date.parse(st.last_changed)) / 60e3);

/** The history since midnight */
export const loadToday = async (p: GlassPopup, id: string) => {
  const hours = (Date.now() - startOfDay(new Date()).getTime()) / HOUR;
  const points = await fetchHistory(p._hass, id, Math.max(hours, 0.1));
  p.show(id, () => { p._hist = points; });
};
export interface Stretch { from: number; to: number; s: string }
/** The states one after the other, from `from` to `to` */
export const stretches = (all: Point[], from: number, to: number): Stretch[] => all.filter((x, i) => x.s !== all[i - 1]?.s)
  .map((x, i, points) => ({ from: Math.max(from, x.t), to: Math.min(to, points[i + 1]?.t ?? to), s: x.s })).filter((x) => x.to > x.from);
/** A day from midnight to midnight, coloured where the device was on (or the person somewhere) */
export const ribbon = (list: (Stretch & { color: string; faint?: boolean })[]): TemplateResult => {
  const from = startOfDay(new Date()).getTime(), at = (x: number) => ((x - from) / (24 * HOUR)) * 100;
  return html`<div class="ribbon" aria-hidden="true">${list.map((x) => html`<i style="left:${at(x.from)}%;width:${at(x.to) - at(x.from)}%;background:${x.color};opacity:${x.faint ? 0.45 : 1}"></i>`)}</div>
    <div class="axis">${[0, 6, 12, 18, 24].map((h) => html`<span>${hourText(new Date(2026, 0, 5, h)).replace(/^0/, h ? '24' : '0')}</span>`)}</div>`;
};
export const total = (list: Stretch[]): number => list.reduce((n, x) => n + x.to - x.from, 0) / 60e3;

/** The line of a curve, on its light: the same for the weather, the sensors and the heating */
export const trace = (dots: Dot[]): TemplateResult => {
  const line = path(dots), [first, last] = [dots[0][0], dots[dots.length - 1][0]];
  return svg`<defs><linearGradient id="under" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--_accent)" stop-opacity=".36"/><stop offset="1" stop-color="var(--_accent)" stop-opacity="0"/></linearGradient></defs>
    <path d="${line}L${last} 100L${first} 100Z" fill="url(#under)"/><path class="line" d=${line}/>` as unknown as TemplateResult;
};
/** The slider: from 0 to 100, its value under the finger. `key`: what it sets (see GlassPopup.slider) */
export const beam = (p: GlassPopup, key: 'brightness' | 'percentage' | 'kelvin' | 'volume', value: number, label: string, name: string, look: { color?: string; cls?: string; turn?: string } = {}): TemplateResult => html`<div class="beam ${look.cls || ''} ${value > 0 || key === 'kelvin' ? '' : 'none'}"
  data-k=${key} style="--v:${value};${look.color ? `--c:${look.color}` : ''}" role="slider" tabindex="0" aria-label=${label} aria-valuemin="0" aria-valuemax="100" aria-valuenow=${Math.round(value)} ${p.slider(key, false)}><div class="vf"></div><b class=${look.turn || ''}>${name ? icon(name) : ''}</b></div>`;
/** What a device does now, in big, and its round button */
export const power = (p: GlassPopup, st: HassEntity, key: string, on: boolean, text: string): TemplateResult => html`<div class="read"><div class="huge ${on ? '' : 'off'}" data-say=${key} .textContent=${live(text)}></div>
  <button class="pw ${on ? 'on' : ''}" data-act="toggle" aria-pressed=${String(on)} aria-label=${on ? t('Turn off') : t('Turn on')} @click=${() => toggleEntity(p._hass, st.entity_id)}>${icon('mdi:power')}</button></div>`;
/** When a device was on today: undefined until its history is there */
export const today = (p: GlassPopup, light: boolean): TemplateResult | '' => {
  if (!p._hist) return '';
  const runs = stretches(p._hist, startOfDay(new Date()).getTime(), Date.now()).filter((x) => x.s === 'on');
  const time = runText(total(runs));
  return html`<div class="duo sb"><h4>${t('day|Today')}</h4><span class="m sm">${!runs.length ? (light ? t('light|Not turned on') : t('Not turned on')) : light ? t('light|on for {time}', { time }) : t('on for {time}', { time })}</span></div>${ribbon(runs.map((x) => ({ ...x, color: 'var(--_on)' })))}`;
};
const runText = (minutes: number) => (minutes < 60 ? `${Math.max(1, Math.round(minutes))} min` : `${Math.floor(minutes / 60)} h ${String(Math.round(minutes % 60) % 60).padStart(2, '0')}`);
export interface Option { key: string; text: string; on: boolean; icon?: string; off?: boolean }
/** One choice among a few: the same capsule for a mode, a preset, a suction, a source. `data`: the name of its data attribute, for the tests */
export const choice = (title: string, options: Option[], data: 'hvac' | 'preset' | 'fpreset' | 'choice' | 'src', pick: (key: string) => void): TemplateResult => html`<h4>${title}</h4><div class="seg" role="group" aria-label=${title}>${options.map((o) => html`<button
  class=${o.on ? 'on' : ''} data-hvac=${data === 'hvac' ? o.key : nothing} data-preset=${data === 'preset' ? o.key : nothing} data-fpreset=${data === 'fpreset' ? o.key : nothing} data-choice=${data === 'choice' ? o.key : nothing} data-src=${data === 'src' ? o.key : nothing}
  aria-pressed=${String(o.on)} ?disabled=${!!o.off} @click=${() => pick(o.key)}>${o.icon ? icon(o.icon) : ''}${o.text}</button>`)}</div>`;
/** The room of a device, otherwise its kind: for what has no better line above its name */
export const roomOf = (hass: Hass, id: string): unknown => {
  const e = hass.entities?.[id], area = e?.area_id || (e?.device_id ? hass.devices?.[e.device_id]?.area_id : undefined);
  const room = area && hass.areas?.[area]?.name;
  return room ? html`<span data-name>${room}</span>` : domainText(domainOf(id));
};

/** 6 hours, 24 hours or 7 days of history */
export const ranges = (p: GlassPopup): TemplateResult => html`<div class="ranges">${([[6, t('{n} h', { n: 6 })], [24, t('{n} h', { n: 24 })], [168, t('{n} d', { n: 7 })]] as [number, string][])
  .map(([h, text]) => html`<button class=${h === p._range ? 'on' : ''} data-range=${h} aria-pressed=${String(h === p._range)} @click=${() => p.pickRange(h)}>${text}</button>`)}</div>`;
/** Five marks under a curve that ends now */
export const axis = (hours: number): TemplateResult => {
  const now = Date.now(), long = hours > 24;
  return html`<div class="axis">${[1, 0.75, 0.5, 0.25].map((k) => html`<span>${long ? dayShort(now - k * hours * HOUR) : hourText(now - k * hours * HOUR)}</span>`)}<span>${t('Now')}</span></div>`;
};
const dayShort = (at: number) => new Date(at).toLocaleDateString(locale(), { day: 'numeric', month: 'numeric' });
/** The time under the bead: "14:30", or "Mon 24 June, 14:30" */
export const whenText = (at: number, long: boolean): string => (long ? `${dayText(new Date(at), new Date())}, ${clockText(at)}` : clockText(at));
