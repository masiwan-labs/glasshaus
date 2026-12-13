import { GlassBase } from '../../socle/base.ts';
import { html, nothing } from 'lit';
import { appui } from '../../socle/lit.ts';
import { icon, runAction } from '../../socle/outils.ts';
/* ------------------------------------------------------------------ */
/* 9. Navigation                                                       */
/* ------------------------------------------------------------------ */
export class GlassNavCard extends GlassBase {
  declare _loc: any;
  static getStubConfig() { return { items: [{ icon: 'mdi:home', path: '/lovelace/0', name: 'Accueil' }] }; }
  validate(c) { if (!Array.isArray(c.items)) throw new Error('"items" doit être une liste'); }
  constructor() { super(); this._loc = () => { this.requestUpdate(); requestAnimationFrame(() => this.requestUpdate()); }; }
  /* Chaque vue a sa propre barre et Home Assistant garde les vues en cache :
     l'icône active est recalculée à chaque retour sur la vue, pas seulement au premier affichage. */
  connectedCallback() { super.connectedCallback(); window.addEventListener('location-changed', this._loc); window.addEventListener('popstate', this._loc); this.requestUpdate(); }
  disconnectedCallback() { super.disconnectedCallback(); window.removeEventListener('location-changed', this._loc); window.removeEventListener('popstate', this._loc); }
  /* Les changements d'état de Home Assistant ne changent rien à la barre : seule l'adresse compte */
  aRedessiner() { return false; }
  css() {
    const f = this._config.floating !== false;
    /* Pas d'animation d'entrée : un transform sur :host déplace la barre fixe (elle « flotte » au changement de vue) */
    return `:host{${f ? 'height:0;' : ''}}:host(.gc-enter){animation:none}
    .wrap{display:flex;justify-content:center;${f ? 'position:fixed;left:0;right:0;bottom:calc(16px + env(safe-area-inset-bottom));z-index:5;pointer-events:none' : ''}}
    nav.card{display:flex;gap:4px;padding:8px;border-radius:999px;pointer-events:auto;max-width:calc(100vw - 24px);overflow-x:auto;scrollbar-width:none}
    nav .rb{width:46px;height:46px;background:none;border:0}nav .rb.cur{background:var(--_accent);color:var(--_accentT)}`;
  }
  current(path) {
    const p = window.__glassDemo ? window.__glassDemo.path : location.pathname;
    return p === path || (path && p.startsWith(path + '/'));
  }
  template() {
    return html`<div class="wrap"><nav class="card">${this._config.items.map((it) => {
      const cur = !!this.current(it.path);
      return html`<button class="rb ${cur ? 'cur' : ''}" aria-label=${it.name || it.path} aria-current=${cur ? 'page' : nothing}
        ${appui(() => runAction(this, this._hass, it.tap_action || { action: 'navigate', navigation_path: it.path }, it.entity),
          it.entity ? () => runAction(this, this._hass, { action: 'more-info' }, it.entity) : null)}>${icon(it.icon)}</button>`;
    })}</nav></div>`;
  }
  getCardSize() { return 0; }
}

