import { GlassBase } from '../../core/base.ts';
import { html, nothing, type PropertyValues } from 'lit';
import { icon, stateLabel } from '../../core/utils.ts';
import { pct, t } from '../../core/i18n.ts';
import { stopEvents } from '../../core/lit.ts';
import { appIcon } from '../../core/media-apps.ts';
import { clock, nowPlaying, playerCan, playerIds, progressOf } from '../../core/media.ts';
/* ------------------------------------------------------------------ */
/* 4. Media                                                            */
/* ------------------------------------------------------------------ */
export class GlassMediaCard extends GlassBase {
  /** Bar under the finger, then for a moment after the release (the player takes a while to answer): 0 to 100 */
  declare _held: { bar: string; v: number; down: boolean } | null;
  declare _release: ReturnType<typeof setTimeout> | undefined;
  /** Makes the position move forward while it plays */
  declare _tick: ReturnType<typeof setInterval> | undefined;
  static getStubConfig(hass) {
    return { entity: Object.keys(hass.states).find((id) => id.startsWith('media_player.')) || 'media_player.living_room_speaker' };
  }
  validate(c) { if (!c.entity) throw new Error(t('"{option}" is required', { option: 'entity (media_player.xxx)' })); }
  watched() { return playerIds(this._hass, this._config.entity, this._config.title_entity); }
  disconnectedCallback() { super.disconnectedCallback(); clearInterval(this._tick); this._tick = undefined; clearTimeout(this._release); this._held = null; }
  connectedCallback() { super.connectedCallback(); if (this._config && this._hass) this.requestUpdate(); }
  css() {
    const disc = this._config.large_art ? 110 : 68;
    return `:host{container-type:inline-size}
    .card{padding:calc(16px * var(--ghs-pad, 1));display:flex;flex-direction:column;justify-content:space-between;gap:16px;height:100%}
    .glow{position:absolute;right:-30px;top:-30px;width:200px;height:200px;border-radius:50%;background:radial-gradient(circle,var(--_glow),transparent 70%);pointer-events:none}
    .top{display:flex;gap:12px;align-items:center;position:relative}.top .ic{border-radius:14px;width:48px;height:48px}
    .t{flex:1;min-width:0}.title{font-size:20px;font-weight:700;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .line{display:flex;align-items:center;gap:8px}.sub{flex:0 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .disc{width:${disc}px;height:${disc}px;border-radius:50%;border:6px solid rgba(0,0,0,.45);flex:none;
      background:conic-gradient(from 40deg,#6b4c8a,#d58a5a,#3a5f8a,#6b4c8a);background-size:cover;background-position:center;box-shadow:0 8px 24px rgba(0,0,0,.35)}
    .disc.spin{animation:spin 18s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}
    .bottom{display:flex;flex-direction:column;gap:12px;position:relative}
    .ctl{display:flex;flex-wrap:wrap;align-items:center;gap:12px}
    .grp{display:flex;border-radius:999px;background:var(--_chip);border:1px solid var(--_line);overflow:hidden}
    .grp button{width:46px;height:44px;background:none;border:0;color:var(--_text);cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}
    .grp button+button{border-left:1px solid var(--_line)}.grp ha-icon,.mute ha-icon{--mdc-icon-size:20px}
    .grp button:focus-visible,.mute:focus-visible,.bar:focus-visible{outline:2px solid var(--_accent);outline-offset:-2px}
    .volume{flex:1;min-width:130px;display:flex;align-items:center;gap:8px}
    .mute{width:36px;height:44px;flex:none;margin-left:-6px;background:none;border:0;padding:0;color:var(--_text);cursor:pointer;display:flex;align-items:center;justify-content:center}
    /* The bar is thin, the zone the finger can grab is as tall as a button */
    .bar{flex:1;height:44px;display:flex;align-items:center;cursor:pointer;touch-action:pan-y;-webkit-tap-highlight-color:transparent}
    .bar.fixed{cursor:default}
    .rail{position:relative;width:100%;height:6px;border-radius:3px;background:var(--_track);transition:height .15s}
    .rail div{height:100%;border-radius:3px;background:var(--_text);transition:width .4s ease}
    .bar.down .rail{height:10px;border-radius:5px}.bar.down .rail div{transition:none;border-radius:5px}
    /* The volume has the round button of the sliders in the details windows, in small: the thin bar stays light on the card */
    .knob{--k:18px}.knob .rail div{width:calc(var(--k) / 2 + (100% - var(--k)) * var(--v) / 100);background:color-mix(in srgb,var(--_text) 60%,transparent);transition:none}
    .knob .rail b{position:absolute;top:50%;left:calc((100% - var(--k)) * var(--v) / 100);width:var(--k);height:var(--k);margin-top:calc(var(--k) / -2);border-radius:50%;background:#fff;box-shadow:0 1px 5px rgba(0,0,0,.35),0 0 0 .5px rgba(0,0,0,.12)}
    .knob.down .rail{height:6px}
    .prog{display:flex;align-items:center;gap:10px}.prog .bar{height:32px}.prog .rail div{background:var(--_accent);transition:none}
    .time,.pct{font-size:12px;font-weight:600;font-variant-numeric:tabular-nums}
    /* A fixed width: the bar must not move under the finger when the time gets longer */
    .time{min-width:var(--w);flex:none}.time:last-child{text-align:right}.pct{min-width:34px;text-align:right}
    .eq{display:inline-flex;align-items:flex-end;gap:2px;height:10px;margin-right:6px;vertical-align:-1px}
    .eq i{width:2px;height:100%;border-radius:1px;background:var(--_accent);transform-origin:bottom;animation:gh-eq 1.2s ease-in-out infinite}
    .eq i:nth-child(2){animation-delay:-.4s}.eq i:nth-child(3){animation-delay:-.8s}
    @keyframes gh-eq{0%,100%{transform:scaleY(.35)}50%{transform:scaleY(1)}}
    /* Video: one row with the picture, the title and one button; the rest is in the details panel */
    .card.video{cursor:pointer;justify-content:center}
    .video .foot{display:flex;align-items:center;gap:14px;position:relative}
    .video .title{white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;font-size:16px;line-height:1.25;margin-top:2px}
    .foot .ic{border-radius:14px;width:48px;height:48px}
    .thumb{width:104px;aspect-ratio:16/9;flex:none;border-radius:12px;background-size:cover;background-position:center;box-shadow:0 4px 14px rgba(0,0,0,.25)}
    .round{width:48px;height:48px;flex:none;border-radius:50%;border:1px solid var(--_line);background:var(--_chip);color:var(--_text);cursor:pointer;padding:0;display:flex;align-items:center;justify-content:center;transition:transform .15s}
    .round:active{transform:scale(.94)}.round:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}.round ha-icon{--mdc-icon-size:24px}
    .thin{position:absolute;left:0;right:0;bottom:0;height:4px;background:rgba(var(--_fg),.14)}.thin div{height:100%;background:var(--_accent)}
    @container (max-width:280px){.top .ic,.foot .ic,.thumb{display:none}.video .foot{gap:8px}.round{width:40px;height:40px}}
    /* One line: the artwork, the title and play/pause */
    .card.one{flex-direction:row;align-items:center;gap:10px;height:auto;min-height:60px;padding:8px 10px;border-radius:calc(var(--_r) - 6px)}
    .one .top{flex:1;min-width:0;gap:10px}.one .top .ic{display:flex;width:44px;height:44px;border-radius:12px;background-size:cover;background-position:center}
    .one .title{font-size:15px}.one .lbl{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.one .rb{position:relative;flex:none;width:42px;height:42px}`;
  }

  /** A bar to drag, or to move with the arrow keys. set: absent when the player can't do it */
  bar(key: string, value: number, label: string, text: (v: number) => string, set?: (v: number) => void) {
    const held = this._held?.bar === key ? this._held : null;
    const v = held ? held.v : value;
    const knob = key === 'vol' && !!set;
    const rail = html`<div class="rail"><div style=${knob ? nothing : `width:${v}%`}></div>${knob ? html`<b></b>` : ''}</div>`;
    if (!set) return html`<div class="bar fixed" id=${key} role="progressbar" aria-label=${label} aria-valuenow=${Math.round(v)} aria-valuetext=${text(v)}>${rail}</div>`;
    const at = (e: PointerEvent) => {
      const r = (e.currentTarget as HTMLElement).getBoundingClientRect(), edge = knob ? 9 : 0; // the round button stays under the finger
      return Math.max(0, Math.min(100, ((e.clientX - r.left - edge) / (r.width - 2 * edge)) * 100));
    };
    const show = (x: number, down: boolean) => { clearTimeout(this._release); this._held = { bar: key, v: x, down }; this.redraw(); };
    const drop = () => { this._held = null; this.redraw(); };
    const send = (x: number) => { show(x, false); set(x); this._release = setTimeout(drop, 1500); };
    return html`<div class="bar ${knob ? 'knob' : ''} ${held?.down ? 'down' : ''}" style=${knob ? `--v:${v}` : nothing} id=${key} role="slider" tabindex="0" aria-label=${label} aria-valuemin="0" aria-valuemax="100" aria-valuenow=${Math.round(v)} aria-valuetext=${text(v)}
      @pointerdown=${(e: PointerEvent) => { if (e.button) return; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); show(at(e), true); }}
      @pointermove=${(e: PointerEvent) => { if (this._held?.down && this._held.bar === key) show(at(e), true); }}
      @pointerup=${(e: PointerEvent) => { if (this._held?.down) send(at(e)); }}
      @pointercancel=${drop /* the finger scrolls the page: nothing changes */}
      @keydown=${(e: KeyboardEvent) => {
        const step = ({ ArrowUp: 5, ArrowRight: 5, ArrowDown: -5, ArrowLeft: -5 } as Record<string, number>)[e.key];
        if (step) { e.preventDefault(); send(Math.max(0, Math.min(100, v + step))); }
      }}>${rail}</div>`;
  }

  template() {
    const c = this._config;
    const st = this.st(c.entity);
    if (!st) return html`<div class="card">${t('Player not found: {entity}', { entity: c.entity })}</div>`;
    const a = st.attributes;
    const id = c.entity;
    const call = (s: string, d = {}, entity_id = id) => { this._hass.callService('media_player', s, { entity_id, ...d }); };
    const now = nowPlaying(this._hass, st, c.title_entity);
    const playing = now.playing;
    const video = c.media_layout === 'video' || (c.media_layout !== 'music' && a.device_class === 'tv');
    const pic = now.picture;
    /* Without a title, the open app says more than "Nothing playing" */
    const title = now.title || (st.state === 'off' ? t('Off') : now.app || t('Nothing playing'));
    const app = now.title ? now.app : undefined;
    const sub = c.one_line ? [c.name || a.friendly_name, app, now.artist || (app ? '' : stateLabel(this._hass, st))].filter(Boolean).join(' · ')
      : [c.name || a.friendly_name, (video && app) || now.artist || app || stateLabel(this._hass, st)].filter(Boolean).join(' · ');

    /* Turned off: its name on one line, without the halo and the disc of the music */
    const rest = st.state === 'off', line = c.one_line || rest;
    /* Only the buttons this player knows. When the state comes from the other player of the TV, this one can't tell play from pause */
    const can = (what: Parameters<typeof playerCan>[1]) => playerCan(st, what);
    const playPause = () => call(now.from === st && can('play') && can('pause') ? 'media_play_pause' : playing ? 'media_pause' : 'media_play');
    const button = (name: string, label: string, ic: string, act: () => void) => html`<button id=${name} aria-label=${label} @click=${act}>${icon(ic)}</button>`;
    const buttons = [
      can('previous') ? button('prev', t('Previous'), 'mdi:skip-previous', () => call('media_previous_track')) : '',
      can(playing ? 'pause' : 'play') ? button('play', playing ? t('Pause') : t('Play'), playing ? 'mdi:pause' : 'mdi:play', playPause) : '',
      can('next') ? button('next', t('Next'), 'mdi:skip-next', () => call('media_next_track')) : ''].filter(Boolean);

    /* The TV may not say if it plays: the button then shows both */
    const unsure = !playing && st.state === 'on' && now.from === st;
    if (line) {
      return html`<div class="card one"><div class="top press" ${this.press(id, c.tap_action, c.hold_action, { action: 'more-info' })}>
        <div class="ic" style=${pic ? `background-image:url('${pic}')` : nothing}>${pic ? '' : icon(c.icon || (a.device_class === 'tv' ? 'mdi:television' : 'mdi:music'))}</div>
        <div class="t"><div class="title">${rest ? c.name || a.friendly_name || id : title}</div><div class="lbl m">${playing ? html`<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>` : ''}${rest ? t('Off') : sub}</div></div></div>
        ${rest ? (a.supported_features && can('turnOn') ? html`<button class="rb" id="on" aria-label=${t('Turn on')} @click=${() => call('turn_on')}>${icon('mdi:power')}</button>` : '')
          : can(playing ? 'pause' : 'play') ? html`<button class="rb" id="play" aria-label=${unsure ? t('Play or pause') : playing ? t('Pause') : t('Play')} @click=${playPause}>${icon(unsure ? 'mdi:play-pause' : playing ? 'mdi:pause' : 'mdi:play')}</button>` : ''}</div>`;
    }

    const vol = a.volume_level != null ? Math.round(a.volume_level * 100) : null;
    const muted = !!a.is_volume_muted;
    const volNow = this._held?.bar === 'vol' ? this._held.v : vol;
    const mute = (vol != null || can('step')) && can('mute') ? html`<button class="mute" id="mute" aria-label=${muted ? t('Unmute') : t('Mute')} aria-pressed=${String(muted)}
      @click=${() => call('volume_mute', { is_volume_muted: !muted })}>${icon(muted ? 'mdi:volume-off' : 'mdi:volume-high')}</button>` : '';
    const steps = !(vol != null && can('volume')) && can('step');
    const volume = st.state === 'off' || (vol == null && !steps) ? '' : html`<div class="volume" style=${muted ? '--_text:var(--_muted)' : nothing}>${mute}${steps
      ? html`<div class="grp">${button('vol-down', t('Volume down'), 'mdi:minus', () => call('volume_down'))}${button('vol-up', t('Volume up'), 'mdi:plus', () => call('volume_up'))}</div>`
      : this.bar('vol', vol!, t('Volume'), (v) => pct(Math.round(v)), can('volume') ? (v) => call('volume_set', { volume_level: Math.round(v) / 100 }) : undefined)}
      ${vol != null ? html`<span class="pct m">${pct(Math.round(volNow!))}</span>` : ''}</div>`;

    const run = progressOf(now.from);
    const at = run && (this._held?.bar === 'seek' ? (this._held.v / 100) * run.duration : run.position);
    const progress = run ? html`<div class="prog" style="--w:${clock(run.duration).length + 1}ch"><span class="time m">${clock(at!)}</span>
      ${this.bar('seek', (run.position / run.duration) * 100, t('Position'), (v) => t('{time} of {total}', { time: clock((v / 100) * run.duration), total: clock(run.duration) }),
        playerCan(now.from, 'seek') ? (v) => call('media_seek', { seek_position: Math.round((v / 100) * run.duration) }, now.from.entity_id) : undefined)}
      <span class="time m">-${clock(run.duration - at!)}</span></div>` : '';

    const texts = html`<span class="sub">${playing ? html`<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>` : ''}${sub}</span>`;
    if (video) {
      const main = st.state !== 'off' && can(playing ? 'pause' : 'play')
        ? html`<button class="round" id="play" aria-label=${unsure ? t('Play or pause') : playing ? t('Pause') : t('Play')} ${stopEvents()} @click=${playPause}>${icon(unsure ? 'mdi:play-pause' : playing ? 'mdi:pause' : 'mdi:play')}</button>` : '';
      return html`<div class="card video press" tabindex="0" role="button" aria-label=${title} ${this.press(id, c.tap_action, c.hold_action, { action: 'more-info' })}>
        <div class="glow"></div>
        <div class="foot">${pic ? html`<div class="thumb" style=${`background-image:url('${pic}')`}></div>` : html`<div class="ic">${icon(c.icon || (now.app && appIcon(now.app) !== 'mdi:apps' ? appIcon(now.app) : 'mdi:television'))}</div>`}
          <div class="t"><div class="lbl m line">${texts}</div><div class="title">${title}</div></div>${main}</div>
        ${run ? html`<div class="thin" role="progressbar" aria-label=${t('Position')} aria-valuenow=${Math.round((run.position / run.duration) * 100)}><div style="width:${(run.position / run.duration) * 100}%"></div></div>` : ''}</div>`;
    }
    return html`<div class="card"><div class="glow"></div>
      <div class="top press" ${this.press(id, c.tap_action, c.hold_action, { action: 'more-info' })}><div class="ic">${icon(c.icon || (a.device_class === 'tv' ? 'mdi:television' : 'mdi:music'))}</div>
        <div class="t"><div class="lbl m line">${texts}</div><div class="title">${title}</div></div>
        <div class="disc ${playing ? 'spin' : ''}" style=${pic ? `background-image:url('${pic}')` : nothing}></div></div>
      ${progress || buttons.length || volume ? html`<div class="bottom">${progress}${buttons.length || volume ? html`<div class="ctl">${buttons.length ? html`<div class="grp">${buttons}</div>` : ''}${volume}</div>` : ''}</div>` : ''}</div>`;
  }

  protected updated(changed: PropertyValues) {
    super.updated(changed);
    const st = this.st(this._config.entity);
    const from = st && nowPlaying(this._hass, st, this._config.title_entity).from;
    const moving = !this._config.one_line && !!from && from.state === 'playing' && !!progressOf(from);
    if (moving && this.isConnected) this._tick ||= setInterval(() => { if (!this.classList.contains('off') && !document.hidden) this.redraw(); }, 1000);
    else { clearInterval(this._tick); this._tick = undefined; }
  }
  getCardSize() { return this._config.one_line ? 1 : 3; }
}
