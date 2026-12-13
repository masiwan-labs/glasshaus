import { GlassBase } from '../../socle/base.ts';
import { defaultIcon, esc, icon, stateLabel } from '../../socle/outils.ts';
/* ------------------------------------------------------------------ */
/* 8. Graphique / énergie                                              */
/* ------------------------------------------------------------------ */
export class GlassGraphCard extends GlassBase {
  declare _bars: any;
  declare _fetched: any;
  static getStubConfig() { return { entity: 'sensor.power', name: 'Consommation' }; }
  validate(c) { if (!c.entity) throw new Error('"entity" est requis'); }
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
      const res = await this._hass.callWS({
        type: 'history/history_during_period', start_time: start.toISOString(), end_time: end.toISOString(),
        entity_ids: [this._config.entity], minimal_response: true, no_attributes: true,
      });
      const pts = (res[this._config.entity] || []).map((p) => ({ t: (p.lu || p.last_updated) * (p.lu ? 1000 : 1), v: Number(p.s ?? p.state) })).filter((p) => Number.isFinite(p.v));
      const step = (hours * 3600e3) / n;
      const out = []; let last = pts.length ? pts[0].v : 0; let j = 0;
      for (let i = 0; i < n; i++) {
        const bEnd = +start + (i + 1) * step;
        const vals = [];
        while (j < pts.length && pts[j].t < bEnd) { vals.push(pts[j].v); last = pts[j].v; j++; }
        out.push(vals.length ? vals.reduce((x, y) => x + y, 0) / vals.length : last);
      }
      this._bars = out;
      this._render();
    } catch (e) { /* historique indisponible */ }
  }
  css() {
    return `.card{padding:16px;display:flex;flex-direction:column;gap:14px;height:100%;justify-content:space-between}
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
    return `<div class="card press" tabindex="0" role="button">
      <div class="hd"><div class="ic">${icon(c.icon || defaultIcon(st))}</div>
        <div class="t"><div class="lbl m">${esc(c.name || (st && st.attributes.friendly_name) || c.entity)}</div><div class="v">${esc(stateLabel(this._hass, st))}</div></div>
        ${sec ? `<div class="r"><div class="lbl m">${esc(c.secondary_name || sec.attributes.friendly_name)}</div><div class="v2">${esc(stateLabel(this._hass, sec))}</div></div>` : ''}</div>
      <div class="bars" aria-hidden="true">${bars.map((b) => `<div style="height:${pct(b)}%"></div>`).join('')}</div></div>`;
  }
  bind() { this.press(this.shadowRoot.querySelector<HTMLElement>('.card'), this._config.entity, this._config.tap_action, this._config.hold_action, { action: 'more-info' }); }
  getCardSize() { return 2; }
}

