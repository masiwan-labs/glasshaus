  /* ------------------------------------------------------------------ */
  /* 4. Média                                                            */
  /* ------------------------------------------------------------------ */
  class GlassMediaCard extends GlassBase {
    static getStubConfig(hass) {
      return { entity: Object.keys(hass.states).find((id) => id.startsWith('media_player.')) || 'media_player.salon' };
    }
    validate(c) { if (!c.entity) throw new Error('"entity" (media_player.xxx) est requis'); }
    watched() { return [this._config.entity]; }
    css() {
      return `.card{padding:16px;display:flex;flex-direction:column;justify-content:space-between;gap:16px;height:100%}
      .glow{position:absolute;right:-30px;top:-30px;width:200px;height:200px;border-radius:50%;background:radial-gradient(circle,var(--_glow),transparent 70%);pointer-events:none}
      .top{display:flex;gap:12px;align-items:center;position:relative}.top .ic{border-radius:14px;width:48px;height:48px}
      .t{flex:1;min-width:0}.title{font-size:20px;font-weight:700;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .disc{width:${this._config.large_art ? 110 : 68}px;height:${this._config.large_art ? 110 : 68}px;border-radius:50%;border:6px solid rgba(0,0,0,.45);flex:none;
        background:conic-gradient(from 40deg,#6b4c8a,#d58a5a,#3a5f8a,#6b4c8a);background-size:cover;background-position:center;box-shadow:0 8px 24px rgba(0,0,0,.35)}
      .disc.spin{animation:spin 18s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}
      .ctl{display:flex;align-items:center;gap:12px;position:relative}
      .grp{display:flex;border-radius:999px;background:var(--_chip);border:1px solid var(--_stroke);overflow:hidden}
      .grp button{width:46px;height:44px;background:none;border:0;color:var(--_text);cursor:pointer;display:flex;align-items:center;justify-content:center}
      .grp button+button{border-left:1px solid var(--_stroke)}.grp ha-icon{--mdc-icon-size:20px}
      .vol{flex:1;height:6px;border-radius:3px;background:var(--_chip);cursor:pointer;position:relative}
      .vol::before{content:'';position:absolute;inset:-10px 0}
      .vol div{height:100%;border-radius:3px;background:var(--_text);transition:width .5s ease}
      .eq{display:inline-flex;align-items:flex-end;gap:2px;height:10px;margin-right:6px;vertical-align:-1px}
      .eq i{width:2px;height:100%;border-radius:1px;background:var(--_accent);transform-origin:bottom;animation:gc-eq 1.2s ease-in-out infinite}
      .eq i:nth-child(2){animation-delay:-.4s}.eq i:nth-child(3){animation-delay:-.8s}
      @keyframes gc-eq{0%,100%{transform:scaleY(.35)}50%{transform:scaleY(1)}}.pct{font-size:12px;font-weight:600;min-width:34px;text-align:right}`;
    }
    template() {
      const c = this._config;
      const st = this.st(c.entity);
      if (!st) return `<div class="card">Lecteur introuvable : ${esc(c.entity)}</div>`;
      const a = st.attributes;
      const playing = st.state === 'playing';
      const title = a.media_title || (st.state === 'off' ? 'Éteint' : 'Rien en lecture');
      const sub = [c.name || a.friendly_name, a.media_artist || stateLabel(this._hass, st)].filter(Boolean).join(' · ');
      const pic = a.entity_picture_local || a.entity_picture;
      const vol = a.volume_level != null ? Math.round(a.volume_level * 100) : null;
      return `<div class="card"><div class="glow"></div>
        <div class="top"><div class="ic">${icon(c.icon || (a.device_class === 'tv' ? 'mdi:television' : 'mdi:music'))}</div>
          <div class="t"><div class="lbl m">${playing ? '<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>' : ''}${esc(sub)}</div><div class="title">${esc(title)}</div></div>
          <div class="disc ${playing ? 'spin' : ''}" ${pic ? `style="background-image:url('${esc(pic)}')"` : ''}></div></div>
        <div class="ctl"><div class="grp">
          <button id="prev" aria-label="Précédent">${icon('mdi:skip-previous')}</button>
          <button id="play" aria-label="${playing ? 'Pause' : 'Lecture'}">${icon(playing ? 'mdi:pause' : 'mdi:play')}</button>
          <button id="next" aria-label="Suivant">${icon('mdi:skip-next')}</button></div>
          ${vol != null ? `<div class="vol" id="vol" role="slider" aria-label="Volume" aria-valuenow="${vol}"><div ${this.fillW('v', vol, 'var(--_text)')}></div></div><span class="pct m">${vol} %</span>` : ''}
        </div></div>`;
    }
    bind() {
      const id = this._config.entity;
      const call = (s, d = {}) => this._hass.callService('media_player', s, { entity_id: id, ...d });
      const $ = (s) => this.shadowRoot.getElementById(s);
      $('prev') && $('prev').addEventListener('click', () => call('media_previous_track'));
      $('play') && $('play').addEventListener('click', () => call('media_play_pause'));
      $('next') && $('next').addEventListener('click', () => call('media_next_track'));
      const vol = $('vol');
      if (vol) vol.addEventListener('click', (e) => {
        const r = vol.getBoundingClientRect();
        call('volume_set', { volume_level: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) });
      });
      const top = this.shadowRoot.querySelector('.top');
      if (top) { top.classList.add('press'); this.press(top, id, this._config.tap_action, this._config.hold_action, { action: 'more-info' }); }
    }
    getCardSize() { return 3; }
  }

