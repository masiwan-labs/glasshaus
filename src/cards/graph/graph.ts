import { GlassBase } from '../../core/base.ts';
import { html } from 'lit';
import { stateIcon, stateLabel } from '../../core/utils.ts';
import { locale, t } from '../../core/i18n.ts';
/* ------------------------------------------------------------------ */
/* 8. Graph / energy                                                   */
/* ------------------------------------------------------------------ */
/* What is used up is counted, in bars; what goes up and down is followed, on a curve */
const CURVES = new Set(['temperature', 'humidity', 'moisture', 'carbon_dioxide', 'co2', 'carbon_monoxide', 'pm25', 'pm10', 'pm1', 'aqi', 'volatile_organic_compounds',
  'volatile_organic_compounds_parts', 'nitrogen_dioxide', 'ozone', 'radon', 'pressure', 'atmospheric_pressure', 'illuminance', 'battery', 'voltage', 'signal_strength', 'sound_pressure', 'wind_speed', 'ph']);
const TOP = 6; // of the 100 units of the drawing: room for the line at its highest

/* A smooth line through the points, that never rises above nor dips below them (Fritsch and Carlson's slopes) */
const smooth = (p: number[][]): string => {
  const slope = p.slice(1).map(([x, y], i) => (y - p[i][1]) / (x - p[i][0]));
  const tangent = p.map((_, i) => { const a = slope[i - 1] ?? slope[i], b = slope[i] ?? a; return a * b <= 0 ? 0 : (2 * a * b) / (a + b); });
  const r = (n: number) => Math.round(n * 100) / 100;
  return p.slice(1).reduce((d, [x, y], i) => {
    const [px, py] = p[i], w = (x - px) / 3;
    return `${d} C${r(px + w)} ${r(py + tangent[i] * w)} ${r(x - w)} ${r(y - tangent[i + 1] * w)} ${x} ${y}`;
  }, `M${p[0].join(' ')}`);
};

export class GlassGraphCard extends GlassBase {
  declare _bars: any;
  declare _fetched: any;
  /** Lowest and highest value of the period, as measured */
  declare _range: [number, number] | null;
  static getStubConfig() { return { entity: 'sensor.power', name: t('Energy') }; }
  validate(c) { if (!c.entity) throw new Error(t('"{option}" is required', { option: 'entity' })); }
  constructor() { super(); this._bars = null; this._range = null; }
  watched() { return [this._config.entity, this._config.secondary_entity].filter(Boolean); }
  hassChanged(old) {
    if (!old || !this._fetched || Date.now() - this._fetched > 5 * 60 * 1000) this._fetch();
  }
  async _fetch() {
    if (!this._hass || !this._config || !this._hass.callWS) return;
    this._fetched = Date.now();
    const hours = this._config.hours || 24;
    const n = this._config.bars || 24;
    const end = new Date(); const start = new Date(end.getTime() - hours * 3600e3);
    try {
      /* Compressed history: s = state, lu = last updated (seconds) */
      const res = await this._hass.callWS({
        type: 'history/history_during_period', start_time: start.toISOString(), end_time: end.toISOString(),
        entity_ids: [this._config.entity], minimal_response: true, no_attributes: true,
      });
      const pts = (res[this._config.entity] || []).map((p) => ({ t: p.lu * 1000, v: Number(p.s ?? p.state) })).filter((p) => Number.isFinite(p.v));
      const step = (hours * 3600e3) / n;
      const out = []; let last = pts.length ? pts[0].v : 0; let j = 0;
      for (let i = 0; i < n; i++) {
        const bEnd = +start + (i + 1) * step;
        const vals = [];
        while (j < pts.length && pts[j].t < bEnd) { vals.push(pts[j].v); last = pts[j].v; j++; }
        out.push(vals.length ? vals.reduce((x, y) => x + y, 0) / vals.length : last);
      }
      this._bars = out;
      this._range = pts.length ? pts.reduce(([a, b], p) => [Math.min(a, p.v), Math.max(b, p.v)], [pts[0].v, pts[0].v]) : null;
      this.redraw();
    } catch (e) { /* historique indisponible */ }
  }
  css() {
    return `.card{padding:calc(16px * var(--ghs-pad, 1));display:flex;flex-direction:column;gap:14px;height:100%;justify-content:space-between}
    .hd{display:flex;align-items:center;gap:12px}.hd .ic{color:var(--_onI)}.t{flex:1;min-width:0}.v{font-size:24px;font-weight:800}
    .r{text-align:right}.r .v2{font-size:15px;font-weight:700}
    .bars{display:flex;align-items:flex-end;gap:4px;height:${this._config.graph_height || 56}px}
    .bars div{flex:1;border-radius:3px;background:var(--_accent);opacity:.75;min-height:3px;transition:height .4s}
    .bars div:last-child{opacity:1}
    .plot{position:relative;height:${this._config.graph_height || 56}px;margin-right:4px}
    .plot svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
    .plot .line{fill:none;stroke:var(--_accent);stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}
    .plot i{position:absolute;right:-4px;width:9px;height:9px;margin-top:-4.5px;border-radius:50%;background:var(--_accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--_accent) 25%,transparent)}
    .scale{display:flex;justify-content:space-between;gap:8px;margin-top:8px;white-space:nowrap;font-variant-numeric:tabular-nums}`;
  }
  /** Bars or curve: the one asked for, otherwise the one that suits what the sensor measures */
  curved(st): boolean { const s = this._config.graph_style; return s === 'line' || (s !== 'bars' && CURVES.has(st?.attributes.device_class)); }
  /** The curve, with when it starts and its lowest and highest values under it. */
  curve(st, values: number[]) {
    if (values.length < 2) return html`<div class="plot"></div>`;
    const lo = Math.min(...values), hi = Math.max(...values), flat = hi === lo;
    const at = values.map((v, i) => [(i / (values.length - 1)) * 100, flat ? 50 : 100 - TOP - ((v - lo) / (hi - lo)) * (100 - 3 * TOP)].map((n) => Math.round(n * 100) / 100));
    const d = smooth(at);
    const hours = this._config.hours || 24, start = new Date(Date.now() - hours * 3600e3);
    const from = start.toLocaleString(locale(), { ...(start.toDateString() === new Date().toDateString() ? {} : { weekday: 'short' }), hour: '2-digit', minute: '2-digit' });
    const say = (v: number) => stateLabel(this._hass, { ...st, state: String(v) });
    const [min, max] = this._range || [lo, hi];
    return html`<div><div class="plot" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs><linearGradient id="under" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--_accent)" stop-opacity=".36"/><stop offset="1" stop-color="var(--_accent)" stop-opacity="0"/></linearGradient></defs>
        <path d="${d} L100 100 L0 100Z" fill="url(#under)"/><path class="line" d=${d}/></svg><i style="top:${at[at.length - 1][1]}%"></i></div>
      <div class="scale lbl m"><span>${from}</span><span>${t('min {min} · max {max}', { min: say(min), max: say(max) })}</span><span>${t('Now')}</span></div></div>`;
  }
  template() {
    const c = this._config;
    const st = this.st(c.entity);
    const sec = this.st(c.secondary_entity);
    const bars = this._bars || [];
    const vals = bars.filter((v) => v != null);
    const hi = Math.max(...vals, 0) || 1; const lo0 = Math.min(...vals, hi);
    const lo = lo0 >= 0 && lo0 < hi * 0.4 ? 0 : lo0 - (hi - lo0) * 0.15;
    const pct = (b) => Math.max(3, Math.round(((b - lo) / (hi - lo || 1)) * 100));
    return html`<div class="card press" tabindex="0" role="button" ${this.press(c.entity, c.tap_action, c.hold_action, { action: 'more-info' })}>
      <div class="hd"><div class="ic">${stateIcon(st, c.icon)}</div>
        <div class="t"><div class="lbl m">${c.name || (st && st.attributes.friendly_name) || c.entity}</div><div class="v">${stateLabel(this._hass, st)}</div></div>
        ${sec ? html`<div class="r"><div class="lbl m">${c.secondary_name || sec.attributes.friendly_name}</div><div class="v2">${stateLabel(this._hass, sec)}</div></div>` : ''}</div>
      ${this.curved(st) ? this.curve(st, vals) : html`<div class="bars" aria-hidden="true">${bars.map((b) => html`<div style="height:${pct(b)}%"></div>`)}</div>`}</div>`;
  }
  getCardSize() { return 2; }
}

