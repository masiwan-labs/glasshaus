  /* ------------------------------------------------------------------ */
  /* 7. Scènes                                                           */
  /* ------------------------------------------------------------------ */
  class GlassScenesCard extends GlassBase {
    static getStubConfig() { return { scenes: [] }; }
    validate(c) { if (!Array.isArray(c.scenes)) throw new Error('"scenes" doit être une liste'); }
    watched() { return this._config.scenes.map((s) => (typeof s === 'string' ? s : s.entity)); }
    css() {
      return `.card{padding:12px 14px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;border-radius:calc(var(--_r) - 4px)}
      .t{flex:1;min-width:90px}.s{padding:9px 14px;background:var(--_chip);border:1px solid var(--_stroke);font-size:13px;font-weight:600;color:var(--_text);font-family:inherit}
      .s ha-icon{--mdc-icon-size:16px}.s.done{background:var(--_on);color:var(--_onT)}`;
    }
    template() {
      const c = this._config;
      const n = c.scenes.length;
      return `<div class="card"><div class="t"><div class="lbl m">${n} scène${n > 1 ? 's' : ''}</div><div class="name">${esc(c.title || 'Scènes')}</div></div>
        ${c.scenes.map((s, i) => {
          const cfg = typeof s === 'string' ? { entity: s } : s;
          const st = this.st(cfg.entity);
          return `<button class="pill s press" data-i="${i}">${icon(cfg.icon || 'mdi:play')}${esc(cfg.name || (st && st.attributes.friendly_name) || cfg.entity)}</button>`;
        }).join('')}</div>`;
    }
    bind() {
      this.shadowRoot.querySelectorAll('.s').forEach((el) => {
        const s = this._config.scenes[Number(el.dataset.i)];
        const cfg = typeof s === 'string' ? { entity: s } : s;
        bindPress(el, () => {
          runAction(this, this._hass, cfg.tap_action || { action: 'toggle' }, cfg.entity);
          el.classList.add('done');
          setTimeout(() => el.classList.remove('done'), 1200);
        }, () => runAction(this, this._hass, { action: 'more-info' }, cfg.entity));
      });
    }
    getCardSize() { return 1; }
  }

