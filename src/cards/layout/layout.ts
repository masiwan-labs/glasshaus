/* ------------------------------------------------------------------ */
/* 10. Mise en page (grille responsive pour une vue complète)          */
/* ------------------------------------------------------------------ */
export class GlassLayoutCard extends HTMLElement {
  declare _config: any;
  declare _els: any;
  declare _hass: any;
  declare _n: any;
  static getStubConfig() { return { columns: 4, mobile_columns: 2, cards: [] }; }
  setConfig(config) {
    if (!config || !Array.isArray(config.cards)) throw new Error('"cards" doit être une liste');
    this._config = config;
    this._build();
  }
  set hass(h) { this._hass = h; (this._els || []).forEach((el) => { el.hass = h; }); }
  async _create(cfg) {
    const { span, mobile_span: ms, row_span: rs, ...c } = cfg;
    let el;
    if (window.loadCardHelpers) {
      const helpers = await window.loadCardHelpers();
      el = helpers.createCardElement(c);
    } else {
      el = document.createElement(String(c.type).replace(/^custom:/, ''));
      el.setConfig(c);
    }
    el.style.setProperty('--span', span || 1);
    el.style.setProperty('--mspan', ms || Math.min(span || 1, this._config.mobile_columns || 2));
    el.style.setProperty('--rspan', rs || 1);
    el.style.setProperty('--gc-delay', `${Math.min(this._n = (this._n || 0) + 1, 14) * 35}ms`);
    if (this._hass) el.hass = this._hass;
    return el;
  }
  async _build() {
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    const c = this._config;
    this.shadowRoot.innerHTML = `<style>
      :host{display:block}
      .cq{container-type:inline-size}
      .g{display:grid;gap:${c.gap || 14}px;grid-template-columns:repeat(${c.columns || 4},minmax(0,1fr));grid-auto-flow:row dense;
        max-width:${c.max_width || 1240}px;margin:0 auto;padding:${c.padding || '16px 16px 110px'};box-sizing:border-box}
      .g>*{grid-column:span var(--span);grid-row:span var(--rspan);min-width:0}
      @container (max-width:${c.breakpoint || 760}px){.g{grid-template-columns:repeat(${c.mobile_columns || 2},minmax(0,1fr));max-width:480px}.g>*{grid-column:span var(--mspan);grid-row:auto}}
      </style><div class="cq"><div class="g"></div></div>`;
    this._els = await Promise.all(c.cards.map((x) => this._create(x)));
    const g = this.shadowRoot.querySelector<HTMLElement>('.g');
    this._els.forEach((el) => { if (this._hass) el.hass = this._hass; g.appendChild(el); });
  }
  getCardSize() { return 10; }
}
customElements.get('glass-layout-card') || customElements.define('glass-layout-card', GlassLayoutCard);

