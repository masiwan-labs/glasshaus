import { css, html, LitElement, nothing, unsafeCSS } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { adviceHint, adviceIcon, adviceTitle, airAlert, airCardOnScreen, houseAir, measureText, type AdviceKind } from '../core/air.ts';
import { houseAlerts, toldByBanner } from '../core/alerts.ts';
import { plain } from '../core/appliances.ts';
import { domainOf } from '../core/domain.ts';
import { setLanguage, t } from '../core/i18n.ts';
import { onEnded, type OngoingKind } from '../core/ongoing.ts';
import { deviceSettings, houseSettings, motionOn } from '../core/settings.ts';
import { BASE_CSS } from '../core/styles.ts';
import { icon } from '../core/utils.ts';
import { openPopup } from '../details/popup.ts';
import type { Hass } from '../types.ts';
/* ------------------------------------------------------------------ */
/* Glass notifications                                                  */
/* ------------------------------------------------------------------ */
/* A message slides in at the top of the screen, on every page of Home Assistant and over the wall tablet's clock:
   - by itself: a machine or a timer that ends, the doorbell, a leak or smoke, a room to air (house settings, "notify");
   - from the user's automations: the action glasshaus.notify (custom_components/glasshaus/notifications.py).
   Touching it opens the details of its entity; a swipe or the cross removes it; a critical one stays until then.
   Each device can turn them off (device settings). */

export type ToastLevel = 'info' | 'success' | 'warning' | 'critical';
export interface Toast {
  /** The same id takes the place of the one on screen */
  id: string;
  title?: string; message: string; icon?: string; level?: ToastLevel;
  /** Seconds on screen (0: until touched); by default, the level decides */
  duration?: number;
  entity_id?: string;
}
interface Shown extends Toast { left: number; leaving?: boolean }

const LEVEL_ICON: Record<ToastLevel, string> = { info: 'mdi:information-outline', success: 'mdi:check', warning: 'mdi:alert-outline', critical: 'mdi:alert' };
const SECONDS: Record<ToastLevel, number> = { info: 8, success: 8, warning: 15, critical: 0 };
const MAX = 3;
const LEAVE = 260;

export class GlasshausToasts extends LitElement {
  static properties = { hass: { attribute: false }, _list: { state: true } };
  declare hass: Hass | undefined;
  declare _list: Shown[];
  private _held = false;
  private _beat: ReturnType<typeof setInterval> | undefined;
  private _drag: { id: string; x: number; y: number; el: HTMLElement; moved: boolean } | null = null;

  static styles = [unsafeCSS(BASE_CSS), css`
    /* A popover, so that it also shows over Home Assistant's dialogs. Above the clock screen (tablet.ts) otherwise. */
    :host{position:fixed;inset:0 0 auto 0;margin:0 auto;border:0;padding:0;background:none;overflow:visible;width:min(420px,calc(100vw - 24px));height:0;z-index:2147483001;display:block}
    .list{display:flex;flex-direction:column;gap:8px;padding-top:calc(12px + env(safe-area-inset-top,0px))}
    .toast{display:flex;align-items:center;gap:12px;min-height:64px;box-sizing:border-box;padding:10px 6px 10px 12px;border-radius:24px;cursor:pointer;touch-action:none;user-select:none;-webkit-tap-highlight-color:transparent;
      background:var(--gh-popup-background,var(--card-background-color,rgba(18,24,40,.92)));border:1px solid var(--_stroke);box-shadow:0 18px 44px -14px rgba(0,0,0,.45),inset 0 1px 0 var(--_hl);
      backdrop-filter:blur(24px) saturate(160%);-webkit-backdrop-filter:blur(24px) saturate(160%);animation:in .45s cubic-bezier(.2,1.2,.4,1)}
    @keyframes in{from{transform:translateY(-110%);opacity:0}}
    .toast.leaving{transition:transform .26s ease,opacity .26s ease,margin .26s ease;transform:translateY(-60%);opacity:0;pointer-events:none}
    .toast:focus-visible,.x:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
    .lead{flex:none;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;--mdc-icon-size:22px;background:color-mix(in srgb,var(--c) 20%,transparent);color:var(--c)}
    .info{--c:var(--_accent)}.success{--c:var(--_okI)}.warning{--c:var(--_heatI)}.critical{--c:var(--_heatI)}
    .success{border-color:color-mix(in srgb,var(--c) 45%,var(--_stroke))}
    .warning{border-color:color-mix(in srgb,var(--c) 55%,transparent)}
    .critical{border-color:var(--c);box-shadow:0 18px 44px -14px rgba(0,0,0,.45),0 0 0 4px color-mix(in srgb,var(--c) 18%,transparent)}
    .tx{flex:1;min-width:0;line-height:1.3;overflow-wrap:anywhere}
    .tx b{display:block;font-size:15px;font-weight:700}.tx span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:4;overflow:hidden;font-size:13.5px;color:var(--_muted);white-space:pre-line}
    .tx span:only-child{font-size:14.5px;font-weight:600;color:var(--_text)}
    .x{flex:none;width:40px;height:40px;border:0;border-radius:50%;background:none;color:var(--_muted);cursor:pointer;--mdc-icon-size:18px;display:grid;place-items:center}
    .still .toast{animation:none;transition:none}
    @media (prefers-reduced-motion:reduce){.toast{animation:none!important;transition:none!important}}`];

  constructor() { super(); this._list = []; }
  connectedCallback() {
    super.connectedCallback();
    /* The time only runs while the page is on screen and nobody holds a notification */
    this._beat = setInterval(() => {
      if (!this._list.length || this._held || document.visibilityState === 'hidden') return;
      this._list.forEach((x) => { if (x.left > 0 && (x.left -= 0.25) <= 0) this.dismiss(x.id); });
    }, 250);
  }
  disconnectedCallback() { super.disconnectedCallback(); clearInterval(this._beat); }

  show(toast: Toast) {
    const level = toast.level && LEVEL_ICON[toast.level] ? toast.level : 'info';
    const seconds = toast.duration ?? SECONDS[level];
    const next: Shown = { ...toast, level, left: seconds > 0 ? seconds : Infinity };
    /* The newest on top. Too many: the oldest leaves, but never one that must be touched */
    const list = [next, ...this._list.filter((x) => x.id !== toast.id)];
    while (list.length > MAX) {
      let i = list.length - 1;
      while (i > 0 && list[i].level === 'critical') i--;
      list.splice(i > 0 ? i : list.length - 1, 1);
    }
    this._list = list;
    changed();
    /* Last opened, on top of the dialog that may be open */
    if (typeof this.showPopover === 'function') { this.popover = 'manual'; try { this.hidePopover(); } catch { /* not open */ } try { this.showPopover(); } catch { /* not in the page yet */ } }
  }
  /** Removes one, or all of them */
  dismiss(id?: string) {
    const leaving = this._list.filter((x) => (id === undefined || x.id === id) && !x.leaving);
    if (!leaving.length) return;
    leaving.forEach((x) => { x.leaving = true; });
    this.requestUpdate();
    changed();
    setTimeout(() => {
      this._list = this._list.filter((x) => !leaving.includes(x));
      if (!this._list.length) try { this.hidePopover?.(); } catch { /* already closed */ }
    }, motionOn() ? LEAVE : 0);
  }
  has(id: string) { return this._list.some((x) => x.id === id && !x.leaving); }

  private _down(e: PointerEvent, x: Shown) {
    this._held = true;
    const el = e.currentTarget as HTMLElement;
    this._drag = { id: x.id, x: e.clientX, y: e.clientY, el, moved: false };
    el.setPointerCapture?.(e.pointerId);
  }
  private _move = (e: PointerEvent) => {
    const d = this._drag;
    if (!d) return;
    const dx = e.clientX - d.x, dy = Math.min(0, e.clientY - d.y);
    if (Math.abs(dx) > 6 || dy < -6) d.moved = true;
    if (d.moved) d.el.style.transform = Math.abs(dx) > -dy ? `translateX(${dx}px)` : `translateY(${dy}px)`;
  };
  private _up(e: PointerEvent, x: Shown) {
    const d = this._drag;
    this._drag = null; this._held = false;
    if (!d) return;
    const away = Math.abs(e.clientX - d.x) > 70 || e.clientY - d.y < -30;
    d.el.style.transform = '';
    if (d.moved) { if (away) this.dismiss(x.id); } else if (e.type === 'pointerup') this._tap(x);
  }
  private _tap(x: Shown) {
    this.dismiss(x.id);
    if (x.entity_id && this.hass?.states[x.entity_id]) openPopup(this.hass, x.entity_id, document.querySelector('home-assistant') as HTMLElement | null || document.body);
  }

  render() {
    if (this.hass) setLanguage(this.hass);
    return html`<div class="list ${motionOn() ? '' : 'still'}">${repeat(this._list, (x) => x.id, (x) => html`<div class="toast ${x.level} ${x.leaving ? 'leaving' : ''}" tabindex="0"
        role=${x.level === 'critical' ? 'alert' : 'status'}
        @pointerdown=${(e: PointerEvent) => this._down(e, x)} @pointermove=${this._move} @pointerup=${(e: PointerEvent) => this._up(e, x)} @pointercancel=${(e: PointerEvent) => this._up(e, x)}
        @keydown=${(e: KeyboardEvent) => { if (e.key === 'Enter') this._tap(x); if (e.key === 'Escape') this.dismiss(x.id); }}>
      <span class="lead">${icon(x.icon || LEVEL_ICON[x.level!])}</span>
      <span class="tx">${x.title ? html`<b>${x.title}</b>` : nothing}<span>${x.message}</span></span>
      <button class="x" aria-label=${t('Remove')} @pointerdown=${(e: Event) => e.stopPropagation()} @pointerup=${(e: Event) => e.stopPropagation()} @click=${() => this.dismiss(x.id)}>${icon('mdi:close')}</button></div>`)}</div>`;
  }
}
declare global {
  interface HTMLElementTagNameMap { 'glasshaus-toasts': GlasshausToasts }
}
if (globalThis.customElements && !customElements.get('glasshaus-toasts')) customElements.define('glasshaus-toasts', GlasshausToasts);

/* ------------------------------------------------------------------ */
/* What is notified                                                     */
/* ------------------------------------------------------------------ */
let host: GlasshausToasts | null = null;
/** Called when a notification comes or goes */
let changed: () => void = () => {};
export const onToasts = (fn: () => void): void => { changed = fn; };
let last: Hass | undefined;
let connection: unknown;
/** The pill already says it on this page: no need for both */
let saidByPill: (kind: OngoingKind) => boolean = () => false;

/** Shows a notification on this page (nothing if this device has them turned off) */
export const toast = (x: Toast): void => {
  if (!deviceSettings().toasts) return;
  if (!host) { host = document.createElement('glasshaus-toasts'); document.body.append(host); }
  host.hass = last;
  host.show(x);
};

/** A notification about this entity is on screen */
export const onToast = (id: string): boolean => !!host?.has(id);

const DOORBELL = /\b(door ?bell|sonnette|turklingel|deurbel|timbre)\b/;
/** A doorbell: an event entity of that class, or a binary sensor or event named so */
export const isDoorbell = (id: string, attributes: Record<string, any>): boolean => {
  const d = domainOf(id);
  if (d === 'event') return attributes.device_class === 'doorbell' || (attributes.device_class !== 'motion' && DOORBELL.test(plain(id.split('.')[1])));
  return d === 'binary_sensor' && ['', 'occupancy', 'sound', 'opening'].includes(String(attributes.device_class ?? '')) && DOORBELL.test(plain(id.split('.')[1]))
    && !/\b(motion|person|battery|connect|connected|connectivity|update|problem|tamper)\b/.test(plain(id.split('.')[1]));
};

const bells = new Map<string, string>();
let critical: Set<string> | null = null;
/* What was last said of the air of each room */
const aired = new Map<string, AdviceKind>();
const lookAtAir = (hass: Hass, first: boolean) => {
  const { rooms, out } = houseAir(hass);
  /* Already in front of the person: on the Air quality card or in the Alerts one, unless the tablet's clock covers them */
  const covered = !!document.getElementById('glasshaus-saver');
  for (const x of rooms) {
    const id = `air:${x.room.id}`, before = aired.get(id), kind = x.advice?.kind;
    const a = airAlert(x);
    if (a) {
      if (before === kind) continue;
      aired.set(id, a.kind);
      /* A leave is a critical alert, shown with the leaks and smoke */
      const entity_id = a.device || a.because!.entity;
      if (first || a.kind === 'leave' || !houseSettings().notify.air || (!covered && (airCardOnScreen() || toldByBanner(entity_id)))) continue;
      toast({ id, title: `${x.room.name}${t(': ')}${adviceTitle(a.kind).replace(/^./, (l) => l.toLocaleLowerCase())}`,
        message: [measureText(a.because!), adviceHint(a.kind, out)].filter(Boolean).join(' · '), icon: adviceIcon(a.kind), level: 'warning', duration: 30, entity_id });
    } else if (before) {
      /* Being dealt with: the request leaves. Aired: one word to close, in the cold */
      if (kind === 'opened' || kind === 'purifying' || kind === 'close') host?.dismiss(id);
      if (kind === 'opened') aired.set(id, 'opened');
      else if (kind === 'close') {
        if (before === 'opened' && houseSettings().notify.air && (covered || !airCardOnScreen())) toast({ id, title: x.room.name, message: adviceTitle('close'), icon: adviceIcon('close'), level: 'success', duration: 20, entity_id: x.worst!.entity });
        aired.set(id, 'close');
      } else if (x.level === 0 || kind === 'purifying') { host?.dismiss(id); aired.delete(id); }
      /* Hovering around the limit: not said again until the air has been good, or the window opened */
    }
  }
};
const looked = { states: undefined as unknown };

const look = (hass: Hass) => {
  if (looked.states === hass.states) return;
  looked.states = hass.states;
  const wanted = houseSettings().notify;
  for (const st of Object.values(hass.states)) {
    const d = domainOf(st.entity_id);
    if ((d !== 'event' && d !== 'binary_sensor') || !isDoorbell(st.entity_id, st.attributes) || hass.entities?.[st.entity_id]?.hidden) continue;
    const before = bells.get(st.entity_id);
    bells.set(st.entity_id, st.state);
    /* Only what happens while the page is open; coming back from "unavailable" isn't a ring */
    if (before === undefined || before === st.state || before === 'unavailable' || ['unavailable', 'unknown', 'off'].includes(st.state)) continue;
    if (/motion|person/.test(String(st.attributes.event_type || ''))) continue;
    if (wanted.doorbell) toast({ id: st.entity_id, title: t('Someone is at the door'), message: st.attributes.friendly_name || st.entity_id, icon: 'mdi:bell-ring-outline', level: 'warning', duration: 30, entity_id: st.entity_id });
  }
  lookAtAir(hass, critical === null);
  const now = houseAlerts(hass, { batteries: false }).filter((a) => a.sev === 'critical' && !hass.entities?.[a.id]?.hidden);
  const first = critical === null;
  const before = critical ?? new Set<string>();
  critical = new Set(now.map((a) => a.id));
  for (const a of now) if (!first && !before.has(a.id) && wanted.alerts) toast({ id: a.id, title: a.title, message: a.sub, icon: a.icon, level: 'critical', entity_id: a.id });
  /* No longer true: the notification leaves by itself */
  for (const id of before) if (!critical.has(id)) host?.dismiss(id);
};

const subscribe = (hass: Hass) => {
  if (!hass.connection || connection === hass.connection) return;
  connection = hass.connection;
  hass.connection.subscribeMessage<{ show?: Toast; dismiss?: string | null }>((msg) => {
    if (msg?.show?.message) toast(msg.show);
    else if (msg && 'dismiss' in msg) host?.dismiss(msg.dismiss ?? undefined);
  }, { type: 'glasshaus/notifications/subscribe' }).catch(() => { /* cards without the integration: only what the page sees itself */ });
};

let listening = false;
/** Follows the house; run every second and on each change of state. onPill: is this kind of thing on the pill, on this page? */
export const followToasts = (hass: Hass | undefined, onPill: (kind: OngoingKind) => boolean = () => false): void => {
  if (!hass?.states) return; // Home Assistant is still connecting
  last = hass;
  saidByPill = onPill;
  if (host) host.hass = hass;
  setLanguage(hass);
  subscribe(hass);
  look(hass);
  if (listening) return;
  listening = true;
  onEnded((e) => {
    if ((e.kind !== 'timers' && e.kind !== 'appliances') || !houseSettings().notify[e.kind] || saidByPill(e.kind)) return;
    toast({ id: e.key, title: e.title, message: e.text, icon: e.icon, level: 'success', duration: e.kind === 'appliances' ? 20 : 15, entity_id: e.entity });
  });
};
