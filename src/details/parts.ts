import { html, type TemplateResult } from 'lit';
import type { HassEntity } from '../types.ts';
import { clockText, durationText } from '../core/utils.ts';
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
    .pb ha-icon{--mdc-icon-size:20px}.pb.pri{background:var(--_accent);color:var(--_accentT);border-color:transparent}.pb:active{transform:scale(.98)}
    .line{display:flex;align-items:center;gap:12px}.line.sb{justify-content:space-between;align-items:baseline}
    .huge{font-size:84px;font-weight:700;letter-spacing:-4px;line-height:1}.say{font-size:22px;font-weight:700;line-height:1.25;letter-spacing:-.2px;text-wrap:balance}
    .sm{font-size:13px}h4{margin:20px 0 8px;font-size:14px;font-weight:700}
    .seg{display:flex;gap:2px;padding:4px;border-radius:28px;background:var(--_chip);box-shadow:inset 0 0 0 1px var(--_line);overflow-x:auto;scrollbar-width:none}.seg+.seg{margin-top:8px}
    .seg button{flex:1 0 auto;min-height:44px;padding:0 12px;border:0;border-radius:999px;background:none;color:inherit;font:inherit;font-size:13px;font-weight:600;display:flex;gap:6px;align-items:center;justify-content:center;cursor:pointer}
    .seg ha-icon{--mdc-icon-size:18px}.seg .on{background:var(--_accent);color:var(--_accentT)}
    .ranges{display:flex;gap:2px}.ranges button{border:0;background:none;color:var(--_muted);font:inherit;font-size:13px;font-weight:600;min-width:44px;min-height:40px;border-radius:20px;cursor:pointer}.ranges .on{background:var(--_chip);color:var(--_text);box-shadow:inset 0 0 0 1px var(--_line)}
    .curve{position:relative;touch-action:pan-y;cursor:pointer;user-select:none;-webkit-user-select:none}.curve svg{display:block;width:100%;height:100%;overflow:visible}
    .curve:focus-visible,.vs:focus-visible,.pane:focus-visible{outline:2px solid var(--_accent);outline-offset:4px;border-radius:12px}
    .bead{position:absolute;width:20px;height:20px;border-radius:50%;transform:translate(-50%,-50%);border:2px solid #fff;background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.95),rgba(255,255,255,.25) 60%);box-shadow:0 2px 10px rgba(0,0,0,.35);pointer-events:none}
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
