  /* ------------------------------------------------------------------ */
  /* Classe de base                                                      */
  /* ------------------------------------------------------------------ */
  class GlassBase extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
    }
    setConfig(config) {
      if (!config) throw new Error('Configuration manquante');
      this.validate(config);
      this._config = { ...config };
      this._render();
    }
    validate() {}
    set hass(hass) {
      const old = this._hass;
      this._hass = hass;
      if (!old || this.shouldUpdate(old, hass)) this._render();
      if (POPUP && POPUP.isOpen) POPUP.hass = hass;
      this.hassChanged(old, hass);
    }
    get hass() { return this._hass; }
    hassChanged() {}
    watched() { return []; }
    shouldUpdate(o, n) {
      return this.watched().some((id) => o.states[id] !== n.states[id]) || (o.themes && n.themes && o.themes.darkMode !== n.themes.darkMode);
    }
    st(id) { return id && this._hass ? this._hass.states[id] : undefined; }
    getCardSize() { return 2; }
    /* Taille par défaut dans une vue en sections (grille de 12 colonnes) : pleine largeur,
       sauf les petites cards (static colonnes = 6). Réglable ensuite dans l'onglet Disposition. */
    getGridOptions() { return { columns: this.constructor.colonnes || 12 }; }
    css() { return ''; }
    _render() {
      if (!this._config || !this._hass) return;
      if (this._drag) { this._pending = true; return; }
      const ids = this.watched();
      const last = this._last || {};
      this._chg = new Map();
      if (this._last) ids.forEach((id) => { const st = this._hass.states[id]; if (st && last[id] !== undefined && last[id] !== st.state) this._chg.set(id, [last[id], st.state]); });
      this._last = Object.fromEntries(ids.map((id) => [id, this._hass.states[id] && this._hass.states[id].state]));
      this.shadowRoot.innerHTML = `<style>${BASE_CSS}${this.css()}</style>${this.template()}`;
      this.bind();
      if (window.GlassCards && window.GlassCards.animations === false) this.classList.add('noanim');
      if (!this._entered) {
        this._entered = true;
        this.classList.add('gc-enter');
        setTimeout(() => this.classList.remove('gc-enter'), 1200);
      }
      /* Les animations continues reprennent là où elles en étaient après un rafraîchissement */
      const ph = `-${Math.round(performance.now())}ms`;
      this.shadowRoot.querySelectorAll('.spin,.moving').forEach((el) => el.style.setProperty('--ph', ph));
      this.shadowRoot.querySelectorAll('[data-tf]').forEach((el) => requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transform = el.dataset.tf; })));
      this.shadowRoot.querySelectorAll('[data-w]').forEach((el) => requestAnimationFrame(() => requestAnimationFrame(() => { el.style.width = el.dataset.w; })));
    }
    /* Classe d'animation pour une entité qui vient de changer d'état */
    anim(id) {
      const st = this.st(id);
      if (!st) return '';
      const d = domainOf(id); const a = st.attributes;
      let c = '';
      if (d === 'fan' && st.state === 'on') c += ` spin${(a.percentage ?? 50) >= 67 ? ' fast' : (a.percentage ?? 50) < 34 ? ' slow' : ''}`;
      if (d === 'vacuum' && st.state === 'cleaning') c += ' moving';
      const ch = this._chg && this._chg.get(id);
      if (!ch) return c;
      const [, now] = ch;
      if (d === 'lock') return `${c} chg-lock`;
      if (d === 'cover') return c;
      return `${c} ${isActive(st) ? 'chg-on' : 'chg-off'}`;
    }
    /* Largeur animée : part de la valeur précédente */
    fillW(key, w, bg) {
      this._fw = this._fw || {};
      const from = this._fw[key] ?? w;
      this._fw[key] = w;
      return `style="width:${from}%;background:${bg}" data-w="${w}%"`;
    }
    bind() {}
    press(el, entityId, tap, hold, defTap) {
      bindPress(
        el,
        () => runAction(this, this._hass, tap || defTap, entityId),
        () => runAction(this, this._hass, hold || { action: 'more-info' }, entityId),
      );
    }
  }

