import { LitElement, nothing, unsafeCSS, type PropertyValues, type TemplateResult } from 'lit';
import { POPUP } from '../details/popup.ts';
import { domainOf, isActive, runAction } from './utils.ts';
import { press } from './lit.ts';
import { BASE_CSS } from './styles.ts';
import { setLanguage, t } from './i18n.ts';
import { followSettings, motionOn, onSettings } from './settings.ts';

/* Continuous animations are paused on the cards that are off screen (class off, see styles.ts) */
let offscreen: IntersectionObserver | undefined;
/* Cards on the page, to light up those showing a device that a voice command has just changed */
const onPage = new Set<GlassBase>();
/** Is there such a card on the page? */
export const cardOnPage = (tag: string): boolean => [...onPage].some((c) => c.localName === tag && !c.hidden);
export const lightUp = (ids: string[]): void => onPage.forEach((c) => c.classList.toggle('gh-lit', !!ids.length && !!c._hass && c.shows(ids)));
import type { ActionConfig, CardConfig, Hass, HassEntity } from '../types.ts';
/* ------------------------------------------------------------------ */
/* Base class of the cards (Lit)                                       */
/* ------------------------------------------------------------------ */
/* Each card describes its content (template, a Lit template) and its style (css). The shared style (BASE_CSS) is
   used by every card; the card's own style can depend on its configuration (height…): it goes into a style sheet
   of its own, recomputed on every render. Lit only redraws what changes. */
export class GlassBase extends LitElement {
  static styles = unsafeCSS(BASE_CSS);
  /** Default size in a sections view (see getGridOptions) */
  static columnCount?: number;
  declare _config: CardConfig;
  declare _hass: Hass;
  /** Entities whose state just changed: [old, new] */
  declare _chg: Map<string, [string, string]>;
  /** Last known state of each watched entity */
  declare _last: Record<string, string | undefined>;
  /** A finger is dragging on the card: rendering waits for the end of the gesture (_pending) */
  declare _drag: boolean;
  declare _pending: boolean;
  declare _entered: boolean;
  /** Widths of the animated fills (fillW) */
  declare _fw: Record<string, number>;
  /** The card's own style sheet (css()) and its last text */
  declare _sheet: CSSStyleSheet | undefined;
  declare _cssText: string;
  /** Elements that were already spinning (continuous animation) at the last render */
  declare _spinning: WeakSet<Element>;

  /** Stops listening to the Glasshaus panel's settings */
  declare _unfollow: (() => void) | undefined;

  connectedCallback() {
    super.connectedCallback();
    onPage.add(this);
    /* A setting changed in the Glasshaus panel (language, animations): redrawn at once */
    this._unfollow = onSettings(() => { this.classList.toggle('noanim', !motionOn()); if (this._hass) { setLanguage(this._hass); this.requestUpdate(); } });
    if (!('IntersectionObserver' in window)) return;
    offscreen = offscreen || new IntersectionObserver((entries) => entries.forEach((e) => (e.target as HTMLElement).classList.toggle('off', !e.isIntersecting)));
    offscreen.observe(this);
  }
  disconnectedCallback() { super.disconnectedCallback(); onPage.delete(this); this.classList.remove('gh-lit'); offscreen?.unobserve(this); this._unfollow?.(); }
  setConfig(config: CardConfig) {
    if (!config) throw new Error(t('Missing configuration'));
    this.validate(config);
    this._config = { ...config };
    this.requestUpdate();
  }
  validate(_config: CardConfig): void {}
  set hass(hass: Hass) {
    const old = this._hass;
    this._hass = hass;
    followSettings(hass);
    setLanguage(hass);
    if (!old || this.needsRedraw(old, hass)) this.requestUpdate();
    if (POPUP && POPUP.isOpen) POPUP.hass = hass;
    this.hassChanged(old, hass);
  }
  get hass() { return this._hass; }
  hassChanged(_old: Hass | undefined, _hass: Hass): void {}
  watched(): string[] { return []; }
  /** Is the card about one of these devices? (not the cards that sum up the whole house) */
  shows(ids: string[]): boolean { return this.watched().some((id) => ids.includes(id)); }
  /** Must the card be redrawn for this new Home Assistant state? */
  needsRedraw(o: Hass, n: Hass): boolean {
    return this.watched().some((id) => o.states[id] !== n.states[id]) || !!(o.themes && n.themes && o.themes.darkMode !== n.themes.darkMode)
      || (o.locale?.language || o.language) !== (n.locale?.language || n.language);
  }
  st(id: string | undefined): HassEntity | undefined { return id && this._hass ? this._hass.states[id] : undefined; }
  getCardSize(): number { return 2; }
  /* Default size in a sections view (12-column grid): full width,
     except small cards (static columnCount = 6). Adjustable afterwards in the Layout tab. */
  getGridOptions() { return { columns: (this.constructor as typeof GlassBase).columnCount || 12 }; }
  /** The card's own style (CSS), which can depend on its configuration */
  css(): string { return ''; }
  /** The card's content: each card defines it */
  template(): TemplateResult | typeof nothing { return nothing; }
  /** After each render: what the template can't do by itself */
  bind(): void {}

  /* Nothing to show without a configuration or Home Assistant; during a drag, rendering waits for the end of the gesture */
  protected shouldUpdate(): boolean {
    if (!this._config || !this._hass) return false;
    if (this._drag) { this._pending = true; return false; }
    return true;
  }
  protected willUpdate(_changed: PropertyValues) {
    const ids = this.watched();
    const last = this._last || {};
    this._chg = new Map();
    if (this._last) ids.forEach((id) => { const st = this._hass.states[id]; if (st && last[id] !== undefined && last[id] !== st.state) this._chg.set(id, [last[id]!, st.state]); });
    this._last = Object.fromEntries(ids.map((id) => [id, this._hass.states[id] && this._hass.states[id].state]));
  }
  protected render() {
    const text = this.css();
    if (text !== this._cssText) {
      this._cssText = text;
      if (!this._sheet) {
        this._sheet = new CSSStyleSheet();
        this.shadowRoot!.adoptedStyleSheets = [...this.shadowRoot!.adoptedStyleSheets, this._sheet];
      }
      this._sheet.replaceSync(text);
    }
    return this.template();
  }
  protected updated(_changed: PropertyValues) {
    const R = this.shadowRoot!;
    this.bind();
    this.classList.toggle('noanim', !motionOn() || window.Glasshaus?.animations === false);
    if (!this._entered) {
      this._entered = true;
      this.classList.add('gh-enter');
      setTimeout(() => this.classList.remove('gh-enter'), 1200);
    }
    /* Continuous animations follow the page clock: an icon that starts spinning picks up the same phase
       as if it had always been spinning (like the ones next to it) */
    const ph = `-${Math.round(performance.now())}ms`;
    const spinning = new WeakSet<Element>();
    R.querySelectorAll<HTMLElement>('.spin,.moving').forEach((el) => {
      if (!this._spinning || !this._spinning.has(el)) el.style.setProperty('--ph', ph);
      spinning.add(el);
    });
    this._spinning = spinning;
    /* Transitions that start from the previous value (shutter, fill): the new value is applied after rendering */
    R.querySelectorAll<HTMLElement>('[data-tf]').forEach((el) => requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transform = el.dataset.tf!; })));
    R.querySelectorAll<HTMLElement>('[data-w]').forEach((el) => requestAnimationFrame(() => requestAnimationFrame(() => { el.style.width = el.dataset.w!; })));
  }
  /** Redraws the card right away (after a gesture, a timer, loaded data…) */
  redraw() { this.requestUpdate(); }
  /** After a drag: shows what changed during the gesture */
  dragEnd() {
    this._drag = false;
    if (this._pending) { this._pending = false; this.requestUpdate(); }
  }

  /* Animation class for an entity whose state just changed */
  anim(id: string): string {
    const st = this.st(id);
    if (!st) return '';
    const d = domainOf(id); const a = st.attributes;
    let c = '';
    if (d === 'fan' && st.state === 'on') c += ` spin${(a.percentage ?? 50) >= 67 ? ' fast' : (a.percentage ?? 50) < 34 ? ' slow' : ''}`;
    if (d === 'vacuum' && st.state === 'cleaning') c += ' moving';
    const ch = this._chg && this._chg.get(id);
    if (!ch) return c;
    if (d === 'lock') return `${c} chg-lock`;
    if (d === 'cover') return c;
    return `${c} ${isActive(st) ? 'chg-on' : 'chg-off'}`;
  }
  /* Animated width: starts from the previous value (from), then reaches the new one (w, applied after rendering) */
  fillW(key: string, w: number): { from: number; w: number } {
    this._fw = this._fw || {};
    const from = this._fw[key] ?? w;
    this._fw[key] = w;
    return { from, w };
  }
  /* Short tap / long press on an element: directive to put in the template (${this.press(…)}) */
  press(entityId: string | undefined, tap?: ActionConfig, hold?: ActionConfig, defTap?: ActionConfig) {
    return press(
      () => runAction(this, this._hass, tap || defTap, entityId),
      () => runAction(this, this._hass, hold || { action: 'more-info' }, entityId),
    );
  }
}
