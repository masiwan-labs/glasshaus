import { GlassBase } from '../../core/base.ts';
import { html } from 'lit';
import { defaultIcon, icon, stateLabel } from '../../core/utils.ts';
import { t } from '../../core/i18n.ts';
/* ------------------------------------------------------------------ */
/* 8. Graph / energy                                                   */
/* ------------------------------------------------------------------ */
export class GlassGraphCard extends GlassBase {
  declare _bars: any;
  declare _fetched: any;
  static getStubConfig() { return { entity: 'sensor.power', name: t('Energy') }; }
  validate(c) { if (!c.entity) throw new Error(t('"{option}" is required', { option: 'entity' })); }
  constructor() { super(); this._bars = null; }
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
      this.redraw();
    } catch (e) { /* historique indisponible */ }
  }
  css() {
    return `.card{padding:calc(16px * var(--ghs-pad, 1));display:flex;flex-direction:column;gap:14px;height:100%;justify-content:space-between}
    .hd{display:flex;align-items:center;gap:12px}.hd .ic{color:var(--_on)}.t{flex:1;min-width:0}.v{font-size:22px;font-weight:800}
    .r{text-align:right}.r .v2{font-size:15px;font-weight:700}
    .bars{display:flex;align-items:flex-end;gap:4px;height:${this._config.graph_height || 56}px}
    .bars div{flex:1;border-radius:3px;background:var(--_accent);opacity:.75;min-height:3px;transition:height .4s}
    .bars div:last-child{opacity:1}`;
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
      <div class="hd"><div class="ic">${icon(c.icon || defaultIcon(st))}</div>
        <div class="t"><div class="lbl m">${c.name || (st && st.attributes.friendly_name) || c.entity}</div><div class="v">${stateLabel(this._hass, st)}</div></div>
        ${sec ? html`<div class="r"><div class="lbl m">${c.secondary_name || sec.attributes.friendly_name}</div><div class="v2">${stateLabel(this._hass, sec)}</div></div>` : ''}</div>
      <div class="bars" aria-hidden="true">${bars.map((b) => html`<div style="height:${pct(b)}%"></div>`)}</div></div>`;
  }
  getCardSize() { return 2; }
}

