import { GlassBase } from '../../core/base.ts';
import { html, svg } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { WEATHER_ICON, icon, num, weatherText } from '../../core/utils.ts';
import { hourText, locale, t } from '../../core/i18n.ts';
import { SCENES, sceneArt } from './scenes.ts';
import type { Moment, Scene } from './scenes.ts';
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
  connectedCallback() { super.connectedCallback(); this._subscribe(); }
  disconnectedCallback() { super.disconnectedCallback(); this._unsubscribe(); }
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
    .h ha-icon{--mdc-icon-size:20px}.h .t{opacity:.85}
    .curve{width:100%;height:34px;display:block;margin:2px 0}
    .days{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(34px,1fr);gap:12px}.days.solo{flex:1}
    .d{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12px;font-weight:600;min-width:0}
    .d ha-icon{--mdc-icon-size:22px}.bar{width:5px;height:30px;border-radius:3px;background:linear-gradient(var(--_heatI),var(--_coolI));opacity:.9}
    /* Narrow card (a phone): the days go under the hours, across the whole width, instead of beside them */
    @container (max-width:520px){.bottom{flex-direction:column;align-items:stretch;gap:14px}.days{gap:4px}}
    .art .cloud{animation:gh-drift 70s ease-in-out infinite alternate}.art .c2{animation-duration:90s;animation-direction:alternate-reverse}
    .art .drop{animation:gh-rain 1.4s linear infinite}.art .flake{animation:gh-snow 9s linear infinite}
    .art .star{animation:gh-twinkle 5s ease-in-out infinite}.art .halo{transform-box:fill-box;transform-origin:center;animation:gh-halo 8s ease-in-out infinite}
    .art .boat{animation:gh-bob 6s ease-in-out infinite alternate}.art .beam{transform-origin:439px 108px;animation:gh-beam 8s ease-in-out infinite}.art .bolt{opacity:0;animation:gh-bolt 9s linear infinite}
    @keyframes gh-bob{from{transform:translate(-3px,.5px)}to{transform:translate(3px,-.8px)}}@keyframes gh-beam{0%,100%{opacity:.35;transform:rotate(5deg)}50%{opacity:1;transform:rotate(-6deg)}}@keyframes gh-bolt{0%,92.500%,98%,100%{opacity:0}93%,95%{opacity:1}}
    .art .flash{opacity:0;animation:gh-flash 9s linear infinite}
    @keyframes gh-drift{from{transform:translateX(-18px)}to{transform:translateX(18px)}}
    @keyframes gh-rain{from{transform:translate(3px,-24px);opacity:0}25%{opacity:1}to{transform:translate(-5px,36px);opacity:0}}
    @keyframes gh-snow{from{transform:translate(0,-18px);opacity:0}15%{opacity:1}50%{transform:translate(6px,18px)}to{transform:translate(-2px,52px);opacity:0}}
    @keyframes gh-twinkle{50%{opacity:.15}}@keyframes gh-halo{50%{transform:scale(1.08);opacity:.28}}
    @keyframes gh-flash{0%,93%,100%{opacity:0}94%{opacity:.35}95%{opacity:0}96%{opacity:.2}}${this._config.compact ? this.compactCss() : ''}`;
  }
  /* Compact: one line, or two on a narrow card. What doesn't fit in the forecast line wraps out of sight, never cut in half. */
  compactCss() {
    return `.card.mini{min-height:0;padding:calc(12px * var(--ghs-pad, 1)) calc(16px * var(--ghs-pad, 1));flex-direction:row;align-items:center;justify-content:flex-start;gap:8px 28px}
    .mini .scrim{background:rgba(10,18,34,.34)}
    .now{display:flex;align-items:center;gap:10px;min-width:0}.now>ha-icon{--mdc-icon-size:30px;flex:none}
    .mini .temp{font-size:34px;letter-spacing:-1px;flex:none}
    .txt{min-width:0}.txt>div{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.txt .cond{line-height:1.3}
    .sub{font-size:12px;font-weight:600;line-height:1.3;opacity:.9}
    .next{flex:1;min-width:0;height:22px;overflow:hidden;display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 14px}
    .n{height:22px;display:flex;align-items:center;gap:4px;font-size:12px;font-weight:700;white-space:nowrap}
    .n ha-icon{--mdc-icon-size:17px}.n .t{font-weight:600;opacity:.9}
    @container (max-width:520px){.card.mini{flex-direction:column;align-items:stretch;justify-content:center}.next{flex:none}}
    @container (max-width:220px){.now .txt{display:none}}`;
  }
  compact(bg: unknown, name: string, cond: string, hourly: any[], daily: any[]) {
    const c = this._config;
    const a = this.st(c.entity)!.attributes;
    const forecastIcon = (f) => icon(WEATHER_ICON[f.condition] || 'mdi:weather-partly-cloudy');
    /* The current hour and today are already on the first line */
    const next = c.show_hourly !== false
      ? hourly.slice(1).map((f) => html`<div class="n"><span class="t">${hourText(f.datetime)}</span>${forecastIcon(f)}<span>${num(f.temperature, 0)}°</span></div>`)
      : c.show_daily ? daily.slice(1, (c.days || 3) + 1).map((f) => html`<div class="n"><span class="t">${new Date(f.datetime).toLocaleDateString(locale(), { weekday: 'short' })}</span>${forecastIcon(f)}<span>${num(f.temperature, 0)}° / ${num(f.templow, 0)}°</span></div>`) : [];
    const hilo = daily[0] ? ` · ${num(daily[0].temperature, 0)}° / ${num(daily[0].templow, 0)}°` : '';
    return html`<div class="cq"><div class="card mini press" tabindex="0" role="button" ${this.press(c.entity, c.tap_action, c.hold_action, { action: 'more-info' })}>${bg}<div class="scrim"></div>
      <div class="z now">${icon(WEATHER_ICON[cond] || 'mdi:weather-partly-cloudy')}<div class="temp">${num(a.temperature, 0)}°</div>
        <div class="txt"><div class="cond">${weatherText(cond)}</div><div class="sub">${name}${hilo}</div></div></div>
      ${next.length ? html`<div class="z next">${next}</div>` : ''}</div></div>`;
  }
  /* Dawn and dusk: the sun close to the horizon */
  moment(night: boolean): Moment {
    const a = this.st('sun.sun')?.attributes || {};
    if (typeof a.elevation !== 'number' || Math.abs(a.elevation) > 6) return night ? 'night' : 'day';
    return a.rising ? 'dawn' : 'dusk';
  }
  template() {
    const c = this._config;
    const st = this.st(c.entity);
    if (!st) return html`<div class="card"><div class="z">${t('Weather entity not found: {entity}', { entity: c.entity })}</div></div>`;
    const sun = this.st('sun.sun');
    const night = sun ? sun.state === 'below_horizon' : (new Date().getHours() < 7 || new Date().getHours() >= 20);
    const cond = st.state;
    const a = st.attributes;
    const hourly = (this._fc.hourly || a.forecast || []).slice(0, c.hours || 6);
    const daily = this._fc.daily || [];
    const today = daily[0];
    const img = c.images && (c.images[night ? `${cond}-night` : cond] || c.images[cond] || c.images.default);
    const bg = img ? html`<img class="img" src=${img} alt="">` : unsafeHTML(sceneArt(SCENES.includes(c.scene) ? c.scene as Scene : 'sky', cond, this.moment(night)));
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
        <div class="hrow">${hourly.map((f) => html`<div class="h">${icon(WEATHER_ICON[f.condition] || 'mdi:weather-partly-cloudy')}<span>${num(f.temperature, 0)}°</span></div>`)}</div>
        ${curve}
        <div class="hrow">${hourly.map((f, i) => html`<div class="h"><span class="t">${i === 0 ? t('Now') : hourText(f.datetime)}</span></div>`)}</div>
      </div>` : '';
    const days = c.show_daily && daily.length ? html`<div class="days ${hours ? '' : 'solo'}">${daily.slice(0, c.days || 3).map((f, i) => html`<div class="d"><span>${i === 0 ? t('Today') : new Date(f.datetime).toLocaleDateString(locale(), { weekday: 'short' })}</span>${icon(WEATHER_ICON[f.condition] || 'mdi:weather-partly-cloudy')}<span>${num(f.temperature, 0)}°</span><div class="bar"></div><span>${num(f.templow, 0)}°</span></div>`)}</div>` : '';
    return html`<div class="cq"><div class="card press" tabindex="0" role="button" ${this.press(c.entity, c.tap_action, c.hold_action, { action: 'more-info' })}>${bg}<div class="scrim ${img ? '' : 'soft'}"></div>
      <div class="z"><div class="loc">${name}</div>
        <div class="temp">${num(a.temperature, 0)}°</div>
        <div class="cond">${weatherText(cond)}${hilo}</div></div>
      <div class="z bottom">${hours}${days}</div></div></div>`;
  }
  getCardSize() { return this._config.compact ? 2 : 4; }
}

