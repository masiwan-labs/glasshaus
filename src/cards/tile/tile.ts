import { GlassBase } from '../../core/base.ts';
import { html, nothing } from 'lit';
import { live } from 'lit/directives/live.js';
import { stopEvents } from '../../core/lit.ts';
import { domainOf, hvacActionText, stateText, entIcon, icon, isActive, isUnavailable, num, stateLabel } from '../../core/utils.ts';
import { pct, t } from '../../core/i18n.ts';
import { refused, safeCall } from '../../core/confirm.ts';
import { nowPlaying, playerIds } from '../../core/media.ts';
import { lightVars } from '../../core/light-color.ts';
import { GAUGE_CSS, chargerOf, drawGauge, gaugeIcon, gaugeOf, sunSpeed, type Gauge } from './gauge.ts';
/* ------------------------------------------------------------------ */
/* 5. Tile (light, lock, thermostat, cover, sensor…)                  */
/* ------------------------------------------------------------------ */
export class GlassTileCard extends GlassBase {
  declare _drag: any;
  declare _pending: any;
  /** Gauge drawn at the last render (humidity, battery, sun) */
  declare _gauge: Gauge | null;
  static get columnCount() { return 6; }
  static getStubConfig(hass) { return { entity: Object.keys(hass.states).find((id) => id.startsWith('light.')) || 'light.living_room' }; }
  validate(c) { if (!c.entity) throw new Error(t('"{option}" is required', { option: 'entity' })); }
  watched() { const id = this._config.entity; return [...(domainOf(id) === 'media_player' ? playerIds(this._hass, id, this._config.title_entity) : [id]), chargerOf(this._hass, id)].filter(Boolean) as string[]; }
  bind() { requestAnimationFrame(() => sunSpeed(this.shadowRoot!, this._gauge)); }
  css() {
    const low = (this._config.height || 150) < 145;
    const under = (tile: string) => `${tile} .row{position:static}${tile} .row .big{position:absolute;left:var(--_in,10px);right:8px;bottom:11px;text-align:left;font-size:clamp(11px,calc((100cqw - 20px)/(var(--n)*.56)),12px)}${tile} .z:last-child{margin-bottom:17px}`;
    return `.card{height:${this._config.height || 150}px;padding:calc(14px * var(--ghs-pad, 1));display:flex;flex-direction:column;justify-content:space-between}
    .z{position:relative}.big{font-size:24px;font-weight:800;margin-top:2px;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .big.xl{font-size:30px}
    .big.now{font-size:15px;font-weight:700;line-height:1.25;white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:${(this._config.height || 150) < 130 ? 1 : 2}}.row{display:flex;justify-content:space-between;align-items:flex-start}
    .img{position:absolute;right:8px;bottom:8px;max-width:46%;max-height:62%;object-fit:contain;pointer-events:none;filter:drop-shadow(0 8px 14px rgba(0,0,0,.35))}
    .lamp{position:absolute;inset:0;background:var(--_warm);pointer-events:none;opacity:.45}.lamp~.z .lbl{color:var(--_text)}
    .card.sl{touch-action:pan-y}.card.sliding .fill{transition:none}
    .hint{position:absolute;left:14px;right:14px;bottom:8px;height:3px;border-radius:2px;background:var(--_track);opacity:0;transition:opacity .2s}
    .card.sliding .hint{opacity:1}
    /* Low tile: no room for the value under the name, it goes beside the icon */
    .low .row{align-items:center;gap:6px}.low .ic{width:34px;height:34px}.low .ic ha-icon{--mdc-icon-size:19px}
    .low .big{flex:1;min-width:0;margin:0;font-size:clamp(12px,calc((100cqw - 76px)/(var(--n)*.6)),18px);text-align:right}.low .big.xl{font-size:16px;letter-spacing:-.3px}.low .big.now{display:block;white-space:nowrap;font-size:14px}
    .low .lbl,.low .name{line-height:1.25}
    /* Thermostat: room on top, − temperature + in a glass capsule below */
    .set .row{justify-content:flex-start;align-items:center;gap:10px}.set .tt{flex:1;min-width:0}.set .lbl{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .set:not(.low) .name{white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow-wrap:anywhere}
    .set .cap{margin:0 -4px -4px}.set .cap .big{flex:1;min-width:0;margin:0;text-align:center;font-size:22px;letter-spacing:0;overflow:visible}
    .set .img{position:static;flex:none;width:44px;height:44px;max-width:none;max-height:none;filter:drop-shadow(0 4px 8px rgba(0,0,0,.3))}
    .set.low{padding:8px 14px 12px 9px}.set.low .row{gap:8px}.set.low .ic{width:30px;height:30px}.set.low .ic ha-icon{--mdc-icon-size:17px}.set.low .img{width:30px;height:30px}
    .set.low .tt{display:flex;align-items:baseline;justify-content:space-between;gap:8px}.set.low .lbl{flex:none;font-size:13px;font-variant-numeric:tabular-nums}
    .set.low .cap{margin:0 -7px -7px -2px}
    ${domainOf(this._config.entity) === 'climate' ? `:host{container-type:inline-size}.act{display:none}@container (min-width:230px){.act{display:inline}}
    @container (max-width:165px){.set.low{padding:12px 14px}.set.low .ic,.set.low .img{display:none}.set.low .cap{margin-left:-7px}}
    @container (max-width:150px){.set .cap .rb{width:auto;flex:1;min-width:30px}.set .cap .big,.set.low .cap .big{flex:none;font-size:16px}.set:not(.low) .ic,.set:not(.low) .img{display:none}}` : ''}
    .silent .name,.silent .big{color:var(--_muted)}
    /* A text too long to stand beside the icon goes under the name */
    ${low ? `.low.under{--_in:calc(14px * var(--ghs-pad, 1))}${under('.low.under')}` : ''}
    /* Three low tiles side by side */
    ${low ? `:host{container-type:inline-size}@container (max-width:150px){.card{padding:12px 10px;--_in:10px!important}.low .big{font-size:clamp(12px,calc((100cqw - 64px)/(var(--n)*.6)),15px)}.low .name{font-size:13px;letter-spacing:-.2px}
    ${under('.low.long')}}` : ''}${GAUGE_CSS}`;
  }
  look(st) {
    const d = domainOf(st.entity_id);
    const a = st.attributes;
    const s = st.state;
    /* No news from the device: no colour that would say something about it */
    if (['unavailable', 'unknown'].includes(s)) return {};
    if (d === 'light') return s === 'on' ? { fill: a.brightness != null ? Math.max(8, Math.round(a.brightness / 2.55)) : 100, bg: 'var(--_warm)', ic: 'on' } : {};
    if (d === 'lock') return s === 'locked' ? { fill: 100, bg: 'var(--_ok)', ic: 'ok' } : { fill: 100, bg: 'var(--_heat)', ic: 'heat' };
    if (d === 'climate') {
      const act = a.hvac_action;
      if (act === 'heating' || (s === 'heat' && !act)) return { air: 'on', ic: 'heat' };
      if (act === 'cooling' || (s === 'cool' && !act)) return { air: 'on cold', ic: 'cool' };
      return s !== 'off' ? { ic: s === 'cool' ? 'cool' : 'heat' } : {};
    }
    if (d === 'cover') return s === 'open' || s === 'opening' ? { fill: a.current_position != null ? a.current_position : 100, bg: 'var(--_cool)', ic: 'cool' } : {};
    /* Someone moving about is no alarm: no colour of an open door */
    if (d === 'binary_sensor' && ['motion', 'occupancy', 'presence'].includes(a.device_class)) return s === 'on' ? { ic: 'cool' } : {};
    if (d === 'binary_sensor') return s === 'on' ? { fill: 100, bg: 'var(--_heat)', ic: 'heat' } : {};
    if (d === 'media_player') return nowPlaying(this._hass, st, this._config.title_entity).playing ? { fill: 100, bg: 'var(--_cool)', ic: 'cool' } : {};
    if (['switch', 'fan', 'input_boolean', 'vacuum'].includes(d)) return isActive(st) ? { fill: 100, bg: 'var(--_warm)', ic: 'on' } : {};
    return {};
  }
  slideInfo(st): Drag | null {
    if (!st || this._config.slider === false || ['unavailable', 'unknown'].includes(st.state)) return null;
    const d = domainOf(st.entity_id); const a = st.attributes;
    if (d === 'light') {
      const modes = a.supported_color_modes || [];
      if (!(a.brightness != null || modes.some((m) => m !== 'onoff'))) return null;
      return { v: st.state === 'on' ? Math.round((a.brightness ?? 255) / 2.55) : 0, bg: 'var(--_warm)', label: (v) => (v <= 0 ? t('light|Off') : pct(Math.round(v))),
        commit: (v) => (v <= 0 ? this._hass.callService('light', 'turn_off', { entity_id: st.entity_id }) : this._hass.callService('light', 'turn_on', { entity_id: st.entity_id, brightness_pct: Math.max(1, Math.round(v)) })) };
    }
    if (d === 'cover' && a.current_position != null) {
      return { v: a.current_position, bg: 'var(--_cool)', label: (v) => (v <= 0 ? t('Closed') : v >= 100 ? t('Open') : `${t('Open')} ${pct(Math.round(v))}`),
        commit: (v) => safeCall(this._hass, ['cover', 'set_cover_position', { entity_id: st.entity_id, position: Math.round(v) }]) };
    }
    if (d === 'fan' && a.percentage != null) {
      return { v: st.state === 'on' ? a.percentage : 0, bg: 'var(--_warm)', label: (v) => (v <= 0 ? t('Off') : pct(Math.round(v))),
        commit: (v) => this._hass.callService('fan', 'set_percentage', { entity_id: st.entity_id, percentage: Math.round(v) }) };
    }
    if (d === 'media_player' && a.volume_level != null && st.state !== 'off') {
      return { v: Math.round(a.volume_level * 100), bg: 'var(--_cool)', vol: true, label: (v) => `${t('Volume')} ${pct(Math.round(v))}`,
        commit: (v) => this._hass.callService('media_player', 'volume_set', { entity_id: st.entity_id, volume_level: Math.round(v) / 100 }) };
    }
    return null;
  }
  template() {
    const c = this._config;
    const st = this.st(c.entity);
    if (!st) return html`<div class="card"><div class="lbl m">${t('Not found')}</div><div class="name">${c.entity}</div></div>`;
    const d = domainOf(c.entity);
    const a = st.attributes;
    const lk = this.look(st);
    /* The icon already says what kind of device it is: a label only when it adds something */
    let label = c.label || '';
    let big = stateLabel(this._hass, st);
    let xl = false;
    let current = '';
    let step: ((direction: number) => () => void) | null = null;
    const gone = isUnavailable(st);
    if (d === 'climate' && !gone) {
      const act = hvacActionText(a.hvac_action) || stateText(st.state) || '';
      label = c.label || [act, a.current_temperature != null ? t('now {temp}°', { temp: num(a.current_temperature, 1) }) : ''].filter(Boolean).join(' · ');
      big = st.state === 'off' ? t('Off') : a.temperature != null ? `${num(a.temperature, 1)}°` : stateText(st.state) || st.state;
      xl = st.state !== 'off';
      if (st.state !== 'off' && a.temperature != null && c.controls !== false) {
        current = a.current_temperature != null ? `${num(a.current_temperature, 1)}°` : '';
        step = (direction) => () => {
          const by = st.attributes.target_temp_step || c.step || 0.5;
          const target = Number(st.attributes.temperature) + direction * by;
          this._hass.callService('climate', 'set_temperature', { entity_id: c.entity, temperature: Math.round(target * 10) / 10 });
        };
      }
    }
    if (d === 'light' && st.state === 'on' && a.brightness == null) big = t('light|On');
    /* A player that plays says what */
    const now = d === 'media_player' ? nowPlaying(this._hass, st, c.title_entity) : null;
    const title = now?.playing ? now.title : undefined;
    if (title) big = title;
    if (now?.app) label = c.label || now.app;
    /* A light that is on lights up its tile with its own colour */
    const lamp = d === 'light' && st.state === 'on' && c.light_glow !== false ? lightVars(st) : '';
    /* A sensor with a level (humidity, battery, solar power) draws it on the glass */
    const gauge = this._gauge = gaugeOf(this._hass, st, c);
    const sl = this.slideInfo(st);
    const showFill = (sl && !sl.vol) || (lk.fill != null && lk.bg);
    const fw = sl && !sl.vol ? sl.v : lk.fill != null && lk.bg ? lk.fill : 0;
    const f = showFill ? this.fillW('t', fw) : null;
    const fill = f ? html`<div class="fill" style="width:${f.from}%;background:${lk.bg || sl.bg}" data-w="${f.w}%"></div>` : '';
    const low = (c.height || 150) < 145;
    /* A low tile: the text gets smaller rather than cut (--n: its length, m and w being wide), and a long one goes under the name in a third of a row */
    const value = html`<div class="big ${xl ? 'xl' : title ? 'now' : ''}" style=${low ? `--n:${Math.max(big.length + (big.match(/[mw]/gi)?.length || 0) / 2, 1)}` : nothing} .textContent=${live(big)}></div>`;
    /* Always there, so that the light fades in and out with the heating */
    const air = d === 'climate' ? html`<div class="air ${lk.air || ''}"></div>` : '';
    const iconBox = html`<div class="ic ${gauge ? gaugeIcon(gauge) : lk.ic || ''}${this.anim(c.entity)}">${entIcon(st, c.icon || (gauge?.kind === 'sun' && !a.icon ? 'mdi:solar-power-variant' : undefined))}</div>`;
    const name = html`<div class="name">${c.name || a.friendly_name || c.entity}</div>`;
    const picture = c.image ? html`<img class="img" src=${c.image} alt="">` : '';
    if (step) {
      const doing = hvacActionText(a.hvac_action) || stateText(st.state) || '';
      const line = low ? (current ? html`<div class="lbl m" title=${label}>${current}</div>` : '')
        : html`<div class="lbl m">${c.label || (current ? html`${doing ? html`<span class="act">${doing} · </span>` : ''}${t('now {temp}°', { temp: num(a.current_temperature, 1) })}` : doing)}</div>`;
      return html`<div class="card press set${low ? ' low' : ''}" tabindex="0" role="button" aria-label=${[c.name || a.friendly_name, label].filter(Boolean).join(', ')} ${this.press(c.entity, c.tap_action, c.hold_action)}
        >${air}<div class="z row">${picture || iconBox}<div class="tt">${name}${line}</div></div>
        <div class="cap" ${stopEvents()} @keydown=${(e: Event) => e.stopPropagation()}><button class="rb" id="dn" aria-label=${t('Lower')} @click=${step(-1)}>${icon('mdi:minus')}</button>${value}<button class="rb" id="up" aria-label=${t('Raise')} @click=${step(1)}>${icon('mdi:plus')}</button></div></div>`;
    }
    return html`<div class="card press ${sl ? 'sl' : ''}${low ? ' low' : ''}${low && !title && big.length > 13 ? ' under' : low && !title && big.length > 6 ? ' long' : ''}${gone ? ' silent' : ''}" tabindex="0" role="button" style=${lamp} aria-label=${c.name || a.friendly_name}
      ${this.press(c.entity, c.tap_action, c.hold_action)} @pointerdown=${sl ? (e: PointerEvent) => this.dragStart(e, sl) : null}
      @pointermove=${sl ? (e: PointerEvent) => this.drag(e, sl) : null} @pointerup=${sl ? () => this.dragFinish(sl) : null} @pointercancel=${sl ? () => this.dragFinish(sl) : null}
      >${lamp ? html`<div class="lamp"></div>` : ''}${gauge ? drawGauge(gauge) : ''}${air}${fill}${sl ? html`<div class="hint"><div class="fill" style="border-radius:2px;background:var(--_text)"></div></div>` : ''}
      ${picture}
      <div class="z row">${iconBox}${low ? value : ''}</div>
      <div class="z">${label ? html`<div class="lbl m">${label}</div>` : ''}${name}
      ${low ? '' : value}</div></div>`;
  }

  /* Dragging a finger on the tile sets the brightness, position, speed or volume */
  declare _g: { x0: number; y0: number; v0: number; cur: number | null; down: boolean };
  dragStart(e: PointerEvent, sl: Drag) { this._g = { down: true, x0: e.clientX, y0: e.clientY, v0: sl.v, cur: null }; }
  drag(e: PointerEvent, sl: Drag) {
    const g = this._g;
    if (!g || !g.down) return;
    /* Button already released (the release landed on the panel opened by a long press):
       otherwise, merely hovering the mouse over the tile kept setting the value */
    if (e.pointerType === 'mouse' && e.buttons === 0) { g.down = false; return; }
    const card = e.currentTarget as HTMLElement;
    const dx = e.clientX - g.x0; const dy = e.clientY - g.y0;
    if (g.cur == null) {
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy)) return;
      card._slid = true; if (card._cancelHold) card._cancelHold();
      this._drag = true; card.classList.add('sliding');
      try { card.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    }
    const w = card.getBoundingClientRect().width;
    g.cur = Math.max(0, Math.min(100, g.v0 + (dx / w) * 100));
    const fill = card.querySelector<HTMLElement>(':scope > .fill');
    const hint = card.querySelector<HTMLElement>('.hint .fill');
    const big = card.querySelector<HTMLElement>('.big');
    if (fill && !sl.vol) fill.style.width = `${g.cur}%`;
    if (hint) hint.style.width = `${g.cur}%`;
    if (big) big.textContent = sl.label(g.cur);
  }
  dragFinish(sl: Drag) {
    const g = this._g;
    if (!g) return;
    g.down = false;
    if (g.cur == null) return;
    const v = g.cur; g.cur = null;
    this.shadowRoot.querySelector<HTMLElement>('.card')?.classList.remove('sliding');
    this._drag = false;
    /* Nothing changed in the house: back to the real value (once the finger is up, if it is already on another drag) */
    refused(sl.commit(v)).then((no) => { if (no && this._drag) this._pending = true; else if (no) this.redraw(); });
    this.dragEnd();
  }
}

/** What a drag sets on the tile */
interface Drag { v: number; bg: string; vol?: boolean; label: (v: number) => string; commit: (v: number) => unknown }
