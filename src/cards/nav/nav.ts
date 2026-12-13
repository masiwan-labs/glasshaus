import { GlassBase } from '../../socle/base.ts';
import { bindPress, esc, icon, runAction } from '../../socle/outils.ts';
/* ------------------------------------------------------------------ */
/* 9. Navigation                                                       */
/* ------------------------------------------------------------------ */
export class GlassNavCard extends GlassBase {
  declare _loc: any;
  static getStubConfig() { return { items: [{ icon: 'mdi:home', path: '/lovelace/0', name: 'Accueil' }] }; }
  validate(c) { if (!Array.isArray(c.items)) throw new Error('"items" doit être une liste'); }
  constructor() { super(); this._loc = () => { this._mark(); requestAnimationFrame(() => this._mark()); }; }
  /* Chaque vue a sa propre barre et Home Assistant garde les vues en cache :
     l'icône active est recalculée à chaque retour sur la vue, pas seulement au premier affichage. */
  connectedCallback() { window.addEventListener('location-changed', this._loc); window.addEventListener('popstate', this._loc); this._mark(); }
  disconnectedCallback() { window.removeEventListener('location-changed', this._loc); window.removeEventListener('popstate', this._loc); }
  shouldUpdate() { return false; }
  /* Met à jour l'icône active sans tout redessiner */
  _mark() {
    if (!this._config || !this.shadowRoot) return;
    this.shadowRoot.querySelectorAll<HTMLElement>('.rb').forEach((el) => {
      const on = this.current(this._config.items[Number(el.dataset.i)].path);
      el.classList.toggle('cur', !!on);
      if (on) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
    });
  }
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
    return `<div class="wrap"><nav class="card">${this._config.items.map((it, i) => `<button class="rb ${this.current(it.path) ? 'cur' : ''}" data-i="${i}" aria-label="${esc(it.name || it.path)}" ${this.current(it.path) ? 'aria-current="page"' : ''}>${icon(it.icon)}</button>`).join('')}</nav></div>`;
  }
  bind() {
    this.shadowRoot.querySelectorAll<HTMLElement>('.rb').forEach((el) => {
      const it = this._config.items[Number(el.dataset.i)];
      bindPress(el, () => runAction(this, this._hass, it.tap_action || { action: 'navigate', navigation_path: it.path }, it.entity),
        it.entity ? () => runAction(this, this._hass, { action: 'more-info' }, it.entity) : null);
    });
  }
  getCardSize() { return 0; }
}

