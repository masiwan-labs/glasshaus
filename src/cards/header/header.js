  /* ------------------------------------------------------------------ */
  /* 1. En-tête d'accueil                                                */
  /* ------------------------------------------------------------------ */
  const countMatching = (hass, def) => {
    const dom = def.domain;
    const wanted = def.state ? [].concat(def.state) : {
      light: ['on'], switch: ['on'], fan: ['on'], lock: ['unlocked', 'open', 'jammed'], cover: ['open', 'opening'], person: ['home'],
      media_player: ['playing'], binary_sensor: ['on'], climate: ['heat', 'cool', 'heat_cool', 'auto'],
    }[dom] || ['on'];
    const ids = def.entities ? def.entities : Object.keys(hass.states).filter((id) => domainOf(id) === dom);
    return { ids, n: ids.filter((id) => hass.states[id] && wanted.includes(hass.states[id].state)).length };
  };

  class GlassHeaderCard extends GlassBase {
    static getStubConfig() { return { title: 'Maison' }; }
    watched() {
      return (this._config.badges || []).flatMap((b) => (b.entity ? [b.entity] : countMatching(this._hass, b).ids));
    }
    greeting() {
      const h = new Date().getHours();
      const base = h < 5 ? 'Bonne nuit' : h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir';
      const name = this._config.name || (this._hass.user && this._hass.user.name);
      return this._config.subtitle || this._config.greeting || (name ? `${base}, ${name}` : base);
    }
    css() {
      return `.card{display:flex;align-items:center;gap:12px;padding:12px;border-radius:calc(var(--_r) - 2px)}
      .t{flex:1;min-width:0} h1{margin:0;font-size:19px;font-weight:700;line-height:1.2}
      .badges{display:flex;gap:6px}
      .badge{display:flex;align-items:center;gap:6px;padding:8px 12px;border-radius:999px;background:var(--_chip);font-weight:700;font-size:14px}
      .badge ha-icon{--mdc-icon-size:18px}.badge.warn ha-icon{color:var(--_heatI)}.badge.ok ha-icon{color:var(--_okI)}`;
    }
    template() {
      const c = this._config;
      const badges = (c.badges || []).map((b, i) => {
        if (b.entity) {
          const st = this.st(b.entity);
          const warn = st && ['unlocked', 'open', 'on'].includes(st.state) && ['lock', 'binary_sensor', 'cover'].includes(domainOf(b.entity));
          return `<div class="badge press ${warn ? 'warn' : ''}" data-i="${i}" tabindex="0" role="button">${icon(b.icon || defaultIcon(st))}${b.show_state === false ? '' : esc(stateLabel(this._hass, st))}</div>`;
        }
        const { n } = countMatching(this._hass, b);
        if (!n && b.hide_if_zero !== false) return '';
        return `<div class="badge press ${b.color || 'warn'}" data-i="${i}" tabindex="0" role="button">${icon(b.icon || 'mdi:alert-circle-outline')}${n}</div>`;
      }).join('');
      return `<div class="card">
        <div class="ic press" id="home" tabindex="0" role="button" aria-label="Accueil">${icon(c.icon || 'mdi:home')}</div>
        <div class="t"><div class="lbl m">${esc(this.greeting())}</div><h1>${esc(c.title || 'Maison')}</h1></div>
        <div class="badges">${badges}</div></div>`;
    }
    bind() {
      const c = this._config;
      const home = this.shadowRoot.getElementById('home');
      bindPress(home, () => runAction(this, this._hass, c.tap_action || { action: 'navigate', navigation_path: c.home_path || '/lovelace/0' }));
      this.shadowRoot.querySelectorAll('.badge').forEach((el) => {
        const b = c.badges[Number(el.dataset.i)];
        this.press(el, b.entity, b.tap_action, b.hold_action, { action: 'more-info' });
      });
    }
    getCardSize() { return 1; }
  }

