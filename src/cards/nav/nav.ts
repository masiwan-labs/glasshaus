import { GlassBase } from '../../core/base.ts';
import { html, nothing } from 'lit';
import { press } from '../../core/lit.ts';
import { icon, runAction } from '../../core/utils.ts';
import { t } from '../../core/i18n.ts';
import { bars } from './bars.ts';
/* ------------------------------------------------------------------ */
/* 9. Navigation                                                       */
/* ------------------------------------------------------------------ */
export class GlassNavCard extends GlassBase {
  declare _loc: any;
  static getStubConfig() { return { items: [{ icon: 'mdi:home', path: '/lovelace/0', name: t('Home page') }] }; }
  validate(c) { if (!Array.isArray(c.items)) throw new Error(t('"{option}" must be a list', { option: 'items' })); }
  constructor() { super(); this._loc = () => { this.requestUpdate(); requestAnimationFrame(() => this.requestUpdate()); }; }
  /* Each view has its own bar and Home Assistant caches views:
     the active icon is recomputed every time the view comes back, not only on first display. */
  connectedCallback() { super.connectedCallback(); bars.add(this); window.addEventListener('location-changed', this._loc); window.addEventListener('popstate', this._loc); this.requestUpdate(); }
  disconnectedCallback() { super.disconnectedCallback(); bars.delete(this); window.removeEventListener('location-changed', this._loc); window.removeEventListener('popstate', this._loc); }
  /* Home Assistant state changes don't affect the bar: only the address matters */
  needsRedraw() { return false; }
  css() {
    const f = this._config.floating !== false;
    /* No entrance animation: a transform on :host moves the fixed bar (it would "float" when the view changes) */
    /* --gh-mic: room kept on the right for the microphone; --gh-nav-opacity: the bar gives way while the voice command is open (shell/voice.ts) */
    return `:host{${f ? 'height:0;' : ''}}:host(.gh-enter){animation:none}
    .wrap{display:flex;justify-content:center;${f ? 'position:fixed;left:0;right:0;bottom:calc(16px + env(safe-area-inset-bottom));z-index:5;pointer-events:none;' : ''}padding-right:var(--gh-mic,0px)}
    nav.card{display:flex;gap:4px;padding:8px;border-radius:999px;pointer-events:auto;max-width:calc(100vw - 24px - var(--gh-mic,0px));overflow-x:auto;scrollbar-width:none;opacity:var(--gh-nav-opacity,1);transition:opacity .25s}
    nav .rb{width:46px;height:46px;background:none;border:0;color:var(--_text)}nav .rb.cur{background:var(--_accent);color:var(--_accentT)}`;
  }
  current(path) {
    const p = window.__glasshausDemo ? window.__glasshausDemo.path : location.pathname;
    return p === path || (path && p.startsWith(path + '/'));
  }
  template() {
    return html`<div class="wrap"><nav class="card frost">${this._config.items.map((it) => {
      const cur = !!this.current(it.path);
      return html`<button class="rb ${cur ? 'cur' : ''}" aria-label=${it.name || it.path} aria-current=${cur ? 'page' : nothing}
        ${press(() => runAction(this, this._hass, it.tap_action || { action: 'navigate', navigation_path: it.path }, it.entity),
          it.entity ? () => runAction(this, this._hass, { action: 'more-info' }, it.entity) : null)}>${icon(it.icon)}</button>`;
    })}</nav></div>`;
  }
  getCardSize() { return 0; }
}

