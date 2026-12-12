  /* ------------------------------------------------------------------ */
  /* 9. Navigation                                                       */
  /* ------------------------------------------------------------------ */
  class GlassNavCard extends GlassBase {
    static getStubConfig() { return { items: [{ icon: 'mdi:home', path: '/lovelace/0', name: 'Accueil' }] }; }
    validate(c) { if (!Array.isArray(c.items)) throw new Error('"items" doit être une liste'); }
    constructor() { super(); this._loc = () => this._render(); }
    connectedCallback() { window.addEventListener('location-changed', this._loc); window.addEventListener('popstate', this._loc); }
    disconnectedCallback() { window.removeEventListener('location-changed', this._loc); window.removeEventListener('popstate', this._loc); }
    shouldUpdate() { return false; }
    css() {
      const f = this._config.floating !== false;
      return `:host{${f ? 'height:0;' : ''}}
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
      this.shadowRoot.querySelectorAll('.rb').forEach((el) => {
        const it = this._config.items[Number(el.dataset.i)];
        bindPress(el, () => runAction(this, this._hass, it.tap_action || { action: 'navigate', navigation_path: it.path }, it.entity),
          it.entity ? () => runAction(this, this._hass, { action: 'more-info' }, it.entity) : null);
      });
    }
    getCardSize() { return 0; }
  }

