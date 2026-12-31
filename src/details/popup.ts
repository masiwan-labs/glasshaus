import { bucket, fetchHistory, since } from './history.ts';
import { LitElement, html, nothing, svg, unsafeCSS, type TemplateResult } from 'lit';
import { live } from 'lit/directives/live.js';
import { refused, safeCall } from '../core/confirm.ts';
import { WEATHER_ICON, defaultIcon, domainOf, domainText, entIcon, fire, hvacActionText, icon, isActive, isUnavailable, num, stateIcon, stateLabel, stateText, toggleEntity, weatherText } from '../core/utils.ts';
import { hourText, locale, pct, plural, t } from '../core/i18n.ts';
import { nowPlaying, playerCan, playerIds } from '../core/media.ts';
import type { CardConfig, Hass, HassEntity } from '../types.ts';
import type { Point } from './history.ts';
import { slider } from '../core/lit.ts';
import { canDo, partIds, vacuumBattery, vacuumParts, wearsOf, type WearPart } from '../core/vacuum.ts';
import { BASE_CSS } from '../core/styles.ts';
/* ------------------------------------------------------------------ */
/* Glass details panel (replaces the "more-info" dialog)              */
/* ------------------------------------------------------------------ */
export const HVAC_MODES: Record<string, [string, string]> = { off: ['Off', 'mdi:power'], heat: ['Heat', 'mdi:fire'], cool: ['hvac|Cool', 'mdi:snowflake'], heat_cool: ['Auto', 'mdi:sun-snowflake-variant'], auto: ['Auto', 'mdi:thermostat-auto'], dry: ['moisture|Dry', 'mdi:water-percent'], fan_only: ['Ventilation', 'mdi:fan'] };
export const PRESETS: Record<string, string> = { eco: 'Eco', comfort: 'Comfort', away: 'Away', sleep: 'Night', boost: 'Boost', home: 'My home', none: 'None', activity: 'Activity' };
const WEAR_NAMES: Record<WearPart, string> = { filter: 'Filter', main_brush: 'Main brush', side_brush: 'Side brush', mop: 'Mop', dust_bag: 'Dust bag', sensors: 'Sensors', strainer: 'Dock strainer', dock_brush: 'Dock brush' };
const presetText = (m: string): string => (PRESETS[m] ? t(PRESETS[m]) : m);
export const SWATCHES = [[255, 180, 107], [255, 236, 200], [255, 255, 255], [255, 120, 80], [255, 70, 140], [170, 110, 255], [80, 150, 255], [70, 220, 170]];

/* Domains whose panel is made of buttons */
const SILENT = new Set(['light', 'climate', 'cover', 'fan', 'lock', 'switch', 'input_boolean', 'automation', 'media_player']);

/* The panel's style (on top of the shared style) */
const POPUP_CSS = `.wrap{position:fixed;inset:0;z-index:1000;display:flex;align-items:flex-end;justify-content:center;opacity:0;transition:opacity .25s}
    .wrap.in{opacity:1}
    .bd{position:absolute;inset:0;background:rgba(0,0,0,.42)}
    .sheet{position:relative;width:100%;max-width:460px;max-height:92vh;overflow-y:auto;border-radius:32px 32px 0 0;padding:14px 20px calc(24px + env(safe-area-inset-bottom));
      transform:translateY(40px);transition:transform .28s cubic-bezier(.2,.8,.2,1);--_glass:var(--gh-popup,var(--gh-glass,rgba(30,36,52,.6)))}
    .wrap.in .sheet{transform:none}
    .sheet.card{background:var(--gh-popup-background,color-mix(in srgb,var(--primary-background-color,#0c1322) 55%,transparent))}
    @media (min-width:700px){.wrap{align-items:center}.sheet{border-radius:32px;padding-bottom:24px}}
    .grab{position:relative;width:40px;height:5px;border-radius:3px;background:var(--_muted);opacity:.5;margin:0 auto 12px;cursor:grab;touch-action:none}
    .grab::before{content:'';position:absolute;inset:-14px -60px -10px}
    .top{touch-action:none}.top .x{touch-action:manipulation}
    .sheet.dragging{transition:none;user-select:none;-webkit-user-select:none}.sheet.dragging .grab{cursor:grabbing}
    .top{display:flex;align-items:center;gap:12px;margin-bottom:18px}.top .t{flex:1;min-width:0}
    .top h2{margin:0;font-size:20px;font-weight:700;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .x{background:var(--_chip);box-shadow:var(--_ring);border:0;color:var(--_text);width:40px;height:40px;border-radius:50%;cursor:pointer;display:flex;align-items:center;justify-content:center}
    .main{display:flex;gap:18px;align-items:stretch;justify-content:center;margin:6px 0 18px}
    .side{display:flex;flex-direction:column;gap:12px;justify-content:center}
    .vs{position:relative;width:112px;height:290px;border-radius:34px;background:var(--_chip);overflow:hidden;cursor:pointer;touch-action:none;border:1px solid var(--_line)}
    .vs .vf{position:absolute;left:0;right:0;bottom:0;height:var(--v);background:var(--_fillc,var(--_on));transition:height .12s}
    .vs .vl{position:absolute;left:0;right:0;top:18px;text-align:center;font-weight:800;font-size:20px;mix-blend-mode:normal}
    .vs ha-icon{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);--mdc-icon-size:26px;color:var(--_onT)}
    .hs{position:relative;height:46px;border-radius:23px;background:var(--_chip);overflow:hidden;cursor:pointer;touch-action:none;border:1px solid var(--_line)}
    .hs .vf{position:absolute;left:0;top:0;bottom:0;width:var(--v);background:var(--_fillc,var(--_text));opacity:.9}
    .hs .vl{position:absolute;inset:0;display:flex;align-items:center;justify-content:space-between;padding:0 16px;font-size:13px;font-weight:700;mix-blend-mode:difference;color:#fff}
    .hs.ct{background:linear-gradient(90deg,#ffb46b,#fff3e0,#cfe3ff)}.hs.ct .vf{background:none;min-width:44px}.hs.ct .vf::after{content:'';position:absolute;right:5px;top:50%;width:34px;height:34px;margin-top:-17px;border-radius:50%;box-sizing:border-box;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.28),inset 0 0 0 1px rgba(0,0,0,.06)}
    .sec{margin-top:16px}.sec h3{margin:0 0 8px;font-size:13px;font-weight:600;color:var(--_muted)}
    .chips{display:flex;flex-wrap:wrap;gap:8px}
    .chip{display:flex;align-items:center;gap:6px;padding:10px 14px;border-radius:999px;background:var(--_chip);border:1px solid var(--_line);color:var(--_text);font:inherit;font-size:13px;font-weight:600;cursor:pointer;min-height:44px}
    .chip ha-icon{--mdc-icon-size:18px}.chip.on{background:var(--_on);color:var(--_onT);border-color:transparent}
    .sw{width:44px;height:44px;border-radius:50%;border:2px solid var(--_line);cursor:pointer}
    .big{font-size:64px;font-weight:800;letter-spacing:-2px;line-height:1;text-align:center}
    /* Fixed middle column: − and + stay in place whatever the number (21° or 20.5°) */
    .bigrow{display:grid;grid-template-columns:60px minmax(0,186px) 60px;align-items:center;justify-content:center;gap:8px;margin:10px 0 6px}
    .bigrow .big{font-size:min(64px,17vw);white-space:nowrap}
    .bigrow .rb{width:60px;height:60px}.bigrow .rb ha-icon{--mdc-icon-size:26px}
    .center{text-align:center}.sub{font-size:14px;margin-top:6px}
    .orb{width:150px;height:150px;border-radius:50%;margin:10px auto 8px;display:flex;align-items:center;justify-content:center;cursor:pointer;border:1px solid var(--_line);
      background:var(--_chip);color:var(--_text);transition:background .3s,transform .15s;font:inherit}
.orb{transition:background .4s,color .4s,box-shadow .4s,transform .15s}.orb.on{box-shadow:0 0 40px -10px var(--_on)}
    .orb:active{transform:scale(.96)}.orb ha-icon{--mdc-icon-size:54px}.orb.on{background:var(--_on);color:var(--_onT)}.orb.ok{background:var(--_ok);color:var(--_okI)}.orb.heat{background:var(--_heat);color:var(--_heatI)}
    .art{width:220px;height:220px;border-radius:28px;margin:4px auto 16px;background:conic-gradient(from 40deg,#6b4c8a,#d58a5a,#3a5f8a,#6b4c8a);background-size:cover;background-position:center;box-shadow:0 18px 40px rgba(0,0,0,.35)}
    .ctl{display:flex;justify-content:center;align-items:center;gap:14px;margin:14px 0}.ctl .rb{width:58px;height:58px}.ctl .rb.main{width:70px;height:70px;background:var(--_accent);color:var(--_accentT);border-color:transparent;align-items:center;margin:0}
    .graph{width:100%;height:140px;display:block}
    .stats{display:flex;justify-content:space-between;margin-top:10px;font-size:13px}.stats b{display:block;font-size:16px}
    .tl{display:flex;height:26px;border-radius:8px;overflow:hidden;background:var(--_track)}.tl div{height:100%}
    .rows{display:flex;flex-direction:column;gap:2px}.row{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--_line);font-size:14px}
    .row:last-child{border:0}.row span:last-child{font-weight:600;text-align:right}
    .day{display:grid;grid-template-columns:56px 32px 38px 1fr 38px;align-items:center;gap:8px;padding:8px 0;font-size:14px;font-weight:600}
    .day .rng{height:6px;border-radius:3px;background:var(--_track);position:relative}.day .rng div{position:absolute;top:0;bottom:0;border-radius:3px;background:linear-gradient(90deg,var(--_coolI),var(--_heatI))}
    .foot{display:flex;justify-content:space-between;align-items:center;margin-top:20px;font-size:12px}
    .link{background:none;border:0;color:var(--_accent);font:inherit;font-weight:700;cursor:pointer;padding:10px 0}`;

export class GlassPopup extends LitElement {
  static styles = unsafeCSS(BASE_CSS + POPUP_CSS);
  /** Entity of the open panel (null: closed) */
  declare _id: string | null;
  /** Displayed entity: stays visible during the closing animation */
  declare _shown: string | null;
  /** Panel has entered the screen ("in" class: opening fade and slide) */
  declare _in: boolean;
  declare _hass: Hass;
  declare _node: HTMLElement | null;
  declare _hist: Point[] | null;
  declare _fc: Record<string, any[]>;
  declare _range: number;
  declare _lastState: string | undefined;
  declare _orbChg: string;
  declare _first: boolean;
  declare _openedAt: number;
  declare _subs: Promise<unknown>[] | null;
  declare _drag: boolean;
  declare _key: (e: KeyboardEvent) => void;
  /** Swipe-down-to-close gesture in progress (start point and time) */
  declare _swipe: { id: number; y: number; t: number; dy: number } | null;
  declare _swipedAt: number;
  declare _spinning: WeakSet<Element>;
  constructor() {
    super();
    this._range = 24;
    this._id = null;
    this._shown = null;
    this._key = (e) => { if (e.key === 'Escape') this.close(); };
  }
  protected createRenderRoot() {
    const root = super.createRenderRoot();
    /* Safety net: a click arriving right after opening comes from the gesture
       that opened the panel; it must neither close it nor press a button. */
    root.addEventListener('click', (e) => {
      const now = performance.now();
      /* Same for the click that ends a swipe on the handle */
      if (now - (this._openedAt || 0) < 350 || now - (this._swipedAt || 0) < 100) { e.stopPropagation(); e.preventDefault(); }
    }, true);
    return root;
  }
  get isOpen() { return !!this._id; }
  open(hass: Hass, entityId: string, node: HTMLElement | null) {
    this._openedAt = performance.now(); this._hass = hass; this._id = entityId; this._shown = entityId; this._node = node; this._hist = null; this._fc = {}; this._range = 24; this._lastState = undefined;
    this._in = false; this._first = true; this._swipe = null;
    const sheet = this.renderRoot?.querySelector<HTMLElement>('.sheet');
    if (sheet) { sheet.style.transform = ''; sheet.style.transition = ''; sheet.classList.remove('dragging'); }
    document.addEventListener('keydown', this._key);
    this.requestUpdate();
    /* The panel enters the screen right after its first render */
    this.updateComplete.then(() => requestAnimationFrame(() => requestAnimationFrame(() => { if (this._id === entityId) { this._in = true; this.requestUpdate(); } })));
    this._loadExtra();
  }
  close() {
    document.removeEventListener('keydown', this._key);
    (this._subs || []).forEach((p) => p.then((u) => { if (typeof u === 'function') u(); }));
    this._subs = null;
    if (this._shown) {
      this._in = false; this._first = false;
      this.requestUpdate();
      setTimeout(() => { if (!this._id) { this._shown = null; this.requestUpdate(); } }, 260);
    }
    this._id = null;
  }
  /* Swipe down on the handle (or the header) to close, like a native bottom sheet */
  private _swipeStart(e: PointerEvent) {
    if (e.button !== 0 || (e.target as HTMLElement).closest('button') || !this._in) return;
    const zone = e.currentTarget as HTMLElement;
    this._swipe = { id: e.pointerId, y: e.clientY, t: performance.now(), dy: 0 };
    zone.setPointerCapture?.(e.pointerId);
    zone.closest('.sheet')!.classList.add('dragging');
  }
  private _swipeMove(e: PointerEvent) {
    const s = this._swipe;
    if (!s || s.id !== e.pointerId) return;
    const raw = e.clientY - s.y;
    /* Down follows the finger; up resists (the panel is already fully open) */
    s.dy = raw > 0 ? raw : raw / 6;
    const sheet = this.renderRoot.querySelector<HTMLElement>('.sheet')!;
    sheet.style.transform = `translateY(${s.dy}px)`;
    const wrap = this.renderRoot.querySelector<HTMLElement>('.wrap')!;
    wrap.style.opacity = String(Math.max(0.3, 1 - Math.max(0, s.dy) / (sheet.offsetHeight || 400)));
  }
  private _swipeEnd(e: PointerEvent) {
    const s = this._swipe;
    if (!s || s.id !== e.pointerId) return;
    this._swipe = null;
    const sheet = this.renderRoot.querySelector<HTMLElement>('.sheet')!;
    const wrap = this.renderRoot.querySelector<HTMLElement>('.wrap')!;
    sheet.classList.remove('dragging');
    wrap.style.opacity = '';
    const speed = s.dy / Math.max(1, performance.now() - s.t); // px per ms
    const far = s.dy > Math.min(120, sheet.offsetHeight * 0.25);
    const flick = s.dy > 30 && speed > 0.5;
    if (e.type !== 'pointercancel' && (far || flick)) {
      /* Leave from where the finger let go, then the usual closing */
      sheet.style.transform = 'translateY(100%)';
      this.close();
    } else {
      sheet.style.transform = '';
    }
    /* A drag is not a click: swallow the click that follows the release */
    if (Math.abs(s.dy) > 6) this._swipedAt = performance.now();
  }
  set hass(h: Hass) {
    const old = this._hass; this._hass = h;
    if (!this._id || this._drag) return;
    /* A robot vacuum: its battery, its settings and its wear are other entities. A TV: its title can come from another player */
    const ids = [this._id, ...(domainOf(this._id) === 'vacuum' ? partIds(vacuumParts(h, this._id)) : []),
      ...(domainOf(this._id) === 'media_player' ? playerIds(h, this._id, this._titleFrom).slice(1) : [])];
    if (!old || ids.some((id) => old.states[id] !== h.states[id])) { this._first = false; this.requestUpdate(); }
  }
  /** The player that gives the title, chosen in the settings of the card that opened the panel */
  private get _titleFrom(): string | undefined { const c = (this._node as { _config?: CardConfig } | null)?._config; return c?.entity === this._shown ? c?.title_entity : undefined; }
  get st(): HassEntity | undefined { return this._hass && this._shown ? this._hass.states[this._shown] : undefined; }
  async _loadExtra() {
    const st = this.st; if (!st) return;
    const d = domainOf(this._id);
    if (d === 'sensor' || d === 'binary_sensor' || d === 'climate') {
      try { this._hist = await fetchHistory(this._hass, this._id!, this._range); this._refresh(); } catch (e) { /* ignore */ }
    }
    if (d === 'weather' && this._hass.connection) {
      this._subs = ['hourly', 'daily'].map((type) => this._hass.connection!
        .subscribeMessage((ev: any) => { this._fc[type] = ev.forecast; this._refresh(); }, { type: 'weather/subscribe_forecast', forecast_type: type, entity_id: this._id })
        .catch(() => null));
    }
  }
  /* Redraws the open panel (history or forecast arrived…) */
  _refresh() { if (!this._id) return; this._first = false; this.requestUpdate(); }
  call(domain: string, service: string, data: Record<string, any> = {}) { return safeCall(this._hass, [domain, service, { entity_id: this._shown, ...data }]); }

  /* Sliders: vertical (brightness, position) and horizontal (color temperature, volume, speed) */
  vslider(key: string, v: number, label: string, iconName?: string) {
    return html`<div class="vs" data-k=${key} style="--v:${v}%" role="slider" aria-valuenow=${Math.round(v)} aria-label=${label} tabindex="0" ${this.slider(key, true)}><div class="vf"></div><div class="vl" .textContent=${live(label)}></div>${iconName ? icon(iconName) : ''}</div>`;
  }
  hslider(key: string, v: number, left: string, right: string, cls = '') {
    return html`<div class="hs ${cls}" data-k=${key} style="--v:${v}%" role="slider" aria-valuenow=${Math.round(v)} tabindex="0" ${this.slider(key, false)}><div class="vf"></div><div class="vl"><span>${left}</span><span .textContent=${live(right)}></span></div></div>`;
  }
  /* Nothing changed in the house: the slider goes back to the value of the last render */
  private async _putBack(k: string) {
    if (this._drag) return;
    this._refresh();
    await this.updateComplete;
    const el = this.renderRoot.querySelector<HTMLElement>(`[data-k=${k}]`);
    if (el && !this._drag) el.style.setProperty('--v', `${el.getAttribute('aria-valuenow')}%`);
  }
  /* Slider gestures: drag, or keyboard arrows; the value is only sent on release */
  slider(k: string, green: boolean) {
    const st = this.st!; const a = st.attributes;
    const send = (v: number) => {
      if (k === 'brightness') return v <= 0 ? this.call('light', 'turn_off') : this.call('light', 'turn_on', { brightness_pct: Math.round(v) });
      if (k === 'kelvin') { const mn = a.min_color_temp_kelvin || 2000; const mx = a.max_color_temp_kelvin || 6500; return this.call('light', 'turn_on', { color_temp_kelvin: Math.round(mn + (v / 100) * (mx - mn)) }); }
      if (k === 'position') return this.call('cover', 'set_cover_position', { position: Math.round(v) });
      if (k === 'volume') return this.call('media_player', 'volume_set', { volume_level: Math.round(v) / 100 });
      if (k === 'percentage') return this.call('fan', 'set_percentage', { percentage: Math.round(v) });
      return null;
    };
    const commit = (v: number) => refused(send(v)).then((no) => { if (no) this._putBack(k); });
    const label = (v: number) => (k === 'brightness' ? (v <= 0 ? t('light|Off') : pct(Math.round(v))) : k === 'position' ? (v <= 0 ? t('Closed') : pct(Math.round(v))) : null);
    return slider({
      at: (el, e) => {
        const r = el.getBoundingClientRect();
        const f = green ? (r.bottom - e.clientY) / r.height : (e.clientX - r.left) / r.width;
        return Math.max(0, Math.min(100, f * 100));
      },
      show: (el, v) => {
        el.style.setProperty('--v', `${v}%`);
        const l = label(v); const vl = el.querySelector<HTMLElement>('.vl')!;
        if (l && green) vl.textContent = l; else if (!green && (k === 'volume' || k === 'percentage')) vl.lastElementChild!.textContent = pct(Math.round(v));
      },
      startIdx: () => { this._drag = true; },
      endIdx: (v) => { this._drag = false; commit(v); },
      keyboardInput: (v) => commit(v),
    });
  }
  /* The orb (big round button): animates when the state just changed */
  orb(cls: string) { return `orb ${cls}${this._orbChg ? ` ${this._orbChg}` : ''}`; }

  body(st: HassEntity): TemplateResult {
    const d = domainOf(this._shown); const a = st.attributes; const s = st.state;
    const on = isActive(st);
    const toggle = () => toggleEntity(this._hass, this._shown!);
    const svc = (service: string) => () => this.call(d, service);
    /* Nothing to control on a device that no longer answers, and nothing to say about its state */
    if (isUnavailable(st) && SILENT.has(d)) {
      return html`<div class=${this.orb('')} style="cursor:default">${stateIcon(st)}</div><div class="center m" style="font-size:24px;font-weight:800">${stateText(s)}</div>`;
    }
    switch (d) {
      case 'light': {
        const modes = a.supported_color_modes || [];
        const dim = modes.some((m) => m !== 'onoff') || a.brightness != null;
        const br = s === 'on' ? (a.brightness != null ? Math.round(a.brightness / 2.55) : 100) : 0;
        const ct = modes.includes('color_temp');
        const col = modes.some((m) => ['hs', 'rgb', 'xy', 'rgbw', 'rgbww'].includes(m));
        const fill = a.rgb_color ? `rgb(${a.rgb_color.join(',')})` : 'var(--_on)';
        let k = 0; let mn = 0; let mx = 0;
        if (ct) { mn = a.min_color_temp_kelvin || 2000; mx = a.max_color_temp_kelvin || 6500; k = a.color_temp_kelvin || mn; }
        return html`<div class="main" style="--_fillc:${fill}">${dim ? this.vslider('brightness', br, s === 'on' ? pct(br) : t('light|Off'), 'mdi:lightbulb') : ''}
          <div class="side"><button class=${this.orb(on ? 'on' : '')} data-act="toggle" aria-label=${t('Turn on or off')} style="width:${dim ? 92 : 150}px;height:${dim ? 92 : 150}px" @click=${toggle}>${icon(on ? 'mdi:lightbulb-on' : 'mdi:lightbulb-outline')}</button></div></div>${ct ? html`<div class="sec"><h3>${t('White temperature')}</h3>${this.hslider('kelvin', ((k - mn) / (mx - mn)) * 100, t('Warm'), t('Cold'), 'ct')}</div>` : ''}${col ? html`<div class="sec"><h3>${t('Colour')}</h3><div class="chips">${SWATCHES.map((c, i) => html`<button class="sw" data-sw=${i} aria-label=${t('Colour {n}', { n: i + 1 })} style="background:rgb(${c.join(',')})" @click=${() => this.call('light', 'turn_on', { rgb_color: SWATCHES[i] })}></button>`)}</div></div>` : ''}`;
      }
      case 'climate': {
        const step = a.target_temp_step || 0.5;
        const target = a.temperature;
        const setpoint = (delta: number) => () => {
          const v = Math.round((Number(this.st!.attributes.temperature) + delta) * 10) / 10;
          this.call('climate', 'set_temperature', { temperature: v });
        };
        return html`<div class="center"><div class="lbl m">${hvacActionText(a.hvac_action) || stateText(s) || s} · ${t('currently {temp}°', { temp: num(a.current_temperature, 1) })}${a.current_humidity != null ? ` · ${pct(num(a.current_humidity, 0))}` : ''}</div></div>
          <div class="bigrow"><button class="rb" data-step="-${step}" aria-label=${t('Lower')} @click=${setpoint(-step)}>${icon('mdi:minus')}</button><div class="big">${target != null ? num(target, 1) + '°' : '—'}</div><button class="rb" data-step=${step} aria-label=${t('Raise')} @click=${setpoint(step)}>${icon('mdi:plus')}</button></div>${a.hvac_modes ? html`<div class="sec"><h3>${t('Mode')}</h3><div class="chips">${a.hvac_modes.map((m) => html`<button class="chip ${m === s ? 'on' : ''}" data-hvac=${m} @click=${() => this.call('climate', 'set_hvac_mode', { hvac_mode: m })}>${icon((HVAC_MODES[m] || [])[1] || 'mdi:thermostat')}${HVAC_MODES[m] ? t(HVAC_MODES[m][0]) : m}</button>`)}</div></div>` : ''}${a.preset_modes ? html`<div class="sec"><h3>${t('Preset')}</h3><div class="chips">${a.preset_modes.map((m) => html`<button class="chip ${m === a.preset_mode ? 'on' : ''}" data-preset=${m} @click=${() => this.call('climate', 'set_preset_mode', { preset_mode: m })}>${presetText(m)}</button>`)}</div></div>` : ''}${this.historyBlock(t('Temperature (24 h)'))}`;
      }
      case 'cover': {
        const pos = a.current_position;
        return html`<div class="main" style="--_fillc:var(--_coolI)">${pos != null ? this.vslider('position', pos, pos === 0 ? t('Closed') : pct(pos), 'mdi:window-shutter-open') : ''}
          <div class="side"><button class="rb" style="width:64px;height:64px" data-svc="open_cover" aria-label=${t('Open up')} @click=${svc('open_cover')}>${icon('mdi:arrow-up')}</button>
          <button class="rb" style="width:64px;height:64px" data-svc="stop_cover" aria-label=${t('Stop')} @click=${svc('stop_cover')}>${icon('mdi:stop')}</button>
          <button class="rb" style="width:64px;height:64px" data-svc="close_cover" aria-label=${t('Close')} @click=${svc('close_cover')}>${icon('mdi:arrow-down')}</button></div></div>`;
      }
      case 'fan': {
        return html`<button class=${this.orb(on ? `on spin${(a.percentage ?? 50) >= 67 ? ' fast' : (a.percentage ?? 50) < 34 ? ' slow' : ''}` : '')} data-act="toggle" aria-label=${t('On / off')} @click=${toggle}>${icon('mdi:fan')}</button><div class="center sub m">${stateLabel(this._hass, st)}</div>${a.percentage != null ? html`<div class="sec"><h3>${t('Speed')}</h3>${this.hslider('percentage', on ? a.percentage : 0, t('Speed'), pct(on ? a.percentage : 0))}</div>` : ''}${a.oscillating != null ? html`<div class="sec chips"><button class="chip ${a.oscillating ? 'on' : ''}" data-osc="1" @click=${() => this.call('fan', 'oscillate', { oscillating: !a.oscillating })}>${icon('mdi:arrow-oscillating')}${t('Oscillation')}</button></div>` : ''}${a.preset_modes ? html`<div class="sec"><h3>${t('Mode')}</h3><div class="chips">${a.preset_modes.map((m) => html`<button class="chip ${m === a.preset_mode ? 'on' : ''}" data-fpreset=${m} @click=${() => this.call('fan', 'set_preset_mode', { preset_mode: m })}>${presetText(m)}</button>`)}</div></div>` : ''}`;
      }
      case 'media_player': {
        const now = nowPlaying(this._hass, st, this._titleFrom);
        const pic = now.picture;
        const playing = now.playing;
        const vol = a.volume_level != null ? Math.round(a.volume_level * 100) : null;
        return html`<div class="art" style=${pic ? `background-image:url('${pic}')` : nothing}></div>
          <div class="center"><div style="font-size:24px;font-weight:800">${now.title || (s === 'off' ? t('Off') : now.app || t('Nothing playing'))}</div><div class="sub m">${[now.artist, now.title && now.app].filter(Boolean).join(' · ') || stateLabel(this._hass, st)}</div></div>
          <div class="ctl"><button class="rb" data-svc="media_previous_track" aria-label=${t('Previous')} @click=${svc('media_previous_track')}>${icon('mdi:skip-previous')}</button>
          <button class="rb main" data-svc="media_play_pause" aria-label=${playing ? t('Pause') : t('Play')} @click=${svc('media_play_pause')}>${icon(playing ? 'mdi:pause' : 'mdi:play')}</button>
          <button class="rb" data-svc="media_next_track" aria-label=${t('Next')} @click=${svc('media_next_track')}>${icon('mdi:skip-next')}</button></div>${vol != null ? html`<div class="sec">${this.hslider('volume', vol, a.is_volume_muted ? t('Muted') : t('Volume'), pct(vol))}</div>` : ''}${a.source_list ? html`<div class="sec"><h3>${t('Source')}</h3><div class="chips">${a.source_list.map((x) => html`<button class="chip ${x === a.source ? 'on' : ''}" data-src=${x} @click=${() => this.call('media_player', 'select_source', { source: x })}>${x}</button>`)}</div></div>` : ''}<div class="sec chips"><button class="chip" data-svc=${s === 'off' ? 'turn_on' : 'turn_off'} @click=${svc(s === 'off' ? 'turn_on' : 'turn_off')}>${icon('mdi:power')}${s === 'off' ? t('Turn on') : t('Turn off')}</button>${(vol == null || !playerCan(st, 'volume')) && playerCan(st, 'step') && s !== 'off' ? html`<button class="chip" data-svc="volume_down" aria-label=${t('Volume down')} @click=${svc('volume_down')}>${icon('mdi:volume-minus')}</button><button class="chip" data-svc="volume_up" aria-label=${t('Volume up')} @click=${svc('volume_up')}>${icon('mdi:volume-plus')}</button>` : ''}${(vol != null || playerCan(st, 'step')) && playerCan(st, 'mute') ? html`<button class="chip ${a.is_volume_muted ? 'on' : ''}" data-mute="1" @click=${() => this.call('media_player', 'volume_mute', { is_volume_muted: !a.is_volume_muted })}>${icon('mdi:volume-off')}${t('Mute')}</button>` : ''}</div>`;
      }
      case 'lock': {
        const locked = s === 'locked';
        return html`<button class=${this.orb(locked ? 'ok' : s === 'unknown' ? '' : 'heat')} data-act="toggle" aria-label=${locked ? t('Unlock') : t('Lock it')} @click=${toggle}>${icon(s === 'unknown' ? 'mdi:lock-question' : locked ? 'mdi:lock' : 'mdi:lock-open-variant')}</button>
          <div class="center"><div style="font-size:24px;font-weight:800">${stateLabel(this._hass, st)}</div><div class="sub m">${locked ? t('Tap to unlock') : t('Tap to lock')}</div></div>`;
      }
      case 'vacuum': {
        const battery = vacuumBattery(this._hass, st.entity_id);
        return html`<button class=${this.orb(on ? 'on' : '')} data-act="toggle" @click=${toggle}>${icon('mdi:robot-vacuum')}</button><div class="center sub m">${stateLabel(this._hass, st)}${battery !== undefined ? ` · ${t('battery {value}', { value: pct(Math.round(battery)) })}` : ''}</div>
          <div class="ctl"><button class="rb" data-svc="start" aria-label=${t('Start')} @click=${svc('start')}>${icon('mdi:play')}</button><button class="rb" data-svc="pause" aria-label=${t('Pause')} @click=${svc('pause')}>${icon('mdi:pause')}</button><button class="rb" data-svc="return_to_base" aria-label=${t('Return to dock')} @click=${svc('return_to_base')}>${icon('mdi:home-import-outline')}</button></div>${this.vacuumBlock(st)}`;
      }
      case 'scene': case 'script': case 'button': case 'input_button':
        return html`<button class=${this.orb('')} data-act="toggle" aria-label=${t('Run')} @click=${toggle}>${icon(defaultIcon(st))}</button><div class="center sub m">${t('Tap to run')}</div>`;
      case 'sensor': {
        const numeric = !Number.isNaN(Number(s));
        return html`<div class="center"><div class="big" style="font-size:52px">${stateLabel(this._hass, st)}</div></div>${numeric ? this.historyBlock() : ''}`;
      }
      case 'binary_sensor': return html`<div class="center"><div class="big" style="font-size:44px">${stateLabel(this._hass, st)}</div></div>${this.timelineBlock()}`;
      case 'weather': return this.weatherBlock(st);
      case 'person': case 'device_tracker':
        return html`<div class=${this.orb(s === 'home' ? 'ok' : '')} style="cursor:default">${icon(s === 'home' ? 'mdi:home-account' : 'mdi:account-arrow-right')}</div><div class="center" style="font-size:24px;font-weight:800">${stateLabel(this._hass, st)}</div>`;
      case 'switch': case 'input_boolean': case 'automation':
        return html`<button class=${this.orb(on ? 'on' : '')} data-act="toggle" aria-label=${t('Turn on or off')} @click=${toggle}>${icon(defaultIcon(st))}</button><div class="center" style="font-size:24px;font-weight:800">${stateLabel(this._hass, st)}</div>`;
      default:
        return html`<div class="center"><div class="big" style="font-size:40px">${stateLabel(this._hass, st)}</div></div>
          <div class="sec rows">${Object.entries(a).filter(([k]) => !['friendly_name', 'icon', 'entity_picture'].includes(k)).slice(0, 12).map(([k, v]) => html`<div class="row"><span class="m">${k}</span><span>${typeof v === 'object' ? JSON.stringify(v) : v}</span></div>`)}</div>`;
    }
  }
  historyBlock(title?: string) {
    const ranges: [number, string][] = [[6, t('{n} h', { n: 6 })], [24, t('{n} h', { n: 24 })], [168, t('{n} d', { n: 7 })]];
    const pts = this._hist ? bucket(this._hist, this._range, 48).filter((v) => v != null) : [];
    let g: TemplateResult = html`<div class="center m lbl" style="padding:40px 0">${t('Loading…')}</div>`;
    if (pts.length > 1) {
      const lo = Math.min(...pts); const hi = Math.max(...pts); const sp = hi - lo || 1;
      const xy = pts.map((v, i) => [(i / (pts.length - 1)) * 300, 110 - ((v - lo) / sp) * 95]);
      const line = xy.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
      const avg = pts.reduce((x, y) => x + y, 0) / pts.length;
      const unit = (this.st!.attributes.unit_of_measurement || (domainOf(this._shown) === 'climate' ? '°' : '')).replace('°C', '°');
      g = html`<svg class="graph" viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--_accent)" stop-opacity=".45"/><stop offset="1" stop-color="var(--_accent)" stop-opacity="0"/></linearGradient></defs>
        ${svg`<path d="${line} L300 120 L0 120Z" fill="url(#ga)"/><path d=${line} fill="none" stroke="var(--_accent)" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>`}</svg>
        <div class="stats"><div><span class="m">${t('Min')}</span><b>${num(lo, 1)} ${unit}</b></div><div><span class="m">${t('Average')}</span><b>${num(avg, 1)} ${unit}</b></div><div style="text-align:right"><span class="m">${t('Max')}</span><b>${num(hi, 1)} ${unit}</b></div></div>`;
    }
    const period = (h: number) => async () => {
      this._range = h; this._hist = null; this._refresh();
      try { this._hist = await fetchHistory(this._hass, this._id!, this._range); this._refresh(); } catch (e) { /* ignore */ }
    };
    return html`<div class="sec"><h3>${title || t('History')}</h3><div class="chips" style="margin-bottom:10px">${ranges.map(([h, l]) => html`<button class="chip ${h === this._range ? 'on' : ''}" data-range=${h} @click=${period(h)}>${l}</button>`)}</div>${g}</div>`;
  }
  timelineBlock() {
    if (!this._hist || !this._hist.length) return html`<div class="sec center m lbl">${t('Loading…')}</div>`;
    const hist = this._hist;
    const end = Date.now(); const start = end - this._range * 3600e3;
    const segs = hist.map((p, i) => {
      const a = Math.max(p.t, start); const b = i + 1 < hist.length ? hist[i + 1].t : end;
      return html`<div style="width:${(Math.max(0, b - a) / (end - start)) * 100}%;background:${p.s === 'on' ? 'var(--_heatI)' : 'transparent'}"></div>`;
    });
    const n = hist.filter((p) => p.s === 'on').length;
    return html`<div class="sec"><h3>${t('Last 24 h')} · ${plural(n, '{n} trigger', '{n} triggers')}</h3><div class="tl">${segs}</div>
      <div class="stats m"><span>${t('24 h ago')}</span><span>${t('now')}</span></div></div>`;
  }
  /* Robot vacuum: suction, mop, last run and wear, each one only if the robot gives it */
  vacuumBlock(st: HassEntity) {
    const h = this._hass, p = vacuumParts(h, st.entity_id), off = st.state === 'unavailable';
    const words = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' ');
    const choice = (title: string, list: string[], now: string | undefined, text: (v: string) => string | undefined, pick: (v: string) => void) => (list.length > 1
      ? html`<div class="sec"><h3>${title}</h3><div class="chips">${list.map((v) => html`<button class="chip ${v === now ? 'on' : ''}" aria-pressed=${String(v === now)} data-choice=${v} ?disabled=${off} @click=${() => pick(v)}>${words(text(v) || v)}</button>`)}</div></div>` : '');
    const select = (title: string, id?: string) => {
      const s = h.states[id || ''];
      return s && s.state !== 'unavailable' ? choice(title, s.attributes.options || [], s.state, (v) => h.formatEntityState?.(s, v), (v) => { h.callService('select', 'select_option', { entity_id: id, option: v }); }) : '';
    };
    const speeds: string[] = canDo(st, 'suction') ? st.attributes.fan_speed_list || [] : [];
    const last = since(h.states[p.lastClean || '']?.state || '');
    const wears = wearsOf(h, p);
    return html`${choice(t('Suction'), speeds, st.attributes.fan_speed, (v) => h.formatEntityAttributeValue?.(st, 'fan_speed', v), (v) => this.call('vacuum', 'set_fan_speed', { fan_speed: v }))}
      ${select(t('Mopping'), p.mopMode)}${select(t('Water'), p.water)}
      ${last || wears.length ? html`<div class="sec"><h3>${t('Care')}</h3><div class="rows">${last ? html`<div class="row"><span class="m">${t('Last clean')}</span><span>${last}</span></div>` : ''}
        ${wears.map((w) => html`<div class="row"><span class="m">${t(WEAR_NAMES[w.part])}</span><span style=${w.due ? 'color:var(--_heatI);font-weight:700' : ''}>${w.due ? t('care|Due') : w.percent !== undefined ? pct(w.percent) : t('{n} h left', { n: w.hours! })}</span></div>`)}</div></div>` : ''}`;
  }
  weatherBlock(st: HassEntity) {
    const a = st.attributes; const daily = this._fc.daily || []; const hourly = (this._fc.hourly || []).slice(0, 12);
    const lo = Math.min(...daily.map((f) => f.templow)); const hi = Math.max(...daily.map((f) => f.temperature)); const sp = hi - lo || 1;
    return html`<div class="center"><ha-icon icon=${WEATHER_ICON[st.state] || 'mdi:weather-partly-cloudy'} style="--mdc-icon-size:56px"></ha-icon>
        <div class="big">${num(a.temperature, 0)}°</div><div class="sub m">${weatherText(st.state)}${a.humidity != null ? ` · ${t('humidity')} ${pct(num(a.humidity, 0))}` : ''}${a.wind_speed != null ? ` · ${t('wind')} ${num(a.wind_speed, 0)} ${a.wind_speed_unit || 'km/h'}` : ''}</div></div>
      ${hourly.length ? html`<div class="sec"><h3>${t('Next hours')}</h3><div class="chips" style="flex-wrap:nowrap;overflow-x:auto">${hourly.map((f) => html`<div class="chip" style="flex-direction:column;border-radius:20px;min-width:58px">${hourText(f.datetime)}${icon(WEATHER_ICON[f.condition] || 'mdi:weather-partly-cloudy')}${num(f.temperature, 0)}°</div>`)}</div></div>` : ''}
      ${daily.length ? html`<div class="sec"><h3>${t('Next days')}</h3>${daily.slice(0, 7).map((f, i) => html`<div class="day"><span>${i === 0 ? t('Today') : new Date(f.datetime).toLocaleDateString(locale(), { weekday: 'short' })}</span>${icon(WEATHER_ICON[f.condition] || 'mdi:weather-partly-cloudy')}<span class="m">${num(f.templow, 0)}°</span><div class="rng"><div style="left:${((f.templow - lo) / sp) * 100}%;right:${100 - ((f.temperature - lo) / sp) * 100}%"></div></div><span>${num(f.temperature, 0)}°</span></div>`)}</div>` : ''}`;
  }

  protected willUpdate() {
    const st = this.st;
    const prev = this._lastState; this._lastState = st && st.state;
    this._orbChg = !this._first && st && prev !== undefined && prev !== st.state ? (isActive(st) || st.state === 'locked' ? 'chg-on' : 'chg-off') : '';
  }
  protected render() {
    if (!this._shown) return nothing;
    const id = this._shown;
    const st = this.st;
    const name = st ? st.attributes.friendly_name || id : id;
    const more = () => { const n = this._node; this.close(); fire(n || document.body, 'hass-more-info', { entityId: id, native: true }); };
    return html`
      <div class="wrap ${this._in ? 'in' : ''}"><div class="bd" @click=${() => this.close()}></div>
      <div class="sheet card frost" role="dialog" aria-modal="true" aria-label=${name}>
        <div class="grab" @pointerdown=${this._swipeStart} @pointermove=${this._swipeMove} @pointerup=${this._swipeEnd} @pointercancel=${this._swipeEnd}></div>
        <div class="top" @pointerdown=${this._swipeStart} @pointermove=${this._swipeMove} @pointerup=${this._swipeEnd} @pointercancel=${this._swipeEnd}><div class="ic ${st && isActive(st) && domainOf(id) === 'light' ? 'on' : ''}">${entIcon(st, undefined, 22, 'pop')}</div>
          <div class="t"><div class="lbl m">${domainText(domainOf(id))}</div><h2>${name}</h2></div>
          <button class="x" aria-label=${t('Close')} @click=${() => this.close()}>${icon('mdi:close')}</button></div>
        ${st ? this.body(st) : html`<div class="center m">${t('Entity not found')}</div>`}
        <div class="foot"><span class="m">${st ? t('Changed {when}', { when: since(st.last_changed) }) : ''}</span><button class="link" data-native="1" @click=${more}>${t('More options')}</button></div>
      </div></div>`;
  }
  protected updated() {
    const R = this.renderRoot;
    const ph = `-${Math.round(performance.now())}ms`;
    const spinning = new WeakSet<Element>();
    R.querySelectorAll<HTMLElement>('.spin,.moving').forEach((el) => {
      if (!this._spinning || !this._spinning.has(el)) el.style.setProperty('--ph', ph);
      spinning.add(el);
    });
    this._spinning = spinning;
    R.querySelectorAll<HTMLElement>('[data-tf]').forEach((el) => requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transform = el.dataset.tf!; })));
  }
}
customElements.get('glasshaus-popup') || customElements.define('glasshaus-popup', GlassPopup);
declare global {
  interface HTMLElementTagNameMap { 'glasshaus-popup': GlassPopup }
}
export let POPUP: GlassPopup | null = null;
export const openPopup = (hass: Hass, entityId: string, node: HTMLElement | null) => {
  if (!POPUP) { POPUP = document.createElement('glasshaus-popup'); document.body.appendChild(POPUP); }
  POPUP.open(hass, entityId, node);
};
