import { html } from 'lit';
import { live } from 'lit/directives/live.js';
import { icon, stateLabel } from '../core/utils.ts';
import { clock, nowPlaying, playerCan, progressOf } from '../core/media.ts';
import { pct, t } from '../core/i18n.ts';
import type { Draw } from './parts.ts';
/* ------------------------------------------------------------------ */
/* Music and video: the artwork fills the window                       */
/* ------------------------------------------------------------------ */
export const mediaWindow: Draw = (p, st) => {
  const a = st.attributes, s = st.state, off = s === 'off' || s === 'standby', now = nowPlaying(p._hass, st, p._titleFrom);
  const art = now.picture && !off ? `background-image:url('${now.picture}')` : '', at = off ? null : progressOf(now.from), vol = a.volume_level != null ? Math.round(a.volume_level * 100) : null;
  const svc = (service: string) => () => p.call('media_player', service);
  const steps = (vol == null || !playerCan(st, 'volume')) && playerCan(st, 'step'), mute = (vol != null || steps) && playerCan(st, 'mute');
  const muteButton = html`<button class="nb" data-mute="1" aria-pressed=${String(!!a.is_volume_muted)} aria-label=${t('Mute')} @click=${() => p.call('media_player', 'volume_mute', { is_volume_muted: !a.is_volume_muted })}>${icon(a.is_volume_muted ? 'mdi:volume-off' : 'mdi:volume-medium')}</button>`;
  return {
    cls: 'music', sub: now.app || a.source || stateLabel(p._hass, st),
    behind: html`<div class="wash"><div style=${art}></div></div>`,
    body: html`<div class="cover ${art ? '' : 'none'}" style=${art}>${art ? '' : icon(a.device_class === 'tv' ? 'mdi:television' : 'mdi:music-note')}</div>
      <div class="what"><div class="say">${now.title || (off ? t('Off') : now.app || t('Nothing playing'))}</div><div class="m">${now.artist || (now.title ? '' : off ? '' : stateLabel(p._hass, st))}</div></div>
      ${at ? html`<div class="bar2"><i style="width:${(at.position / at.duration) * 100}%"></i></div><div class="axis"><span>${clock(at.position)}</span><span>${clock(at.duration)}</span></div>` : ''}
      ${off ? '' : html`<div class="keys"><button class="nb" data-svc="media_previous_track" aria-label=${t('Previous')} @click=${svc('media_previous_track')}>${icon('mdi:skip-previous')}</button>
        <button class="nb play" data-svc="media_play_pause" aria-label=${now.playing ? t('Pause') : t('Play')} @click=${svc('media_play_pause')}>${icon(now.playing ? 'mdi:pause' : 'mdi:play')}</button>
        <button class="nb" data-svc="media_next_track" aria-label=${t('Next')} @click=${svc('media_next_track')}>${icon('mdi:skip-next')}</button></div>
      ${vol != null ? html`<div class="line vol">${mute ? muteButton : icon('mdi:volume-medium')}<div class="hs" data-k="volume" style="--v:${vol}%" role="slider" aria-label=${t('Volume')} aria-valuenow=${vol} tabindex="0" ${p.slider('volume', false)}><div class="vf"></div></div><span data-say="volume" .textContent=${live(pct(vol))}></span></div>` : ''}
      ${steps ? html`<div class="line vol"><button class="nb" data-svc="volume_down" aria-label=${t('Volume down')} @click=${svc('volume_down')}>${icon('mdi:volume-minus')}</button><button class="nb" data-svc="volume_up" aria-label=${t('Volume up')} @click=${svc('volume_up')}>${icon('mdi:volume-plus')}</button>${vol == null && mute ? muteButton : ''}</div>` : ''}`}
      <div class="from"><button class="chip" data-svc=${off ? 'turn_on' : 'turn_off'} @click=${svc(off ? 'turn_on' : 'turn_off')}>${icon('mdi:power')}${off ? t('Turn on') : t('Turn off')}</button>
        ${off || !a.source_list ? '' : a.source_list.map((x: string) => html`<button class="chip ${x === a.source ? 'on' : ''}" data-src=${x} aria-pressed=${String(x === a.source)} @click=${() => p.call('media_player', 'select_source', { source: x })}>${x}</button>`)}</div>`,
  };
};

export const MEDIA_CSS = `
    .music{--_text:#fff;--_muted:rgba(255,255,255,.82);--_line:rgba(255,255,255,.22);--_chip:rgba(255,255,255,.16);color:#fff}
    /* The artwork, blurred once: nothing moves here, an old tablet draws it a single time */
    .wash{position:absolute;inset:0;overflow:hidden;background:#33303f}.wash div{position:absolute;inset:-15%;background:conic-gradient(from 40deg,#6b4c8a,#a5643f,#3a5f8a,#6b4c8a);background-size:cover;background-position:center;filter:blur(38px) brightness(.55) saturate(1.2);transform:translateZ(0)}
    .cover{aspect-ratio:1;max-height:min(340px,42vh);margin:0 auto;border-radius:24px;background:#26242f center/cover;box-shadow:0 20px 50px rgba(0,0,0,.4)}.cover.none{display:grid;place-items:center;max-height:190px;background:rgba(255,255,255,.1);box-shadow:inset 0 0 0 1px rgba(255,255,255,.2)}.cover ha-icon{--mdc-icon-size:72px}
    .what{margin:18px 0 12px}.what .m{font-size:15px;min-height:20px}.bar2{height:6px;border-radius:3px;background:rgba(255,255,255,.25);overflow:hidden}.bar2 i{display:block;height:100%;background:#fff;border-radius:3px}.music .axis{font-variant-numeric:tabular-nums}
    .nb{width:60px;height:60px;padding:0;border:0;border-radius:50%;background:none;color:inherit;display:grid;place-items:center;flex:none;cursor:pointer;touch-action:manipulation}.nb:active{transform:scale(.95)}.keys{display:flex;align-items:center;justify-content:center;gap:26px;margin:8px 0 14px}.keys ha-icon{--mdc-icon-size:38px}.play{width:72px;height:72px;background:#fff;color:#2b2136}
    .vol{justify-content:center}.vol .nb{width:44px;height:44px;margin-left:-10px}.vol .hs{flex:1;height:44px;border:0;background:none;border-radius:0}.vol .hs::before{content:'';position:absolute;left:0;right:0;top:17px;height:10px;border-radius:5px;background:rgba(255,255,255,.25)}.vol .hs .vf{top:17px;bottom:auto;height:10px;border-radius:5px;background:#fff;opacity:1}.vol span{font-size:14px;font-weight:700;min-width:42px;text-align:right}
    .from{display:flex;gap:8px;margin:14px -20px 0;padding:0 20px;overflow-x:auto;scrollbar-width:none}.from::-webkit-scrollbar{display:none}.from .chip{flex:none}.music .chip.on{background:#fff;color:#2b2136}.music .link,.music .foot .m{color:#fff}`;
