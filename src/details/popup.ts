import { LitElement, html, nothing, unsafeCSS } from 'lit';
import { live } from 'lit/directives/live.js';
import { refused, safeCall } from '../core/confirm.ts';
import { domainOf, domainText, fire, icon, isUnavailable, stateIcon, stateLabel, stateText } from '../core/utils.ts';
import { pct, t } from '../core/i18n.ts';
import { playerIds } from '../core/media.ts';
import type { CardConfig, Hass, HassEntity } from '../types.ts';
import { fetchHistory, since, type Point } from './history.ts';
import { slider } from '../core/lit.ts';
import { partIds, vacuumParts } from '../core/vacuum.ts';
import { PARTS_CSS, loadToday, type Draw, type View } from './parts.ts';
import { WEATHER_CSS, centreHour, weatherWindow } from './weather.ts';
import { DEVICES_CSS, coverWindow, fanWindow, lampWindow, lockWindow, openText, sceneWindow, switchWindow } from './devices.ts';
import { MEDIA_CSS, mediaWindow } from './media.ts';
import { DAILY_CSS, calendarWindow, listWindow, loadEvents, loadList, personWindow, timerWindow } from './daily.ts';
import { READINGS_CSS, contactWindow, loadHeat, motionWindow, sensorWindow, thermostatWindow } from './readings.ts';
import { VACUUM_CSS, vacuumWindow } from './vacuum.ts';
import { BASE_CSS } from '../core/styles.ts';
/* ------------------------------------------------------------------ */
/* Glass details panel (replaces the "more-info" dialog)              */
/* ------------------------------------------------------------------ */
/* The window itself: opening, closing, sliders, history. What each kind of device shows is drawn in the files next to this one
   (weather.ts, devices.ts, media.ts, daily.ts, readings.ts, vacuum.ts), with the pieces they share (parts.ts): one curve, one
   ribbon of the day, one slider, one capsule to choose, one kind of button. Amber: on, or chosen. Accent: what is measured, and the main action. */
/* Domains whose panel says nothing when the device no longer answers */
const SILENT = new Set(['weather', 'timer', 'light', 'climate', 'cover', 'fan', 'lock', 'switch', 'input_boolean', 'automation', 'media_player']);
const PASSAGES = ['motion', 'occupancy', 'presence', 'moving'];
const WINDOWS: Record<string, Draw> = {
  weather: weatherWindow, light: lampWindow, switch: switchWindow, input_boolean: switchWindow, automation: switchWindow, cover: coverWindow, fan: fanWindow, lock: lockWindow, vacuum: vacuumWindow,
  scene: sceneWindow, script: sceneWindow, button: sceneWindow, input_button: sceneWindow, media_player: mediaWindow,
  timer: timerWindow, todo: listWindow, calendar: calendarWindow, person: personWindow, device_tracker: personWindow,
  sensor: sensorWindow, climate: thermostatWindow,
  binary_sensor: (p, st) => (PASSAGES.includes(st.attributes.device_class) ? motionWindow : contactWindow)(p, st),
};
/* A window whose drawing moves by itself, every second */
const RUNS = (st: HassEntity | undefined) => !!st && ((domainOf(st.entity_id) === 'timer' && st.state === 'active') || (domainOf(st.entity_id) === 'media_player' && st.state === 'playing'));

/* The panel's style (on top of the shared style) */
const POPUP_CSS = `.wrap{position:fixed;inset:0;z-index:1000;display:flex;align-items:flex-end;justify-content:center;opacity:0;transition:opacity .25s}
    .wrap.in{opacity:1}
    .bd{position:absolute;inset:0;background:rgba(0,0,0,.42)}
    .sheet{position:relative;width:100%;max-width:460px;max-height:92vh;overflow-y:auto;border-radius:32px 32px 0 0;padding:0;
      transform:translateY(40px);transition:transform .28s cubic-bezier(.2,.8,.2,1);--_glass:var(--gh-popup,var(--gh-glass,rgba(30,36,52,.6)))}
    .wrap.in .sheet{transform:none}
    .sheet.card{background:var(--gh-popup-background,color-mix(in srgb,var(--primary-background-color,#0c1322) 55%,transparent))}
    /* The content, in front of what a window draws behind it (sky, artwork, glow) */
    .inside{position:relative;overflow:hidden;padding:14px 20px calc(24px + env(safe-area-inset-bottom))}.inside>:not(.sky,.wash,.halo2){position:relative}
    @media (min-width:700px){.wrap{align-items:center}.sheet{border-radius:32px}.inside{padding-bottom:24px}}
    .grab{position:relative;width:40px;height:5px;border-radius:3px;background:var(--_muted);opacity:.5;margin:0 auto 12px;cursor:grab;touch-action:none}
    .grab::before{content:'';position:absolute;inset:-14px -60px -10px}
    .top{touch-action:none}.top .x{touch-action:manipulation}
    .sheet.dragging{transition:none;user-select:none;-webkit-user-select:none}.sheet.dragging .grab{cursor:grabbing}
    .top{display:flex;align-items:center;gap:12px;margin-bottom:18px}.top .t{flex:1;min-width:0}
    .top h2{margin:0;font-size:20px;font-weight:700;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .x{background:var(--_chip);box-shadow:var(--_ring);border:0;color:var(--_text);width:40px;height:40px;border-radius:50%;cursor:pointer;display:flex;align-items:center;justify-content:center}
    .center{text-align:center}
    .foot{display:flex;justify-content:space-between;align-items:center;margin-top:20px;font-size:12px}
    .link{background:none;border:0;color:var(--_accent);font:inherit;font-weight:700;cursor:pointer;padding:10px 0}${PARTS_CSS}${WEATHER_CSS}${DEVICES_CSS}${MEDIA_CSS}${DAILY_CSS}${READINGS_CSS}${VACUUM_CSS}`;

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
  declare _first: boolean;
  declare _openedAt: number;
  declare _subs: Promise<unknown>[] | null;
  declare _drag: boolean;
  declare _key: (e: KeyboardEvent) => void;
  /** Swipe-down-to-close gesture in progress (start point and time) */
  declare _swipe: { id: number; y: number; t: number; dy: number } | null;
  declare _swipedAt: number;
  declare _spinning: WeakSet<Element>;
  /** What the window of this device remembers while it is open: the hour chosen, the items of the list… */
  declare _ui: Record<string, any>;
  declare _tick: ReturnType<typeof setInterval> | undefined;
  constructor() {
    super();
    this._ui = {}; this._fc = {}; this._hist = null;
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
    this._leave();
    this._openedAt = performance.now(); this._hass = hass; this._id = entityId; this._shown = entityId; this._node = node; this._hist = null; this._fc = {}; this._ui = {}; this._range = 24;
    this._in = false; this._first = true; this._swipe = null;
    const sheet = this.renderRoot?.querySelector<HTMLElement>('.sheet');
    if (sheet) { sheet.style.transform = ''; sheet.style.transition = ''; sheet.classList.remove('dragging'); }
    document.addEventListener('keydown', this._key);
    this.requestUpdate();
    /* The panel enters the screen right after its first render */
    this.updateComplete.then(() => requestAnimationFrame(() => requestAnimationFrame(() => { if (this._id === entityId) { this._in = true; this.requestUpdate(); } })));
    this._loadExtra();
    this._tick = setInterval(() => { if (RUNS(this.st) && !this._drag) this._refresh(); }, 1000);
  }
  /* Stops listening to the device of the window */
  private _leave() {
    clearInterval(this._tick);
    (this._subs || []).forEach((p) => p.then((u) => { if (typeof u === 'function') u(); }));
    this._subs = null;
  }
  close() {
    document.removeEventListener('keydown', this._key);
    this._leave();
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
  get _titleFrom(): string | undefined { const c = (this._node as { _config?: CardConfig } | null)?._config; return c?.entity === this._shown ? c?.title_entity : undefined; }
  get st(): HassEntity | undefined { return this._hass && this._shown ? this._hass.states[this._shown] : undefined; }
  /** Listens to Home Assistant until the window closes */
  keep(sub: Promise<unknown>) { (this._subs ||= []).push(sub.catch(() => null)); }
  /** An answer of Home Assistant: kept only if its window is still the one open */
  show(id: string, keep: () => void) { if (this._id === id) { keep(); this._refresh(); } }
  async _loadExtra() {
    const st = this.st, id = this._id; if (!st || !id) return;
    const d = domainOf(id);
    try {
      if (d === 'weather' && this._hass.connection) {
        for (const type of ['hourly', 'daily']) this.keep(this._hass.connection.subscribeMessage((ev: any) => this.show(id, () => { this._fc[type] = ev.forecast || []; }), { type: 'weather/subscribe_forecast', forecast_type: type, entity_id: id }));
      } else if (d === 'todo') loadList(this, id);
      else if (d === 'calendar') await loadEvents(this, id);
      else if (d === 'climate') await loadHeat(this, id);
      else if (d === 'sensor' || d === 'binary_sensor') await this._loadHistory(id);
      else if (['person', 'device_tracker', 'switch', 'input_boolean', 'light', 'fan'].includes(d)) await loadToday(this, id);
    } catch (e) { /* no history, no events: the window shows the rest */ }
  }
  private async _loadHistory(id: string) {
    const range = this._range, to = Date.now(), points = await fetchHistory(this._hass, id, range);
    this.show(id, () => {
      if (range !== this._range) return; // another length was asked meanwhile
      this._hist = points; this._ui.to = to; this._ui.x = undefined;
      const first = range === 24 && points[0] && points[0].t < to - 20 * 3600e3 ? Number(points[0].s || NaN) : NaN;
      if (Number.isFinite(first)) this._ui.before = first;
    });
  }
  /** 6 hours, 24 hours, 7 days */
  async pickRange(hours: number) {
    const id = this._id; if (!id) return;
    this._range = hours; this._hist = null; this._ui.heat = undefined; this._refresh();
    try { await (domainOf(id) === 'climate' ? loadHeat(this, id) : this._loadHistory(id)); } catch (e) { /* ignore */ }
  }
  /* Redraws the open panel (history or forecast arrived…) */
  _refresh() { if (!this._id) return; this._first = false; this.requestUpdate(); }
  call(domain: string, service: string, data: Record<string, any> = {}) { return safeCall(this._hass, [domain, service, { entity_id: this._shown, ...data }]); }

  /** A white between the warmest and the coldest of the lamp */
  private _kelvin(v: number) { const a = this.st!.attributes, mn = a.min_color_temp_kelvin || 2000, mx = a.max_color_temp_kelvin || 6500; return Math.round(mn + (v / 100) * (mx - mn)); }
  /* What a slider shows during the gesture */
  private _level(k: string, el: HTMLElement, v: number) {
    const say = (text: string) => { const to = this.renderRoot.querySelector(`[data-say=${k}]`); if (to) to.textContent = text; };
    const beam = el.classList.contains('beam'), off = v <= 0;
    el.style.setProperty('--v', beam ? String(v) : `${v}%`);
    if (k === 'position') return say(openText(v));
    if (k === 'kelvin') return say(`${Math.round(this._kelvin(v) / 50) * 50} K`);
    el.classList.toggle('none', off);
    if (k === 'volume') return say(pct(Math.round(v)));
    say(off ? (k === 'brightness' ? t('light|Off') : t('Off')) : pct(Math.round(v)));
    this.renderRoot.querySelector(`[data-say=${k}]`)?.classList.toggle('off', off);
    const halo = this.renderRoot.querySelector<HTMLElement>('[data-halo]'); if (halo) halo.style.opacity = String(v / 200);
  }
  /* Nothing changed in the house: the slider goes back to the value of the last render */
  private async _putBack(k: string) {
    if (this._drag) return;
    this._refresh();
    await this.updateComplete;
    const el = this.renderRoot.querySelector<HTMLElement>(`[data-k=${k}]`);
    if (el && !this._drag) this._level(k, el, Number(el.getAttribute('aria-valuenow')));
  }
  /* Slider gestures: drag, or keyboard arrows; the value is only sent on release */
  slider(k: string, green: boolean) {
    const send = (v: number) => {
      if (k === 'brightness') return v <= 0 ? this.call('light', 'turn_off') : this.call('light', 'turn_on', { brightness_pct: Math.round(v) });
      if (k === 'kelvin') return this.call('light', 'turn_on', { color_temp_kelvin: this._kelvin(v) });
      if (k === 'position') return this.call('cover', 'set_cover_position', { position: Math.round(v) });
      if (k === 'volume') return this.call('media_player', 'volume_set', { volume_level: Math.round(v) / 100 });
      if (k === 'percentage') return this.call('fan', 'set_percentage', { percentage: Math.round(v) });
      return null;
    };
    const commit = (v: number) => refused(send(v)).then((no) => { if (no) this._putBack(k); });
    return slider({
      at: (el, e) => {
        const r = el.getBoundingClientRect();
        const f = green ? (r.bottom - e.clientY) / r.height : (e.clientX - r.left - r.height / 2) / (r.width - r.height); // the round button stays under the finger
        return Math.max(0, Math.min(100, f * 100));
      },
      show: (el, v) => this._level(k, el, v),
      startIdx: () => { this._drag = true; },
      endIdx: (v) => { this._drag = false; commit(v); },
      keyboardInput: (v) => commit(v),
    });
  }
  body(st: HassEntity): View {
    const d = domainOf(this._shown), s = st.state;
    /* Nothing to control on a device that no longer answers, and nothing to say about its state */
    if (isUnavailable(st) && SILENT.has(d)) {
      return { body: html`<div class="emblem">${stateIcon(st)}</div><div class="say center m">${stateText(s)}</div>` };
    }
    return WINDOWS[d] ? WINDOWS[d](this, st) : { body: html`<div class="say words">${stateLabel(this._hass, st)}</div>
      ${Object.entries(st.attributes).filter(([k]) => !['friendly_name', 'icon', 'entity_picture', 'supported_features'].includes(k)).slice(0, 12).map(([k, v]) => html`<div class="li"><span class="n">${k}</span><span class="m">${typeof v === 'object' ? JSON.stringify(v) : v}</span></div>`)}` };
  }

  protected render() {
    if (!this._shown) return nothing;
    const id = this._shown;
    const st = this.st;
    const name = st ? st.attributes.friendly_name || id : id;
    const more = () => { const n = this._node; this.close(); fire(n || document.body, 'hass-more-info', { entityId: id, native: true }); };
    const view: View = st ? this.body(st) : { body: html`<div class="center m">${t('Entity not found')}</div>` };
    const swipe = { down: this._swipeStart, move: this._swipeMove, end: this._swipeEnd };
    return html`
      <div class="wrap ${this._in ? 'in' : ''}"><div class="bd" @click=${() => this.close()}></div>
      <div class="sheet card frost" role="dialog" aria-modal="true" aria-label=${name}><div class="inside ${view.cls || ''}">${view.behind || ''}
        <div class="grab" @pointerdown=${swipe.down} @pointermove=${swipe.move} @pointerup=${swipe.end} @pointercancel=${swipe.end}></div>
        <div class="top" @pointerdown=${swipe.down} @pointermove=${swipe.move} @pointerup=${swipe.end} @pointercancel=${swipe.end}><div class="t"><div class="sm m">${view.sub || domainText(domainOf(id))}</div><h2>${name}</h2></div>
          <button class="x" aria-label=${t('Close')} @click=${() => this.close()}>${icon('mdi:close')}</button></div>
        ${view.body}
        <div class="foot"><span class="m">${view.foot ?? (st ? t('Changed {when}', { when: since(st.last_changed) }) : '')}</span><button class="link" data-native="1" @click=${more}>${t('More options')}</button></div>
      </div></div></div>`;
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
    if (domainOf(this._shown) === 'weather') centreHour(this);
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
