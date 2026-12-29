import { css, html, LitElement, nothing, svg, unsafeCSS } from 'lit';
import { isWaiting, followReminders, onReminders, remindersAvailable, setReminder } from '../core/reminders.ts';
import { onBanners, pillShows, toldByBanner } from '../core/alerts.ts';
import { setLanguage, t } from '../core/i18n.ts';
import { followEnds, onEnded, ongoing, type Ended, type Ongoing, type OngoingAction, type OngoingKind } from '../core/ongoing.ts';
import { houseSettings, motionOn, onSettings } from '../core/settings.ts';
import { BASE_CSS } from '../core/styles.ts';
import { icon } from '../core/utils.ts';
import { openPopup } from '../details/popup.ts';
import type { Hass } from '../types.ts';
/* ------------------------------------------------------------------ */
/* The live pill                                                        */
/* ------------------------------------------------------------------ */
/* A small glass capsule at the top of the dashboards that shows what is going on: a door left open, a timer, the
   washing machine, the music (core/ongoing.ts). Not there when nothing is. A tap opens it with its buttons, a swipe
   goes to the next thing, and something that ends shows a green tick for a moment.
   It sits in the header when there is room between the tabs and the buttons, otherwise just below it: the dashboard
   then starts a little lower, so nothing is ever covered. The panel chooses what it shows (house settings).
   One thing is said in one place: an alert stays out of it while an Alerts card of the page or a notification tells it. */

const PILL_ROW = 50, PILL_BAR = 14;
const ENDED_FOR = 8000;
const CLOSED = 300, CLOSED_NARROW = 250, OPEN = 380;
const RING = 2 * Math.PI * 12;

/* Alerts put aside on this device: { key: until (ms) }. The key changes when the door is opened again. */
const STORE = 'glasshaus:pill';
const aside = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch { return {}; } };
const putAside = (key: string, until: number) => {
  const now = Date.now();
  const all = { ...Object.fromEntries(Object.entries(aside()).filter(([, v]) => v > now)), [key]: until };
  try { localStorage.setItem(STORE, JSON.stringify(all)); } catch { /* private mode */ }
};

/** A notification about this entity is on screen (toasts.ts) */
let onToast: (id: string) => boolean = () => false;

export interface PillPlace { top: number; centre: number; narrow: boolean }

export class GlasshausPill extends LitElement {
  static properties = { hass: { attribute: false }, _open: { state: true }, _ended: { state: true }, _tick: { state: true } };
  declare hass: Hass | undefined;
  declare _open: boolean;
  declare _ended: Ended | null;
  declare _tick: number;
  /** Where the details open from: the dashboard, whose theme they take */
  anchor: HTMLElement | null = null;
  /** What the person swiped to, while the list still starts with the same thing */
  private _chosen = '';
  private _first = '';
  private _list: Ongoing[] = [];
  /** Kept while it fades out */
  private _shown: Ongoing | null = null;
  private _narrow = false;
  /** A cover that could not be loaded: the icon instead */
  private _badImage = '';
  private _swipe: { x: number; id: number; done: boolean } | null = null;
  private _off: (() => void)[] = [];
  private _timers: ReturnType<typeof setTimeout>[] = [];
  private _outside = (e: Event) => { if (this._open && !e.composedPath().includes(this)) this.close(); };
  private _key = (e: KeyboardEvent) => { if (e.key === 'Escape' && this._open) this.close(); };

  static styles = [unsafeCSS(BASE_CSS), css`
    :host{position:fixed;z-index:5;left:0;top:0;width:0;height:0;display:block;transition:top .3s ease}
    :host([hidden]){display:block;visibility:hidden;transition:none}
    :host([hidden]) .pill{opacity:0!important;pointer-events:none!important}
    .pill{position:absolute;left:0;top:0;width:var(--w,300px);height:var(--h,50px);box-sizing:border-box;display:block;overflow:hidden;border-radius:26px;color:var(--_text);
      background:var(--gh-popup-background,var(--card-background-color,rgba(18,24,40,.9)));border:1px solid var(--_stroke);box-shadow:0 10px 30px var(--_shadow),inset 0 1px 0 var(--_hl);
      backdrop-filter:blur(22px) saturate(160%);-webkit-backdrop-filter:blur(22px) saturate(160%);
      opacity:0;transform:translateX(-50%) scale(.7);pointer-events:none;
      transition:width .4s cubic-bezier(.3,1.25,.5,1),height .4s cubic-bezier(.3,1.25,.5,1),transform .4s cubic-bezier(.3,1.25,.5,1),opacity .25s,border-color .4s}
    .pill.show{opacity:1;transform:translateX(-50%);pointer-events:auto}
    .pill.show.pop{transform:translateX(-50%) scale(1.06)}
    .pill.warm{border-color:color-mix(in srgb,var(--_heatI) 65%,transparent)}
    .pill.ok{border-color:color-mix(in srgb,var(--_okI) 65%,transparent)}
    .still,.still *{transition:none!important;animation:none!important}
    button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
    button:focus-visible{outline:2px solid var(--_accent);outline-offset:-3px;border-radius:24px}
    .row{display:flex;align-items:center;gap:10px;width:100%;height:48px;padding:0 13px 0 7px;text-align:start;touch-action:pan-y;user-select:none}
    .lead{width:34px;height:34px;flex:none;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb,var(--_accent) 18%,transparent);color:var(--_accent);--mdc-icon-size:20px}
    .lead img{width:100%;height:100%;object-fit:cover;border-radius:9px;display:block}
    .lead.pic{background:none;border-radius:9px}
    .warm .lead{background:color-mix(in srgb,var(--_heatI) 20%,transparent);color:var(--_heatI)}
    .ok .lead{background:color-mix(in srgb,var(--_okI) 20%,transparent);color:var(--_okI)}
    .tx{flex:1;min-width:0;line-height:1.2}
    .tx b,.tx span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .tx b{font-size:14px;font-weight:700}.tx span{font-size:13px;color:var(--_muted);font-variant-numeric:tabular-nums}
    .more{flex:none;font-size:12px;font-weight:700;padding:3px 8px;border-radius:10px;background:var(--_chip);box-shadow:var(--_ring)}
    .ring{flex:none;width:30px;height:30px;fill:none;stroke-width:3;stroke-linecap:round}
    .ring .r{stroke:var(--_track)}.ring .v{stroke:var(--_accent);transition:stroke-dashoffset 1s linear}
    .bar{margin:4px 16px 9px 51px;height:4px;border-radius:2px;background:var(--_track);overflow:hidden}
    .bar i{display:block;height:100%;border-radius:2px;background:var(--_accent);transition:width .6s}
    .big{padding:2px 14px 14px;animation:in .3s .1s both}@keyframes in{from{opacity:0}}
    .line{display:flex;align-items:center;gap:8px;min-height:36px;padding-inline-start:4px;font-size:13px;color:var(--_muted)}
    .line span{flex:1;min-width:0}
    .line button{flex:none;font-size:13px;font-weight:700;color:var(--_text);padding:8px 6px}
    .btns{display:flex;gap:8px;margin-top:6px}
    .btns button{flex:1;min-width:0;min-height:42px;padding:6px 8px;border-radius:14px;background:var(--_chip);box-shadow:var(--_ring);font-size:13px;font-weight:700;line-height:1.15;--mdc-icon-size:22px}
    .btns button.main{background:var(--_accent);color:var(--_accentT)}
    .warm .btns button.main{background:#ffb057;color:#3a1d00}
    .btns button.on{background:color-mix(in srgb,var(--_okI) 22%,transparent);color:var(--_text)}
    .btns button:active{transform:scale(.97)}
    .btns ha-icon{display:inline-flex;vertical-align:middle}
    .dots{display:flex;justify-content:center;margin:6px 0 -8px}
    .dots button{padding:6px 3px}.dots i{display:block;width:6px;height:6px;border-radius:50%;background:var(--_text);opacity:.25}.dots .on i{opacity:.9}
    @media (prefers-reduced-motion:reduce){:host,.pill,.pill *{transition:none!important;animation:none!important}}`];

  constructor() { super(); this._open = false; this._ended = null; this._tick = 0; }
  connectedCallback() {
    super.connectedCallback();
    this._off = [onEnded((e) => this.ended(e)), onReminders(() => this._tick++), onSettings(() => this._tick++), onBanners(() => this._tick++)];
    document.addEventListener('pointerdown', this._outside, true);
    document.addEventListener('keydown', this._key);
    const beat = setInterval(() => { if (!this.hidden && this._list.some((x) => x.kind === 'timers')) this._tick++; }, 1000);
    this._off.push(() => clearInterval(beat));
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    this._off.forEach((fn) => fn());
    pillShows([]);
    document.removeEventListener('pointerdown', this._outside, true);
    document.removeEventListener('keydown', this._key);
  }
  close() { this._open = false; }

  /** Puts it on screen: centre and top in pixels */
  place(p: PillPlace) {
    this._narrow = p.narrow;
    this.style.left = `${Math.round(p.centre)}px`;
    this.style.top = `${Math.round(p.top)}px`;
    this.toggleAttribute('data-narrow', p.narrow);
  }
  /** Its width when closed: is there room for it in the header? */
  static width = (narrow: boolean) => (narrow ? CLOSED_NARROW : CLOSED);
  /** Something to show at the moment */
  get busy(): boolean { return !!this._ended || this._list.length > 0; }

  /** A machine or a timer has just ended: a green tick for a moment */
  ended(e: Ended) {
    if (!houseSettings().pill[e.kind]) return;
    this._timers.forEach(clearTimeout);
    this._ended = e;
    const pill = () => this.renderRoot.querySelector('.pill');
    this._timers = [setTimeout(() => pill()?.classList.add('pop'), 60), setTimeout(() => pill()?.classList.remove('pop'), 900), setTimeout(() => { this._ended = null; }, ENDED_FOR)];
  }

  protected willUpdate() {
    const h = this.hass;
    if (!h) return;
    setLanguage(h);
    followReminders(h);
    followEnds(h);
    const away = aside(), now = Date.now();
    this._list = ongoing(h, houseSettings().pill, () => this._tick++)
      .filter((x) => !(away[x.key] > now) && !(x.kind === 'alerts' && (toldByBanner(x.entity) || onToast(x.entity))));
    pillShows(this._list.filter((x) => x.kind === 'appliances').map((x) => x.entity));
    /* Something more important has come: it takes the front again */
    const first = this._list[0]?.key || '';
    if (first !== this._first) { this._first = first; if (!this._open) this._chosen = ''; }
    if (!this._list.length) this._open = false;
  }
  private get _index() { return Math.max(0, this._list.findIndex((x) => x.key === this._chosen)); }
  private _go(step: number, to?: number) {
    const n = this._list.length;
    if (n < 2) return;
    const i = to ?? (this._index + step + n) % n;
    this._chosen = this._list[i].key;
    this._tick++;
    if (!motionOn() || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.renderRoot.querySelector('.in')?.animate([{ transform: `translateX(${step > 0 ? 26 : -26}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'ease-out' });
  }

  private _act(x: Ongoing, a: OngoingAction) {
    if (a.does === 'later') { putAside(x.key, Date.now() + 10 * 60e3); this._open = false; }
    else if (a.does === 'dismiss') { putAside(x.key, Date.now() + 7 * 86400e3); this._open = false; }
    else if (a.does === 'remind') setReminder(this.hass!, x.appliance!, !isWaiting(x.appliance!));
    else if (a.service) this.hass!.callService(a.service[0], a.service[1], { entity_id: x.entity, ...(a.service[2] || {}) });
    this._tick++;
  }
  private _down = (e: PointerEvent) => { this._swipe = { x: e.clientX, id: e.pointerId, done: false }; };
  private _move = (e: PointerEvent) => {
    const s = this._swipe;
    if (!s || s.id !== e.pointerId || s.done || Math.abs(e.clientX - s.x) < 28) return;
    s.done = true;
    this._go(e.clientX < s.x ? 1 : -1);
  };
  private _tap = () => {
    if (this._swipe?.done) { this._swipe = null; return; }
    if (this._ended) { this._ended = null; return; }
    this._open = !this._open;
  };
  private _arrows = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') this._go(1); if (e.key === 'ArrowLeft') this._go(-1); };

  private _button(x: Ongoing, a: OngoingAction) {
    const remind = a.does === 'remind';
    if (remind && !remindersAvailable()) return nothing;
    const on = remind && isWaiting(x.appliance!);
    const label = on ? t('You will be told') : a.label;
    return html`<button class=${on ? 'on' : a.main ? 'main' : ''} aria-label=${label} aria-pressed=${remind ? String(on) : nothing} @click=${() => this._act(x, a)}>${a.icon ? icon(a.icon) : label}</button>`;
  }
  private _row(x: { icon: string; image?: string; title: string; text: string }, extra: unknown) {
    const o = x.image && x.image === this._badImage ? { ...x, image: undefined } : x;
    return html`<button class="row" aria-expanded=${String(this._open)} @pointerdown=${this._down} @pointermove=${this._move} @click=${this._tap} @keydown=${this._arrows}>
      <span class="lead${o.image ? ' pic' : ''}">${o.image ? html`<img src=${o.image} alt="" draggable="false" @error=${() => { this._badImage = o.image!; this._tick++; }}>` : icon(o.icon)}</span>
      <span class="tx"><b>${o.title}</b><span>${o.text}</span></span>${extra}</button>`;
  }

  render() {
    if (!this.hass) return nothing;
    const e = this._open ? null : this._ended;
    const now = this._list[this._index] || null;
    if (now) this._shown = now;
    const x = now || this._shown;
    if (!x && !e) return nothing;
    const n = this._list.length;
    const open = this._open && !!now;
    const cls = ['pill', e || now ? 'show' : '', e ? 'ok' : x!.kind === 'alerts' ? 'warm' : '', open ? 'open' : '', motionOn() ? '' : 'still'].filter(Boolean).join(' ');
    if (e) {
      return html`<div class=${cls} part="pill" role="status"><div class="in">${this._row({ icon: 'mdi:check', title: e.title, text: e.text }, '')}</div></div>`;
    }
    const ring = x!.kind === 'timers' ? svg`<svg class="ring" viewBox="0 0 30 30" aria-hidden="true"><circle class="r" cx="15" cy="15" r="12"/><circle class="v" cx="15" cy="15" r="12"
      stroke-dasharray=${RING} stroke-dashoffset=${RING * (1 - x!.progress!)} transform="rotate(-90 15 15)"/></svg>` : '';
    const buttons = x!.actions.map((a) => this._button(x!, a)).filter((b) => b !== nothing);
    return html`<div class=${cls} part="pill" role="group" aria-label=${t('In progress')}><div class="in">
      ${this._row(x!, html`${ring}${n > 1 ? html`<span class="more">+${n - 1}</span>` : ''}`)}
      ${x!.kind === 'appliances' && x!.progress !== undefined ? html`<div class="bar"><i style="width:${Math.max(3, x!.progress * 100)}%"></i></div>` : ''}
      ${open ? html`<div class="big"><div class="line"><span>${x!.detail}</span><button @click=${() => { this._open = false; openPopup(this.hass!, x!.entity, this.anchor || this); }}>${t('pill|Details')}</button></div>
        ${buttons.length ? html`<div class="btns">${buttons}</div>` : ''}
        ${n > 1 ? html`<div class="dots">${this._list.map((o, i) => html`<button class=${i === this._index ? 'on' : ''} aria-label=${o.title} @click=${() => this._go(i > this._index ? 1 : -1, i)}><i></i></button>`)}</div>` : ''}</div>` : ''}
    </div></div>`;
  }
  protected updated() {
    const pill = this.renderRoot.querySelector<HTMLElement>('.pill'), inner = this.renderRoot.querySelector<HTMLElement>('.in');
    if (!pill || !inner) return;
    pill.style.setProperty('--w', `${this._open ? Math.min(OPEN, innerWidth - 24) : GlasshausPill.width(this._narrow)}px`);
    /* Measured once laid out at its final width, so that the size changes in one movement */
    inner.style.width = `calc(${this._open ? Math.min(OPEN, innerWidth - 24) : GlasshausPill.width(this._narrow)}px - 2px)`;
    pill.style.setProperty('--h', `${inner.offsetHeight + 2}px`);
  }
}
declare global {
  interface HTMLElementTagNameMap { 'glasshaus-pill': GlasshausPill }
}
if (globalThis.customElements && !customElements.get('glasshaus-pill')) customElements.define('glasshaus-pill', GlasshausPill);

/* ------------------------------------------------------------------ */
/* On the dashboards                                                    */
/* ------------------------------------------------------------------ */
let pill: GlasshausPill | null = null;
let sheet: CSSStyleSheet | null = null;
let rule = '';
/** Last place worked out while the pill was not shown */
let settled = '';
const GAP = 12;

/* Free part of the header, between the title or the tabs and the buttons */
const freeOf = (root: ShadowRoot, bar: DOMRect): [number, number] => {
  let left = bar.left + 8, right = bar.right - 8;
  const see = (r: DOMRect | undefined) => {
    if (!r || !r.width) return;
    if (r.left + r.width / 2 > bar.left + bar.width * 0.72) right = Math.min(right, r.left); else left = Math.max(left, r.right);
  };
  root.querySelectorAll('.toolbar > ha-menu-button, .toolbar > ha-icon-button-arrow-prev').forEach((el) => see(el.getBoundingClientRect()));
  const title = root.querySelector('.main-title');
  if (title) { const range = document.createRange(); range.selectNodeContents(title); left = Math.max(left, Math.min(range.getBoundingClientRect().right, title.getBoundingClientRect().right)); }
  const tabs = root.querySelector('.toolbar ha-tab-group');
  if (tabs) for (const tab of tabs.querySelectorAll('ha-tab-group-tab')) left = Math.max(left, Math.min(tab.getBoundingClientRect().right, tabs.getBoundingClientRect().right));
  const actions = root.querySelector('.action-items')?.getBoundingClientRect();
  if (actions?.width) right = Math.min(right, actions.left);
  return [left + GAP, right - GAP];
};

/** The pill is on screen and shows this kind of thing (the notifications then leave it to say that it has ended) */
export const onPill = (kind: OngoingKind): boolean => !!pill && !pill.hidden && houseSettings().pill[kind] && !document.getElementById('glasshaus-saver');

/** Looks again at what the notifications say */
export const followNotifications = (told: (id: string) => boolean): void => { onToast = told; if (pill) pill._tick++; };

/** Shows the pill on the dashboard drawn by this hui-root (null: another page, no pill). Run every second and on each change of page. */
export const showPill = (hass: Hass | undefined, dashboard: Element | null): void => {
  const root = dashboard?.shadowRoot;
  /* The page is still being drawn: its header isn't there yet, though it isn't hidden (wall tablet) */
  const bar = root?.querySelector('.toolbar')?.getBoundingClientRect();
  const drawn = !!bar?.height || (!!bar && getComputedStyle(root!.querySelector('.header') || root!.querySelector('.toolbar')!).display === 'none');
  const wanted = drawn && !!hass?.states && !!root && Object.values(houseSettings().pill).some(Boolean) && !root.querySelector('.edit-mode');
  if (!wanted) { if (pill) { pill.hidden = true; pill.close(); pillShows([]); } settled = ''; if (sheet && rule) { sheet.replaceSync(''); rule = ''; } return; }
  if (!pill) { pill = document.createElement('glasshaus-pill'); pill.hidden = true; document.body.append(pill); }
  pill.hass = hass;
  pill.anchor = dashboard as HTMLElement;
  const view = root!.querySelector('hui-view-container');
  const area = (view || dashboard!).getBoundingClientRect();
  const narrow = area.width < 600, w = GlasshausPill.width(narrow);
  let top = 10, centre = area.left + area.width / 2, inHeader = false;
  if (bar?.height) {
    const [left, right] = freeOf(root!, bar);
    if (right - left >= w) { centre = Math.min(Math.max(centre, left + w / 2), right - w / 2); top = bar.top + (bar.height - PILL_ROW) / 2; inHeader = true; }
    else top = bar.bottom + 6;
  }
  pill.place({ top, centre, narrow });
  /* A page that opens moves its header a few times (title, tabs, glass look): shown once the place is the same twice */
  if (pill.hidden) {
    const place = `${Math.round(top)}|${Math.round(centre)}`;
    if (place === settled) pill.hidden = false;
    else { settled = place; setTimeout(() => { if (dashboard!.isConnected && pill?.hidden) showPill(hass, dashboard); }, 250); }
  }
  /* Room above the cards: on the view, not on its background (which must still start at the top) */
  const start = view ? parseFloat(getComputedStyle(view).paddingTop) || 0 : 0;
  const space = inHeader ? 0 : Math.max(0, Math.round(top + PILL_ROW + PILL_BAR - start));
  if (!sheet) sheet = new CSSStyleSheet();
  const css = `hui-view-container > :not(hui-view-background) { margin-top: ${pill.busy ? space : 0}px; transition: margin-top .3s ease; }`;
  if (rule !== css) { sheet.replaceSync(css); rule = css; }
  if (!root!.adoptedStyleSheets.includes(sheet)) root!.adoptedStyleSheets = [...root!.adoptedStyleSheets, sheet];
};
