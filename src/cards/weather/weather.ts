import { GlassBase } from '../../core/base.ts';
import { html, svg } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { WEATHER_ICON, icon, num, weatherText } from '../../core/utils.ts';
import { hourText, locale, t } from '../../core/i18n.ts';
/* ------------------------------------------------------------------ */
/* 3. Weather                                                          */
/* ------------------------------------------------------------------ */
/* Landscape drawn from the weather and the time of day (SVG, as text: also used by the demo through window.Glasshaus.weatherArt) */
export const weatherArt = (cond: string, night: boolean): string => {
  const sk = {
    sunny: ['#5f9fe3', '#cfe3f5'], 'clear-night': ['#0e1830', '#3b4272'], partlycloudy: ['#6e9fd6', '#d6e2ee'],
    cloudy: ['#7d8a9c', '#c8d0da'], fog: ['#a3acb8', '#dde2e8'], rainy: ['#55657a', '#98a5b4'], pouring: ['#465468', '#808d9c'],
    snowy: ['#a9b8cc', '#eef2f7'], 'snowy-rainy': ['#8e9cb0', '#d4dbe4'], hail: ['#6a7688', '#b3bcc8'],
    lightning: ['#383f5a', '#6f6e8a'], 'lightning-rainy': ['#333a52', '#666a84'], windy: ['#7aa6d6', '#d4e2ef'], 'windy-variant': ['#7a8fa8', '#cbd4de'],
  };
  let [s1, s2] = sk[cond] || sk.partlycloudy;
  if (night && cond !== 'clear-night') { s1 = '#141d36'; s2 = '#47506e'; }
  const m1 = night ? '#34406a' : '#7e93a8'; const m2 = night ? '#222c4c' : '#4f6b5c';
  const w1 = night ? '#22405a' : '#5aa5bd'; const w2 = night ? '#0f1d30' : '#2f6c80';
  const cloudy = /cloud|rain|pour|snow|hail|light|fog|windy-variant/.test(cond);
  const orb = night
    ? '<circle cx="80%" cy="24%" r="16" fill="#f4efe0" opacity=".9"/><circle cx="calc(80% + 7px)" cy="22%" r="14" fill="none"/>'
    : cond === 'sunny' || cond === 'partlycloudy' || cond === 'windy'
      ? '<circle cx="80%" cy="24%" r="22" fill="#fff4c9" opacity=".95"/><circle class="halo" cx="80%" cy="24%" r="40" fill="#fff4c9" opacity=".18"/>' : '';
  const clouds = cloudy || cond === 'partlycloudy'
    ? `<g fill="#fff" opacity="${night ? 0.18 : 0.55}"><g class="cloud"><ellipse cx="22%" cy="24%" rx="60" ry="16"/><ellipse cx="30%" cy="19%" rx="40" ry="16"/></g>
       <g class="cloud c2"><ellipse cx="66%" cy="32%" rx="70" ry="15"/><ellipse cx="72%" cy="27%" rx="38" ry="14"/></g></g>` : '';
  const drops = /rain|pour|light/.test(cond)
    ? `<g stroke="#dfe9f5" stroke-width="1.4" opacity=".55">${Array.from({ length: 34 }, (_, i) => `<line class="drop" style="animation-delay:-${((i * 0.37) % 1.4).toFixed(2)}s" x1="${(i * 29) % 100}%" y1="${(i * 37) % 55 + 5}%" x2="calc(${(i * 29) % 100}% - 4px)" y2="${(i * 37) % 55 + 12}%"/>`).join('')}</g>` : '';
  const flakes = /snow|hail/.test(cond)
    ? `<g fill="#fff" opacity=".8">${Array.from({ length: 40 }, (_, i) => `<circle class="flake" style="animation-delay:-${((i * 0.83) % 9).toFixed(2)}s" cx="${(i * 23) % 100}%" cy="${(i * 41) % 60 + 4}%" r="${1 + (i % 3) * 0.7}"/>`).join('')}</g>` : '';
  const stars = night && !cloudy
    ? `<g fill="#fff">${Array.from({ length: 26 }, (_, i) => `<circle ${i % 4 === 0 ? `class="star" style="animation-delay:-${i % 5}s"` : ''} cx="${(i * 37) % 100}%" cy="${(i * 17) % 40 + 3}%" r="${0.6 + (i % 3) * 0.4}" opacity="${0.4 + (i % 4) * 0.15}"/>`).join('')}</g>` : '';
  return `<svg class="art" viewBox="0 0 600 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></linearGradient>
    <linearGradient id="lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${w1}"/><stop offset="1" stop-color="${w2}"/></linearGradient></defs>
    <rect width="600" height="300" fill="url(#sky)"/>${stars}${orb}${clouds}
    <path d="M0 200 L90 120 L150 160 L250 70 L340 165 L410 125 L500 180 L600 130 L600 215 L0 215Z" fill="${m1}"/>
    <path d="M250 70 L272 92 L262 90 L250 100 L240 88 L232 88Z" fill="#fff" opacity="${night ? 0.25 : 0.7}"/>
    <path d="M0 220 L70 175 L150 205 L230 160 L330 205 L430 170 L600 205 L600 235 L0 235Z" fill="${m2}"/>
    <rect y="230" width="600" height="70" fill="url(#lake)"/>${drops}${flakes}
    ${/lightning/.test(cond) ? '<rect class="flash" width="600" height="300" fill="#fff"/>' : ''}
    <rect width="600" height="300" fill="var(--gh-art-tint,rgba(8,12,24,.12))"/></svg>`;
};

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
    /* Shade behind the white text: a light sky (snow, fog) or a tall card, where the sky's light part sits under the text, stays readable */
    .scrim{position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(10,18,34,.34) 0,rgba(10,18,34,.24) 45%,rgba(10,18,34,0) 80%)}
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
    const bg = img ? html`<img class="img" src=${img} alt="">` : unsafeHTML(weatherArt(cond, night));
    const name = c.name || a.friendly_name || t('Weather');
    if (c.compact) return this.compact(bg, name, cond, hourly, daily);
    const hilo = today ? ` · ${num(today.temperature, 0)}° / ${num(today.templow, 0)}°` : '';
    let curve = html``;
    if (hourly.length > 1 && c.show_curve !== false) {
      const ts = hourly.map((f) => Number(f.temperature));
      const lo = Math.min(...ts); const hi = Math.max(...ts); const span = hi - lo || 1;
      const pts = ts.map((t, i) => `${((i + 0.5) / ts.length) * 100},${28 - ((t - lo) / span) * 22}`).join(' ');
      curve = html`<svg class="curve" viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true">${svg`<polyline points=${pts} fill="none" stroke="var(--_accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`}</svg>`;
    }
    const hours = hourly.length && c.show_hourly !== false ? html`<div class="hours">
        <div class="hrow">${hourly.map((f) => html`<div class="h">${icon(WEATHER_ICON[f.condition] || 'mdi:weather-partly-cloudy')}<span>${num(f.temperature, 0)}°</span></div>`)}</div>
        ${curve}
        <div class="hrow">${hourly.map((f, i) => html`<div class="h"><span class="t">${i === 0 ? t('Now') : hourText(f.datetime)}</span></div>`)}</div>
      </div>` : '';
    const days = c.show_daily && daily.length ? html`<div class="days ${hours ? '' : 'solo'}">${daily.slice(0, c.days || 3).map((f, i) => html`<div class="d"><span>${i === 0 ? t('Today') : new Date(f.datetime).toLocaleDateString(locale(), { weekday: 'short' })}</span>${icon(WEATHER_ICON[f.condition] || 'mdi:weather-partly-cloudy')}<span>${num(f.temperature, 0)}°</span><div class="bar"></div><span>${num(f.templow, 0)}°</span></div>`)}</div>` : '';
    return html`<div class="cq"><div class="card press" tabindex="0" role="button" ${this.press(c.entity, c.tap_action, c.hold_action, { action: 'more-info' })}>${bg}<div class="scrim"></div>
      <div class="z"><div class="loc">${name}</div>
        <div class="temp">${num(a.temperature, 0)}°</div>
        <div class="cond">${weatherText(cond)}${hilo}</div></div>
      <div class="z bottom">${hours}${days}</div></div></div>`;
  }
  getCardSize() { return this._config.compact ? 2 : 4; }
}

