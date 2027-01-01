import { GlassBase } from '../../core/base.ts';
import { bannersChanged } from '../../core/alerts.ts';
import { html, svg } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { num, weatherText } from '../../core/utils.ts';
import { hourText, locale, t } from '../../core/i18n.ts';
import { SCENES, SCENE_CSS, sceneArt } from './scenes.ts';
import { weatherDrawing } from './icons.ts';
import { isNight, momentAt, momentNow } from './sky.ts';
import type { Scene } from './scenes.ts';
/* ------------------------------------------------------------------ */
/* 3. Weather                                                          */
/* ------------------------------------------------------------------ */
export class GlassWeatherCard extends GlassBase {
  declare _fc: any;
  declare _subs: any;
  static getStubConfig(hass) {
    const w = Object.keys(hass.states).find((id) => id.startsWith('weather.'));
    return { entity: w || 'weather.home' };
  }
  validate(c) { if (!c.entity) throw new Error(t('"{option}" is required', { option: 'entity (weather.xxx)' })); }
  constructor() { super(); this._fc = {}; }
  watched() { return [this._config.entity, 'sun.sun']; }
  /* The Header card leaves the weather to this one: told when it comes, and a moment after it goes */
  connectedCallback() { super.connectedCallback(); this._subscribe(); bannersChanged(); }
  disconnectedCallback() { super.disconnectedCallback(); this._unsubscribe(); setTimeout(bannersChanged, 400); }
  hassChanged(old) { if (!old) this._subscribe(); }
  _subscribe() {
    if (this._subs || !this._hass || !this._config || !this._hass.connection || !this.isConnected) return;
    this._subs = ['hourly', 'daily'].map((type) => this._hass.connection
      .subscribeMessage((ev) => { this._fc[type] = ev.forecast; this.redraw(); }, { type: 'weather/subscribe_forecast', forecast_type: type, entity_id: this._config.entity })
      .catch(() => null));
  }
  _unsubscribe() {
    (this._subs || []).forEach((p) => p.then((u) => { if (typeof u === 'function') u(); }));
    this._subs = null;
  }
  css() {
    const h = this._config.height || 230;
    return `.cq{container-type:inline-size;height:100%}
    .card{min-height:${h}px;height:100%;padding:calc(18px * var(--ghs-pad, 1)) calc(18px * var(--ghs-pad, 1)) calc(14px * var(--ghs-pad, 1));display:flex;flex-direction:column;justify-content:space-between;gap:12px;color:#fff;text-shadow:0 1px 8px rgba(0,0,0,.25)}
    .art,.img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
    /* On a tall card, the drawing stays at the top, so that the house or the summit is above the forecast */
    .art{height:min(100%,72cqw);overflow:visible}
    /* Shade behind the white text: a photo can be light anywhere */
    .scrim{position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(10,18,34,.34) 0,rgba(10,18,34,.24) 45%,rgba(10,18,34,0) 80%)}
    /* The drawn backgrounds keep their light: shade only behind the temperature and the forecast */
    .scrim.soft{background:radial-gradient(90% 80% at 0 0,rgba(10,18,34,.42),rgba(10,18,34,0)),linear-gradient(0deg,rgba(10,18,34,.5),rgba(10,18,34,.34) 34%,rgba(10,18,34,0) 62%)}
    .z{position:relative}.loc{font-size:13px;font-weight:600}
    .temp{font-size:68px;font-weight:800;line-height:1;letter-spacing:-2px}
    .cond{font-size:14px;font-weight:600}
    .bottom{display:flex;gap:20px;align-items:flex-end}
    .hours{flex:1;min-width:0;position:relative}
    .hrow{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr)}
    .h{display:flex;flex-direction:column;align-items:center;gap:2px;font-size:12px;font-weight:600}
    /* A soft shade behind each drawing: a white cloud stays readable over the clouds of the background */
    .wx{display:block;flex:none;--cl:#fff;--rain:#a9dcff;background:radial-gradient(closest-side,rgba(10,18,34,.3),transparent)}.h .t{opacity:.85}
    .curve{width:100%;height:34px;display:block;margin:2px 0}
    .days{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(34px,1fr);gap:12px}.days.solo{flex:1}
    .d{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12px;font-weight:600;min-width:0}
    .bar{width:5px;height:30px;border-radius:3px;background:linear-gradient(var(--_heatI),var(--_coolI));opacity:.9}
    /* Narrow card (a phone): the days go under the hours, across the whole width, instead of beside them */
    @container (max-width:520px){.bottom{flex-direction:column;align-items:stretch;gap:14px}.days{gap:4px}}
    ${SCENE_CSS}${this._config.compact ? this.compactCss() : ''}`;
  }
  /* Compact: one line, or two on a narrow card. What doesn't fit in the forecast line wraps out of sight, never cut in half. */
  compactCss() {
    return `.card.mini{min-height:0;padding:calc(12px * var(--ghs-pad, 1)) calc(16px * var(--ghs-pad, 1));flex-direction:row;align-items:center;justify-content:flex-start;gap:8px 28px}
    .mini .scrim{background:rgba(10,18,34,.34)}
    .now{display:flex;align-items:center;gap:10px;min-width:0}
    .mini .temp{font-size:34px;letter-spacing:-1px;flex:none}
    .txt{min-width:0}.txt>div{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.txt .cond{line-height:1.3}
    .sub{font-size:12px;font-weight:600;line-height:1.3;opacity:.9}
    .next{flex:1;min-width:0;height:22px;overflow:hidden;display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 14px}
    .n{height:22px;display:flex;align-items:center;gap:4px;font-size:12px;font-weight:700;white-space:nowrap}
    .n .t{font-weight:600;opacity:.9}
    @container (max-width:520px){.card.mini{flex-direction:column;align-items:stretch;justify-content:center}.next{flex:none}}
    @container (max-width:220px){.now .txt{display:none}}`;
  }
  compact(bg: unknown, name: string, cond: string, hourly: any[], daily: any[]) {
    const c = this._config;
    const a = this.st(c.entity)!.attributes;
    /* The current hour and today are already on the first line */
    const next = c.show_hourly !== false
      ? hourly.slice(1).map((f) => html`<div class="n"><span class="t">${hourText(f.datetime)}</span>${this.drawing(f, 20)}<span>${num(f.temperature, 0)}°</span></div>`)
      : c.show_daily ? daily.slice(1, (c.days || 3) + 1).map((f) => html`<div class="n"><span class="t">${new Date(f.datetime).toLocaleDateString(locale(), { weekday: 'short' })}</span>${this.drawing(f, 20, true)}<span>${num(f.temperature, 0)}° / ${num(f.templow, 0)}°</span></div>`) : [];
    const hilo = daily[0] ? ` · ${num(daily[0].temperature, 0)}° / ${num(daily[0].templow, 0)}°` : '';
    return html`<div class="cq"><div class="card mini press" tabindex="0" role="button" ${this.press(c.entity, c.tap_action, c.hold_action, { action: 'more-info' })}>${bg}<div class="scrim"></div>
      <div class="z now">${unsafeHTML(weatherDrawing(cond, isNight(this._hass), 34))}<div class="temp">${num(a.temperature, 0)}°</div>
        <div class="txt"><div class="cond">${weatherText(cond)}</div><div class="sub">${name}${hilo}</div></div></div>
      ${next.length ? html`<div class="z next">${next}</div>` : ''}</div></div>`;
  }
  /** The coloured drawing of a forecast, with its moon at night: the same as in the details window */
  drawing(f: any, size: number, day = false) { return unsafeHTML(weatherDrawing(f.condition, !day && momentAt(this._hass, Date.parse(f.datetime)) === 'night', size)); }
  template() {
    const c = this._config;
    const st = this.st(c.entity);
    if (!st) return html`<div class="card"><div class="z">${t('Weather entity not found: {entity}', { entity: c.entity })}</div></div>`;
    const night = isNight(this._hass);
    const cond = st.state;
    const a = st.attributes;
    const hourly = (this._fc.hourly || a.forecast || []).slice(0, c.hours || 6);
    const daily = this._fc.daily || [];
    const today = daily[0];
    const img = c.images && (c.images[night ? `${cond}-night` : cond] || c.images[cond] || c.images.default);
    const bg = img ? html`<img class="img" src=${img} alt="">` : unsafeHTML(sceneArt(SCENES.includes(c.scene) ? c.scene as Scene : 'sky', cond, momentNow(this._hass)));
    const name = c.name || a.friendly_name || t('Weather');
    if (c.compact) return this.compact(bg, name, cond, hourly, daily);
    const hilo = today ? ` · ${num(today.temperature, 0)}° / ${num(today.templow, 0)}°` : '';
    let curve = html``;
    if (hourly.length > 1 && c.show_curve !== false) {
      const ts = hourly.map((f) => Number(f.temperature));
      const lo = Math.min(...ts); const hi = Math.max(...ts); const span = hi - lo || 1;
      const pts = ts.map((t, i) => `${((i + 0.5) / ts.length) * 100},${28 - ((t - lo) / span) * 22}`).join(' ');
      curve = html`<svg class="curve" viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true">${svg`<polyline points=${pts} fill="none" stroke="color-mix(in srgb, var(--_accent) 60%, #fff)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`}</svg>`;
    }
    const hours = hourly.length && c.show_hourly !== false ? html`<div class="hours">
        <div class="hrow">${hourly.map((f) => html`<div class="h">${this.drawing(f, 24)}<span>${num(f.temperature, 0)}°</span></div>`)}</div>
        ${curve}
        <div class="hrow">${hourly.map((f, i) => html`<div class="h"><span class="t">${i === 0 ? t('Now') : hourText(f.datetime)}</span></div>`)}</div>
      </div>` : '';
    const days = c.show_daily && daily.length ? html`<div class="days ${hours ? '' : 'solo'}">${daily.slice(0, c.days || 3).map((f, i) => html`<div class="d"><span>${i === 0 ? t('Today') : new Date(f.datetime).toLocaleDateString(locale(), { weekday: 'short' })}</span>${this.drawing(f, 26, true)}<span>${num(f.temperature, 0)}°</span><div class="bar"></div><span>${num(f.templow, 0)}°</span></div>`)}</div>` : '';
    return html`<div class="cq"><div class="card press" tabindex="0" role="button" ${this.press(c.entity, c.tap_action, c.hold_action, { action: 'more-info' })}>${bg}<div class="scrim ${img ? '' : 'soft'}"></div>
      <div class="z"><div class="loc">${name}</div>
        <div class="temp">${num(a.temperature, 0)}°</div>
        <div class="cond">${weatherText(cond)}${hilo}</div></div>
      <div class="z bottom">${hours}${days}</div></div></div>`;
  }
  getCardSize() { return this._config.compact ? 2 : 4; }
}

