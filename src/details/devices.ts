import { html } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { live } from 'lit/directives/live.js';
import { coverPos, domainOf, entIcon, icon, isActive, isShutter, stateIcon, stateLabel, stateText, toggleEntity } from '../core/utils.ts';
import { pct, t, plural } from '../core/i18n.ts';
import { sceneArt } from '../cards/weather/scenes.ts';
import { momentNow } from '../cards/weather/sky.ts';
import { since } from './history.ts';
import { presetText } from './climate-words.ts';
import { beam, choice, lasting, power, today, type Draw } from './parts.ts';
import type { GlassPopup } from './popup.ts';
import type { HassEntity } from '../types.ts';
/* ------------------------------------------------------------------ */
/* What you turn on, open or run: lamp, switch, cover, scene           */
/* ------------------------------------------------------------------ */
export const SWATCHES = [[255, 180, 107], [255, 236, 200], [255, 255, 255], [255, 120, 80], [255, 70, 140], [170, 110, 255], [80, 150, 255], [70, 220, 170]];
const COLOURS = ['hs', 'rgb', 'xy', 'rgbw', 'rgbww'];
const hex = (c: number[]) => `#${c.slice(0, 3).map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('')}`;

export const lampWindow: Draw = (p, st) => {
  const a = st.attributes, on = st.state === 'on', modes: string[] = a.supported_color_modes || [];
  if (!modes.some((m) => m !== 'onoff') && a.brightness == null) return switchWindow(p, st);
  const level = on ? (a.brightness != null ? Math.round(a.brightness / 2.55) : 100) : 0;
  const whites = modes.includes('color_temp'), colours = modes.some((m) => COLOURS.includes(m));
  const showWhites = whites && (!colours || (p._ui.whites ?? a.color_mode === 'color_temp'));
  const fill = a.rgb_color ? hex(a.rgb_color) : '';
  let k = 0, min = 0, max = 0;
  if (whites) { min = a.min_color_temp_kelvin || 2000; max = a.max_color_temp_kelvin || 6500; k = a.color_temp_kelvin || min; }
  return {
    cls: 'lamp', sub: on ? t('light|On for {time}', { time: lasting(st) }) : t('light|Off for {time}', { time: lasting(st) }),
    behind: html`<div class="halo2" data-halo style="--_fillc:${fill || 'var(--_on)'};opacity:${level / 200}"></div>`,
    body: html`${power(p, st, 'brightness', on, on ? pct(level) : t('light|Off'))}<div class="when"><b>${t('Brightness')}</b>${on && a.color_mode === 'color_temp' && k ? html` · <span data-say="kelvin" .textContent=${live(`${k} K`)}></span>` : ''}</div>
      ${beam(p, 'brightness', level, t('Brightness'), 'mdi:lightbulb', { color: fill })}
      ${showWhites ? html`${beam(p, 'kelvin', Math.max(0, Math.min(100, ((k - min) / (max - min)) * 100)), t('White temperature'), 'mdi:white-balance-sunny', { cls: 'ct' })}<div class="axis"><span>${t('Warm')}</span><span>${t('Cold')}</span></div>`
    : colours ? html`<div class="sws">${SWATCHES.map((c, i) => html`<button class="sw ${fill === hex(c) ? 'on' : ''}" data-sw=${i} aria-label=${t('Colour {n}', { n: i + 1 })} style="background:rgb(${c.join(',')})" @click=${() => p.call('light', 'turn_on', { rgb_color: c })}></button>`)}</div>` : ''}
      ${whites && colours ? html`<div class="duo after"><button class="pb" data-whites @click=${() => { p._ui.whites = !showWhites; p._refresh(); }}>${icon(showWhites ? 'mdi:palette' : 'mdi:white-balance-sunny')}${showWhites ? t('Colours') : t('Whites')}</button></div>` : ''}
      ${today(p, true)}`,
  };
};

const bigSwitch = (p: GlassPopup, st: HassEntity, on: boolean) => html`<button class="flip ${on ? 'on' : ''}" data-act="toggle" role="switch" aria-checked=${String(on)} aria-label=${t('Turn on or off')} @click=${() => toggleEntity(p._hass, st.entity_id)}><i>${stateIcon(st)}</i></button>`;
/** A big switch, and when it was on today */
export const switchWindow: Draw = (p, st) => {
  const on = isActive(st), auto = domainOf(st.entity_id) === 'automation';
  const light = domainOf(st.entity_id) === 'light';
  return {
    sub: on ? (light ? t('light|On for {time}', { time: lasting(st) }) : t('On for {time}', { time: lasting(st) })) : (light ? t('light|Off for {time}', { time: lasting(st) }) : t('Off for {time}', { time: lasting(st) })),
    body: html`${bigSwitch(p, st, on)}
      ${auto ? '' : today(p, light)}`,
    foot: auto && st.attributes.last_triggered ? t('Last run {when}', { when: since(st.attributes.last_triggered) }) : undefined,
  };
};

/** A fan: its speed on the same slider as a lamp */
export const fanWindow: Draw = (p, st) => {
  const a = st.attributes, on = isActive(st), speed = on ? Math.round(a.percentage ?? 100) : 0;
  const plain = a.percentage == null, turn = on ? `spin${speed >= 67 ? ' fast' : speed < 34 ? ' slow' : ''}` : '';
  return {
    sub: on ? t('On for {time}', { time: lasting(st) }) : t('Off for {time}', { time: lasting(st) }),
    body: html`${plain ? bigSwitch(p, st, on) : html`${power(p, st, 'percentage', on, on ? pct(speed) : t('Off'))}<div class="when"><b>${t('Speed')}</b></div>
      ${beam(p, 'percentage', speed, t('Speed'), 'mdi:fan', { turn })}`}
      ${a.oscillating != null ? html`<div class="duo after"><button class="pb ${a.oscillating ? 'on' : ''}" data-osc="1" aria-pressed=${String(!!a.oscillating)} @click=${() => p.call('fan', 'oscillate', { oscillating: !a.oscillating })}>${icon('mdi:arrow-oscillating')}${t('Oscillation')}</button></div>` : ''}
      ${a.preset_modes?.length ? choice(t('Mode'), a.preset_modes.map((m: string) => ({ key: m, text: presetText(m).replace(/^./, (x) => x.toUpperCase()), on: m === a.preset_mode })), 'fpreset', (m) => p.call('fan', 'set_preset_mode', { preset_mode: m })) : ''}
      ${today(p, false)}`,
  };
};
/** A lock: the same big switch, up and green when the door is locked */
export const lockWindow: Draw = (p, st) => {
  const s = st.state, locked = s === 'locked', name = s === 'unknown' ? 'mdi:lock-question' : locked ? 'mdi:lock' : 'mdi:lock-open-variant';
  return {
    sub: `${stateLabel(p._hass, st)} ${t('for {time}', { time: lasting(st) })}`,
    body: html`<button class="flip ${locked ? 'on ok' : s === 'unknown' ? '' : 'open'}" data-act="toggle" aria-label=${locked ? t('Unlock') : t('Lock it')} @click=${() => toggleEntity(p._hass, st.entity_id)}><i>${icon(name)}</i></button>
      <div class="hint m">${locked ? t('Tap to unlock') : t('Tap to lock')}</div>`,
  };
};

/** A drawn window: the shutter follows the finger. Curtains come from the sides, a garage door has no frame in the middle */
export const coverWindow: Draw = (p, st) => {
  const a = st.attributes, pos = a.current_position, at = coverPos(st), moving = ['opening', 'closing'].includes(st.state);
  const kind = a.device_class === 'curtain' ? 'curtain' : isShutter(st) ? '' : 'door';
  const scene = html`<div class="view">${unsafeHTML(sceneArt('forest', 'partlycloudy', momentNow(p._hass)))}</div><div class="slats"></div><i class="bar"></i>`;
  const button = (service: string, text: string, name: string) => html`<button class="pb" data-svc=${service} @click=${() => p.call('cover', service)}>${icon(name)}${text}</button>`;
  return {
    sub: html`<span data-say="position" .textContent=${live(moving ? `${stateText(st.state)}${pos != null ? ` · ${pct(pos)}` : ''}` : pos != null ? openText(pos) : stateLabel(p._hass, st))}></span>`,
    body: html`${pos != null ? html`<div class="pane ${kind}" data-k="position" style="--v:${pos}%" role="slider" tabindex="0" aria-valuenow=${Math.round(pos)} aria-label=${t('Position')} ${p.slider('position', true)}>${scene}</div>`
      : html`<div class="pane still ${kind}" style="--v:${at}%" aria-hidden="true">${scene}</div>`}
      <div class="duo trio">${button('open_cover', t('Open up'), 'mdi:arrow-up')}${button('stop_cover', t('Stop'), 'mdi:stop')}${button('close_cover', t('Close'), 'mdi:arrow-down')}</div>`,
  };
};
export const openText = (v: number): string => (v <= 0 ? t('Closed') : v >= 100 ? t('Open') : t('Open at {value}', { value: pct(Math.round(v)) }));

/** A scene says which devices it sets (Home Assistant doesn't give the values it will set: their state of now is shown) */
export const sceneWindow: Draw = (p, st) => {
  const a = st.attributes, d = domainOf(st.entity_id), ids: string[] = (Array.isArray(a.entity_id) ? a.entity_id : []).filter((id: string) => p._hass.states[id]);
  const last = d === 'script' || d === 'automation' ? a.last_triggered : st.state;
  const ran = last && Number.isFinite(Date.parse(last)) ? since(last) : '';
  return {
    sub: ids.length ? plural(ids.length, 'Sets {n} device', 'Sets {n} devices') : undefined,
    body: html`${ids.length ? html`<div>${ids.slice(0, 12).map((id) => { const x = p._hass.states[id]; return html`<div class="li"><span class="ic">${entIcon(x, undefined, 22, 'pop')}</span><span class="n">${x.attributes.friendly_name || id}</span><span class="m">${stateLabel(p._hass, x)}</span></div>`; })}</div>`
      : html`<div class="emblem">${stateIcon(st)}</div>`}
      <button class="pb pri run" data-act="toggle" @click=${() => { p._ui.ran = true; toggleEntity(p._hass, st.entity_id); p._refresh(); }}>${icon(p._ui.ran ? 'mdi:check' : 'mdi:play')}${p._ui.ran ? t('Started') : d === 'scene' ? t('Run the scene') : t('Run')}</button>`,
    foot: ran ? t('Last run {when}', { when: ran }) : '',
  };
};

export const DEVICES_CSS = `
    .halo2{position:absolute;inset:0 0 30%;background:radial-gradient(90% 80% at 50% 25%,var(--_fillc),transparent);transition:opacity .2s;pointer-events:none}
    .beam{margin-top:20px}.after{margin-top:16px}
    .sws{display:flex;justify-content:space-between;margin:16px -4px}.sw{width:44px;height:44px;padding:4px;border:0;border-radius:50%;background-clip:content-box!important;position:relative;cursor:pointer}.sw::after{content:'';position:absolute;inset:4px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(128,128,128,.35)}.sw.on::after{inset:0;box-shadow:inset 0 0 0 2px var(--_text)}
    .ct{margin-top:14px;background:linear-gradient(90deg,#ffb46b,#fff3e0,#cfe3ff)}.ct .vf{display:none}
    .flip{display:block;position:relative;margin:6px auto 0;width:112px;height:190px;padding:0;border:0;border-radius:56px;background:var(--_track);box-shadow:inset 0 0 0 1px var(--_line);cursor:pointer;transition:background .3s,box-shadow .3s;touch-action:manipulation}
    .flip i{position:absolute;left:8px;bottom:8px;width:96px;height:96px;border-radius:50%;background:var(--_btn);color:var(--_btnT);display:grid;place-items:center;transition:transform .3s cubic-bezier(.2,.8,.2,1),background .3s}.flip ha-icon{--mdc-icon-size:40px}
    .flip.on{background:var(--_on);box-shadow:0 0 50px -12px var(--_on)}.flip.on i{transform:translateY(-78px);background:#fff;color:#4a3208}.flip:focus-visible{outline:2px solid var(--_accent);outline-offset:4px}.flip.ok{background:var(--_ok);box-shadow:inset 0 0 0 1px var(--_okI)}.flip.ok i{background:#fff;color:#0f6b3c}.flip.open{background:var(--_heat)}.hint{margin-top:14px;text-align:center}
    .pane{position:relative;height:286px;border-radius:22px;overflow:hidden;border:7px solid #e9edf4;box-shadow:0 14px 34px var(--_shadow);cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none}.pane.still{cursor:default}
    .view{position:absolute;inset:0}.view .art{position:absolute;inset:0;width:180%;height:100%;left:-70%}
    .pane::after{content:'';position:absolute;left:50%;top:0;bottom:0;width:7px;margin-left:-3.500px;background:#e9edf4}.pane.door::after,.pane.curtain::after{display:none}
    .slats{position:absolute;z-index:2;left:0;right:0;top:0;height:calc(100% - var(--v));background:repeating-linear-gradient(#f6f8fb 0 3px,#dfe5ee 3px 15px,#aeb9c9 15px 17px)}.door .slats{background:repeating-linear-gradient(#f6f8fb 0 2px,#dfe5ee 2px 50px,#aeb9c9 50px 53px)}
    .pane .bar{position:absolute;z-index:3;left:50%;top:max(7%,calc(100% - var(--v)));width:64px;height:6px;margin:-14px 0 0 -32px;border-radius:3px;background:#66738a}.pane.still .bar,.curtain .bar{display:none}
    .curtain .slats{height:100%;background:none}.curtain .slats::before,.curtain .slats::after{content:'';position:absolute;top:0;bottom:0;width:calc(6% + (100% - var(--v)) * .44);background:repeating-linear-gradient(90deg,#f4efe6 0 6px,#ddd3c2 12px,#c9bda8 16px)}.curtain .slats::before{left:0}.curtain .slats::after{right:0}
    .trio{margin-top:16px}.trio{gap:8px}.trio .pb{gap:4px;padding:0 8px;white-space:nowrap}
    .emblem{width:112px;height:112px;margin:10px auto 6px;border-radius:50%;display:grid;place-items:center;background:var(--_chip);box-shadow:inset 0 0 0 1px var(--_line)}.emblem ha-icon{--mdc-icon-size:48px}.run{width:100%;min-height:56px;margin-top:16px;font-size:16px}`;
