import { LitElement, html } from 'lit';
import type { CardConfig, Hass } from '../../types.ts';
import { t } from '../../core/i18n.ts';
/* ------------------------------------------------------------------ */
/* 10. Layout (responsive grid for a full view)                        */
/* ------------------------------------------------------------------ */
export class GlassLayoutCard extends LitElement {
  declare _config: CardConfig;
  declare _els: HTMLElement[];
  declare _hass: Hass;
  declare _n: number;
  declare _sheet: CSSStyleSheet | undefined;
  static getStubConfig() { return { columns: 4, mobile_columns: 2, cards: [] }; }
  setConfig(config: CardConfig) {
    if (!config || !Array.isArray(config.cards)) throw new Error(t('"{option}" must be a list', { option: 'cards' }));
    this._config = config;
    this._build();
  }
  set hass(h: Hass) { this._hass = h; (this._els || []).forEach((el: any) => { el.hass = h; }); }
  async _create(cfg: CardConfig) {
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
    el.style.setProperty('--gh-delay', `${Math.min(this._n = (this._n || 0) + 1, 14) * 35}ms`);
    if (this._hass) el.hass = this._hass;
    return el;
  }
  /* The grid depends on the config (columns, spacing, width at which it switches to mobile) */
  css() {
    const c = this._config;
    return `:host{display:block}
      .cq{container-type:inline-size}
      .g{display:grid;gap:${c.gap || 14}px;grid-template-columns:repeat(${c.columns || 4},minmax(0,1fr));grid-auto-flow:row dense;
        max-width:${c.max_width || 1240}px;margin:0 auto;padding:${c.padding || '16px 16px 110px'};box-sizing:border-box}
      .g>*{grid-column:span var(--span);grid-row:span var(--rspan);min-width:0}
      @container (max-width:${c.breakpoint || 760}px){.g{grid-template-columns:repeat(${c.mobile_columns || 2},minmax(0,1fr));max-width:480px}.g>*{grid-column:span var(--mspan);grid-row:auto}}`;
  }
  async _build() {
    const c = this._config;
    this._els = [];
    this.requestUpdate();
    await this.updateComplete;
    if (!this._sheet) {
      this._sheet = new CSSStyleSheet();
      this.shadowRoot!.adoptedStyleSheets = [this._sheet];
    }
    this._sheet.replaceSync(this.css());
    const els = await Promise.all(c.cards.map((x: CardConfig) => this._create(x)));
    els.forEach((el: any) => { if (this._hass) el.hass = this._hass; });
    this._els = els;
    this.requestUpdate();
  }
  protected render() {
    return html`<div class="cq"><div class="g">${this._els || []}</div></div>`;
  }
  getCardSize() { return 10; }
}
customElements.get('glasshaus-layout-card') || customElements.define('glasshaus-layout-card', GlassLayoutCard);
