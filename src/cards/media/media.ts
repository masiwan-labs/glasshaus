import { GlassBase } from '../../core/base.ts';
import { html, nothing } from 'lit';
import { icon, stateLabel } from '../../core/utils.ts';
import { pct, t } from '../../core/i18n.ts';
import { nowPlaying, playerIds } from '../../core/media.ts';
/* ------------------------------------------------------------------ */
/* 4. Media                                                            */
/* ------------------------------------------------------------------ */
export class GlassMediaCard extends GlassBase {
  static getStubConfig(hass) {
    return { entity: Object.keys(hass.states).find((id) => id.startsWith('media_player.')) || 'media_player.living_room_speaker' };
  }
  validate(c) { if (!c.entity) throw new Error(t('"{option}" is required', { option: 'entity (media_player.xxx)' })); }
  watched() { return playerIds(this._hass, this._config.entity, this._config.title_entity); }
  css() {
    return `.card{padding:calc(16px * var(--ghs-pad, 1));display:flex;flex-direction:column;justify-content:space-between;gap:16px;height:100%}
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
    .eq i{width:2px;height:100%;border-radius:1px;background:var(--_accent);transform-origin:bottom;animation:gh-eq 1.2s ease-in-out infinite}
    .eq i:nth-child(2){animation-delay:-.4s}.eq i:nth-child(3){animation-delay:-.8s}
    @keyframes gh-eq{0%,100%{transform:scaleY(.35)}50%{transform:scaleY(1)}}.pct{font-size:12px;font-weight:600;min-width:34px;text-align:right}`;
  }
  template() {
    const c = this._config;
    const st = this.st(c.entity);
    if (!st) return html`<div class="card">${t('Player not found: {entity}', { entity: c.entity })}</div>`;
    const a = st.attributes;
    const id = c.entity;
    const call = (s: string, d = {}) => this._hass.callService('media_player', s, { entity_id: id, ...d });
    const now = nowPlaying(this._hass, st, c.title_entity);
    const playing = now.playing;
    const title = now.title || (st.state === 'off' ? t('Off') : t('Nothing playing'));
    const sub = [c.name || a.friendly_name, now.artist || stateLabel(this._hass, st)].filter(Boolean).join(' · ');
    const pic = now.picture;
    const vol = a.volume_level != null ? Math.round(a.volume_level * 100) : null;
    const fw = vol != null ? this.fillW('v', vol) : null;
    const setVolume = (e: MouseEvent) => {
      const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
      call('volume_set', { volume_level: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) });
    };
    return html`<div class="card"><div class="glow"></div>
      <div class="top press" ${this.press(id, c.tap_action, c.hold_action, { action: 'more-info' })}><div class="ic">${icon(c.icon || (a.device_class === 'tv' ? 'mdi:television' : 'mdi:music'))}</div>
        <div class="t"><div class="lbl m">${playing ? html`<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>` : ''}${sub}</div><div class="title">${title}</div></div>
        <div class="disc ${playing ? 'spin' : ''}" style=${pic ? `background-image:url('${pic}')` : nothing}></div></div>
      <div class="ctl"><div class="grp">
        <button id="prev" aria-label=${t('Previous')} @click=${() => call('media_previous_track')}>${icon('mdi:skip-previous')}</button>
        <button id="play" aria-label=${playing ? t('Pause') : t('Play')} @click=${() => call('media_play_pause')}>${icon(playing ? 'mdi:pause' : 'mdi:play')}</button>
        <button id="next" aria-label=${t('Next')} @click=${() => call('media_next_track')}>${icon('mdi:skip-next')}</button></div>
        ${fw ? html`<div class="vol" id="vol" role="slider" aria-label=${t('Volume')} aria-valuenow=${vol} @click=${setVolume}><div style="width:${fw.from}%;background:var(--_text)" data-w="${fw.w}%"></div></div><span class="pct m">${pct(vol)}</span>` : ''}
      </div></div>`;
  }
  getCardSize() { return 3; }
}

