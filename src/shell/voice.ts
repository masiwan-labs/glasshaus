import { css, html, LitElement, nothing, unsafeCSS } from 'lit';
import { bottomBar } from '../cards/nav/bars.ts';
import { appVoice, assist, followAssist, hasAssist, type Listener, type Reply, type Session, type Trouble, type Voice } from '../core/assist.ts';
import { lightUp } from '../core/base.ts';
import { safeCall } from '../core/confirm.ts';
import { domainOf } from '../core/domain.ts';
import { plural, setLanguage, t } from '../core/i18n.ts';
import { houseSettings, motionOn, onSettings } from '../core/settings.ts';
import { BASE_CSS } from '../core/styles.ts';
import { changedSince, undoCalls, withoutMembers } from '../core/undo.ts';
import { icon, stateLabel } from '../core/utils.ts';
import type { Hass } from '../types.ts';
/* ------------------------------------------------------------------ */
/* The voice command                                                    */
/* ------------------------------------------------------------------ */
/* A microphone at the bottom of the dashboards, beside the navigation bar when there is one. A touch, and the bar stretches:
   it listens, writes what it heard, then says what changed, with "Undo". The dashboard stays in view, and the cards of the
   devices that changed light up. A question gets its answer, with the action that goes with it ("Close").
   Home Assistant's Assist does the work (core/assist.ts); without a microphone, the sentence can be written. */

type View = '' | 'listen' | 'think' | 'done' | 'answer' | 'lost' | 'write';
const HEIGHT = 64, GAP = 8, WIDE = 460;
/** An answer goes away by itself after this long */
const STAY = 12000;

export const troubleText = (why: Trouble): string => ({
  insecure: t('The browser only opens the microphone on a secure address (https).'),
  'no-speech': t('Home Assistant has no speech-to-text yet: add it in Settings › Voice assistants.'),
  denied: t('The microphone is blocked: allow it for this site.'),
  'no-mic': t('No microphone found on this device.'),
  'busy-mic': t('Another app is using the microphone.'),
  silent: t('I heard nothing.'),
  failed: t('Home Assistant did not answer.'),
}[why]);

type Call = [string, string, Record<string, unknown>];
/* The action that goes with an answer about one device: "Is the curtain closed?" "No." → Close. Never one that opens the house. */
const nextStep = (hass: Hass, ids: string[]): { label: string; call: Call } | null => {
  const st = ids.length === 1 ? hass.states[ids[0]] : undefined;
  if (!st) return null;
  const d = domainOf(st.entity_id);
  const step = (label: string, service: string) => ({ label, call: [d, service, { entity_id: st.entity_id }] as Call });
  if (d === 'cover') {
    if (st.state === 'open') return step(t('Close'), 'close_cover');
    return st.state === 'closed' && !['garage', 'gate', 'door', 'window'].includes(st.attributes.device_class) ? step(t('voice|Open'), 'open_cover') : null;
  }
  if (d === 'lock') return st.state === 'unlocked' ? step(t('voice|Lock'), 'lock') : null;
  if (d === 'light' || d === 'switch' || d === 'fan') return st.state === 'on' ? step(t('Turn off'), 'turn_off') : st.state === 'off' ? step(t('Turn on'), 'turn_on') : null;
  return d === 'media_player' && st.state === 'playing' ? step(t('Pause'), 'media_pause') : null;
};

export class GlasshausVoice extends LitElement {
  static properties = { hass: { attribute: false }, _view: { state: true }, _tick: { state: true } };
  declare hass: Hass | undefined;
  declare _view: View;
  declare _tick: number;
  /** Who listens and answers (the demo has its own) */
  voice: Voice = assist;
  private _session: Session | null = null;
  private _heard = '';
  private _reply: Reply | null = null;
  private _why: Trouble | '' = '';
  /** The house as it was before the request, and what it changed since */
  private _before: Hass['states'] | null = null;
  private _changed: string[] = [];
  private _loud = 0;
  private _timer: ReturnType<typeof setTimeout> | undefined;
  private _off: (() => void)[] = [];
  private _outside = (e: Event) => { if (this._view && !e.composedPath().includes(this)) this.close(); };
  private _key = (e: KeyboardEvent) => { if (e.key === 'Escape' && this._view) this.close(); };
  private _lift = () => this._keyboard();

  static styles = [unsafeCSS(BASE_CSS), css`
    :host{position:fixed;z-index:6;left:0;bottom:calc(16px + env(safe-area-inset-bottom));width:0;height:0;display:block}
    :host([hidden]){visibility:hidden}
    .mic,.bar{position:absolute;bottom:0;color:var(--_text);background:var(--gh-popup-background,var(--card-background-color,rgba(18,24,40,.9)));border:1px solid var(--_stroke);
      box-shadow:0 10px 30px var(--_shadow),inset 0 1px 0 var(--_hl);backdrop-filter:blur(22px) saturate(160%);-webkit-backdrop-filter:blur(22px) saturate(160%)}
    button,input{font:inherit;color:inherit;border:0;background:none;-webkit-tap-highlight-color:transparent}
    button{cursor:pointer}
    button:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
    .mic{left:var(--mx);width:64px;height:64px;border-radius:50%;display:grid;place-items:center;padding:0;--mdc-icon-size:25px;transition:opacity .25s,transform .25s}
    .mic:active{transform:scale(.95)}
    .open .mic{opacity:0;pointer-events:none}
    .bar{left:var(--cx);width:var(--cw);height:64px;border-radius:32px;overflow:hidden;opacity:0;visibility:hidden;
      transition:left .45s cubic-bezier(.3,1.15,.5,1),width .45s cubic-bezier(.3,1.15,.5,1),height .45s cubic-bezier(.3,1.15,.5,1),opacity .2s,visibility .2s}
    .open .bar{left:var(--ox);width:var(--ow);height:var(--h,96px);opacity:1;visibility:visible;
      transition:left .45s cubic-bezier(.3,1.15,.5,1),width .45s cubic-bezier(.3,1.15,.5,1),height .45s cubic-bezier(.3,1.15,.5,1),opacity .2s,visibility 0s}
    .in{position:absolute;left:0;top:0;width:calc(var(--ow) - 2px);padding:16px 18px;box-sizing:border-box}
    .say{display:flex;align-items:center;gap:16px;min-height:62px;font-size:18px;font-weight:600;line-height:1.25}
    .say span{flex:1;min-width:0;overflow-wrap:anywhere}
    .say .soft{color:var(--_muted)}
    .wave{display:flex;gap:5px;align-items:center;height:36px;flex:none;padding:0;cursor:pointer}
    .wave i{width:5px;height:100%;border-radius:3px;background:var(--_accent);transform:scaleY(calc(.16 + var(--l,0)*var(--k)));transition:transform .12s linear}
    .think .wave i{animation:th 1s ease-in-out infinite;animation-delay:var(--d)}
    @keyframes th{0%,100%{transform:scaleY(.2)}50%{transform:scaleY(.55)}}
    .x{flex:none;width:44px;height:44px;margin-inline-end:-8px;border-radius:50%;display:grid;place-items:center;padding:0;color:var(--_muted);--mdc-icon-size:22px}
    b{display:block;font-size:19px;font-weight:700;line-height:1.25;overflow-wrap:anywhere}
    small{display:block;font-size:14px;line-height:1.35;color:var(--_muted);margin-top:3px}
    .btns{display:flex;gap:8px;margin-top:12px}
    .btns button{flex:1;min-width:0;min-height:44px;padding:6px 10px;border-radius:16px;background:var(--_chip);box-shadow:var(--_ring);font-size:14px;font-weight:700;line-height:1.15}
    .btns button.main{background:var(--_accent);color:var(--_accentT)}
    .btns button:active{transform:scale(.97)}
    form{display:flex;align-items:center;gap:8px}
    input{flex:1;min-width:0;height:48px;padding:0 16px;border-radius:18px;background:var(--_chip);box-shadow:var(--_ring);font-size:16px;outline:none}
    input::placeholder{color:var(--_muted);opacity:1}
    input:focus-visible{box-shadow:inset 0 0 0 2px var(--_accent)}
    .send{flex:none;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;padding:0;background:var(--_accent);color:var(--_accentT);--mdc-icon-size:22px}
    .note{margin:0 4px 10px}
    .fade{animation:in .3s .08s both}@keyframes in{from{opacity:0}}
    .still *{transition:none!important;animation:none!important}
    @media (prefers-reduced-motion:reduce){.mic,.bar,.bar *{transition:none!important;animation:none!important}}`];

  constructor() { super(); this._view = ''; this._tick = 0; }
  connectedCallback() {
    super.connectedCallback();
    this._off = [onSettings(() => this._tick++)];
    document.addEventListener('pointerdown', this._outside, true);
    document.addEventListener('keydown', this._key);
    window.visualViewport?.addEventListener('resize', this._lift);
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    this.close();
    this._off.forEach((fn) => fn());
    document.removeEventListener('pointerdown', this._outside, true);
    document.removeEventListener('keydown', this._key);
    window.visualViewport?.removeEventListener('resize', this._lift);
    this._release();
  }
  get open(): boolean { return !!this._view; }

  /** Finds its place: beside the navigation bar, otherwise at the bottom right of the dashboard */
  place(area: { left: number; right: number }) {
    const found = this.hidden ? null : bottomBar();
    if (this._nav !== found?.el) { this._release(); this._nav = found?.el || null; this._nav?.style.setProperty('--gh-mic', `${HEIGHT + GAP}px`); }
    const nav = found?.place();
    const mic = nav ? nav.right + GAP : area.right - 16 - HEIGHT;
    const from = nav ? nav.left : mic, to = mic + HEIGHT;
    const width = Math.min(WIDE, area.right - area.left - 24, innerWidth - 24);
    const left = nav ? Math.max(12, Math.min(innerWidth - 12 - width, (from + to - width) / 2)) : to - width;
    Object.entries({ '--mx': mic, '--cx': from, '--cw': to - from, '--ox': Math.max(area.left + 12, left), '--ow': width })
      .forEach(([k, v]) => { const px = `${Math.round(v)}px`; if (this.style.getPropertyValue(k) !== px) this.style.setProperty(k, px); });
    this._navBottom = nav ? innerHeight - nav.bottom : null;
    this._keyboard();
  }
  private _navBottom: number | null = null;
  /** The navigation bar it sits beside, which leaves it some room and gives way while it is open */
  private _nav: HTMLElement | null = null;
  private _release() { for (const p of ['--gh-mic', '--gh-nav-opacity']) this._nav?.style.removeProperty(p); this._nav = null; }
  /* The on-screen keyboard covers the bottom of the page: the bar goes above it */
  private _keyboard() {
    const v = window.visualViewport;
    const hidden = this._view === 'write' && v ? Math.max(0, innerHeight - v.height - v.offsetTop) : 0;
    this.style.bottom = hidden > 60 ? `${Math.round(hidden + 12)}px` : this._navBottom === null ? '' : `${Math.round(this._navBottom)}px`;
  }

  close() {
    if (!this._view) return;
    const inside = !!this.renderRoot.querySelector('.bar :focus');
    this._session?.cancel();
    this._session = null;
    clearTimeout(this._timer);
    this._view = '';
    lightUp([]);
    if (inside) this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>('.mic')?.focus());
  }
  private _show(view: View) {
    clearTimeout(this._timer);
    this._view = view;
    if (view === 'done' || view === 'answer' || view === 'lost') this._stay();
    if (view === 'write') this.updateComplete.then(() => this.renderRoot.querySelector('input')?.focus());
  }
  /* Still being read or used: it waits */
  private _stay = () => {
    if (!['done', 'answer', 'lost'].includes(this._view)) return;
    clearTimeout(this._timer);
    this._timer = setTimeout(() => this.close(), STAY);
  };

  /** A touch on the microphone */
  listen = () => {
    const h = this.hass;
    if (!h) return;
    followAssist(h, true);
    const why = this.voice.blocked(h);
    if (why) { this.write(why); return; }
    this._begin('listen');
    this._session = this.voice.listen(h, this._listener());
  };
  write = (why: Trouble | '' = '') => { this._session?.cancel(); this._session = null; this._why = why; this._show('write'); };
  private _begin(view: View, text = '') {
    this._session?.cancel();
    lightUp([]);
    this._heard = text; this._reply = null; this._why = ''; this._changed = []; this._loud = 0;
    this._before = this.hass!.states;
    this._show(view);
  }
  private _ask = (e: Event) => {
    e.preventDefault();
    const text = this.renderRoot.querySelector('input')!.value.trim();
    if (!text || !this.hass) return;
    this._begin('think', text);
    this._session = this.voice.ask(this.hass, text, this._listener());
  };
  private _listener(): Listener {
    return {
      level: (n) => {
        this._loud = Math.max(n, this._loud * 0.7);
        this.renderRoot.querySelector<HTMLElement>('.wave')?.style.setProperty('--l', this._loud.toFixed(2));
      },
      quiet: () => { if (this._view === 'listen') this._show('think'); },
      heard: (text) => { this._heard = text; this._before = this.hass!.states; this._show('think'); this._tick++; },
      reply: (r) => {
        this._session = null;
        this._reply = r;
        this._show(r.kind);
        if (r.kind === 'answer' && r.entities.length <= 3) lightUp(r.entities);
      },
      trouble: (why) => {
        this._session = null;
        if (why === 'no-speech') { this.write(why); return; }
        this._why = why;
        this._show('lost');
      },
    };
  }
  private _undo = () => {
    const h = this.hass!;
    const calls = undoCalls(this._before!, this._changed, h);
    this.close();
    /* One after the other: a garage it closed is only opened again once confirmed */
    calls.reduce<Promise<unknown>>((before, call) => before.then(() => safeCall(h, call)), Promise.resolve()).catch(() => undefined);
  };
  private _next = (call: Call) => {
    this._begin('done', this._heard);
    this._reply = { kind: 'done', speech: t('Done'), entities: [call[2].entity_id as string], untouched: false, more: false };
    this.hass!.callService(...call);
  };

  protected willUpdate() {
    const h = this.hass;
    if (!h) return;
    setLanguage(h);
    /* What changed keeps growing while the answer shows: a shutter moves, a scene goes on */
    if (this._before && this._reply && this._view === 'done') {
      const ids = changedSince(h, this._before, this._reply.entities);
      const all = [...new Set([...this._changed, ...ids])];
      if (all.length !== this._changed.length) { this._changed = all; lightUp(all); }
    }
  }

  private _wave() {
    return html`<button class="wave" aria-label=${t('I have finished')} ?disabled=${this._view === 'think'} @click=${() => this._session?.finish()}>
      ${[0.45, 0.75, 1, 0.7, 0.4].map((k, i) => html`<i style="--k:${k * 0.84};--d:-${(i * 0.17).toFixed(2)}s"></i>`)}</button>`;
  }
  private _cancel() { return html`<button class="x" aria-label=${t('Cancel')} @click=${() => this.close()}>${icon('mdi:close')}</button>`; }
  private _buttons(...list: ([string, () => void, boolean?] | null)[]) {
    return html`<div class="btns">${list.map((b) => (b ? html`<button class=${b[2] ? 'main' : ''} @click=${b[1]}>${b[0]}</button>` : nothing))}</div>`;
  }
  /** "Lamp 20% · Curtain Closed", or how many when there are many */
  private _summary(ids: string[]) {
    const h = this.hass!, list = withoutMembers(h, ids).filter((id) => h.states[id]);
    if (list.length > 3) return plural(list.length, '{n} device changed', '{n} devices changed');
    return list.map((id) => `${h.states[id].attributes.friendly_name || id} ${stateLabel(h, h.states[id]).toLowerCase()}`).join(' · ');
  }
  private _content() {
    const h = this.hass!, r = this._reply;
    switch (this._view) {
      case 'listen': return html`<div class="say">${this._wave()}<span class="soft">${t("I'm listening…")}</span>${this._cancel()}</div>`;
      case 'think': return html`<div class="say">${this._wave()}<span class=${this._heard ? '' : 'soft'}>${this._heard || t('One moment…')}</span>${this._cancel()}</div>`;
      case 'write': {
        const app = this._why && this._why !== 'no-speech' ? appVoice(h) : null;
        return html`<div class="fade">${this._why ? html`<small class="note">${troubleText(this._why)} ${t('You can write instead.')}</small>` : nothing}
          <form @submit=${this._ask}><input type="text" enterkeyhint="send" autocomplete="off" aria-label=${t('Your request')} placeholder=${t('Turn off all the lights')}>
          <button class="send" aria-label=${t('Send')}>${icon('mdi:arrow-up')}</button></form>
          ${app ? this._buttons([t('Speak in the Home Assistant app'), () => { this.close(); app(); }]) : nothing}</div>`;
      }
      case 'done': {
        const undo = this._changed.length && undoCalls(this._before!, this._changed, h).length;
        const text = this._summary(this._changed.length ? this._changed : r!.entities.filter((id) => domainOf(id) !== 'scene' && domainOf(id) !== 'script'));
        return html`<div class="fade"><b>${r!.speech || t('Done')}</b>${text ? html`<small>${text}</small>` : nothing}
          ${this._buttons(undo ? [t('Undo'), this._undo] : null, r!.more ? [t('Answer'), this.listen, true] : [t('OK'), () => this.close(), true])}</div>`;
      }
      case 'answer': {
        const step = nextStep(h, withoutMembers(h, r!.entities));
        const about = r!.entities.length && r!.entities.length <= 3 ? this._summary(r!.entities) : this._heard;
        return html`<div class="fade"><b>${r!.speech || t('Done')}</b>${about ? html`<small>${about}</small>` : nothing}
          ${step ? this._buttons([t('Leave it'), () => this.close()], [step.label, () => this._next(step.call), true])
            : this._buttons(r!.more ? [t('Answer'), this.listen, true] : [t('OK'), () => this.close(), true])}</div>`;
      }
      case 'lost': {
        const title = this._why ? troubleText(this._why) : r?.speech || t("I didn't understand");
        const small = [this._heard ? `“${this._heard}”` : '', !this._why && r?.untouched ? t('Nothing has changed.') : ''].filter(Boolean).join(' ');
        return html`<div class="fade"><b>${title}</b>${small ? html`<small>${small}</small>` : nothing}
          ${this._buttons([t('Write'), () => this.write()], [t('Try again'), this.listen, true])}</div>`;
      }
      default: return nothing;
    }
  }
  render() {
    if (!this.hass) return nothing;
    const cls = [this._view ? 'open' : '', this._view, motionOn() ? '' : 'still'].filter(Boolean).join(' ');
    return html`<div class=${cls}><button class="mic" aria-label=${t('Voice command')} title=${t('Voice command')} ?inert=${!!this._view} @click=${this.listen}>${icon('mdi:microphone')}</button>
      <div class="bar" role="dialog" aria-label=${t('Voice command')} ?inert=${!this._view} @pointermove=${this._stay} @focusin=${this._stay}>
        <div class="in" aria-live="polite">${this._content()}</div></div></div>`;
  }
  protected updated() {
    if (this._view) this._nav?.style.setProperty('--gh-nav-opacity', '0'); else this._nav?.style.removeProperty('--gh-nav-opacity');
    const inner = this.renderRoot.querySelector<HTMLElement>('.in');
    if (inner && this._view) this.style.setProperty('--h', `${inner.offsetHeight + 2}px`);
    this._keyboard();
  }
}
declare global {
  interface HTMLElementTagNameMap { 'glasshaus-voice': GlasshausVoice }
}
if (globalThis.customElements && !customElements.get('glasshaus-voice')) customElements.define('glasshaus-voice', GlasshausVoice);

/* ------------------------------------------------------------------ */
/* On the dashboards                                                    */
/* ------------------------------------------------------------------ */
let bar: GlasshausVoice | null = null;

/** Shows the microphone on the dashboard drawn by this hui-root (null: another page). Run every second and on each change of page. */
export const showVoice = (hass: Hass | undefined, dashboard: Element | null): void => {
  const root = dashboard?.shadowRoot, view = root?.querySelector('hui-view-container');
  const wanted = !!hass?.states && !!view && houseSettings().voice && hasAssist(hass) && !root!.querySelector('.edit-mode');
  if (!wanted) { if (bar) { bar.hidden = true; bar.close(); bar.place({ left: 0, right: innerWidth }); } return; }
  if (!bar) { bar = document.createElement('glasshaus-voice'); document.body.append(bar); }
  followAssist(hass);
  bar.hidden = false;
  bar.hass = hass;
  const area = view!.getBoundingClientRect();
  bar.place({ left: Math.max(0, area.left), right: Math.min(document.documentElement.clientWidth, area.right) });
};
