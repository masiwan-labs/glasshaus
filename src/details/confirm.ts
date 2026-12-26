import { LitElement, html, nothing, unsafeCSS } from 'lit';
import { t } from '../core/i18n.ts';
import { motionOn } from '../core/settings.ts';
import { BASE_CSS } from '../core/styles.ts';
/* ------------------------------------------------------------------ */
/* A question before a sensitive action (when to ask: core/confirm.ts) */
/* ------------------------------------------------------------------ */
export interface Question { title: string; text?: string; icon: string; yes: string; no?: string }

/** Without an answer after this long, the answer is no: a wall tablet must not keep "Unlock?" on screen */
const GIVE_UP = 30000;
const LEAVE = 220;

const CSS = `:host{position:fixed;inset:0;z-index:1010}
  .bd{position:absolute;inset:0;background:rgba(0,0,0,.42);opacity:0;transition:opacity .2s}
  .box{position:absolute;left:0;right:0;bottom:calc(16px + env(safe-area-inset-bottom));width:min(360px,calc(100% - 32px));max-height:calc(100% - 32px);overflow-y:auto;margin:0 auto;padding:24px 20px 20px;border-radius:32px;text-align:center;
    opacity:0;transform:translateY(24px);transition:transform .28s cubic-bezier(.2,.8,.2,1),opacity .2s}
  .box.card{background:var(--gh-popup-background,color-mix(in srgb,var(--primary-background-color,#0c1322) 55%,transparent))}
  @media (min-width:700px),(max-height:480px){.box{bottom:auto;top:50%;transform:translateY(calc(-50% + 16px))}.in .box{transform:translateY(-50%)!important}}
  .in .bd,.in .box{opacity:1}.in .box{transform:none}
  .ic{width:56px;height:56px;margin:0 auto 14px;background:var(--_heat);color:var(--_heatI)}.ic ha-icon{--mdc-icon-size:26px}
  h2{margin:0;font-size:19px;font-weight:700;line-height:1.25;overflow-wrap:anywhere}
  p{margin:6px 0 0;font-size:14px;line-height:1.4;color:var(--_muted);overflow-wrap:anywhere}
  .btns{display:flex;gap:10px;margin-top:20px}
  button{flex:1;min-width:0;min-height:48px;padding:8px 12px;border-radius:999px;border:1px solid var(--_stroke);background:var(--_chip);color:var(--_text);font:inherit;font-size:15px;font-weight:700;line-height:1.15;
    cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .15s}
  button.main{background:var(--_accent);color:var(--_accentT);border-color:transparent}
  button:active{transform:scale(.97)}button:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
  .still *{transition:none!important}`;

export class GlasshausConfirm extends LitElement {
  static properties = { _q: { state: true }, _in: { state: true } };
  static styles = unsafeCSS(BASE_CSS + CSS);
  declare _q: Question | null;
  declare _in: boolean;
  private _answer: ((yes: boolean) => void) | undefined;
  private _timer: ReturnType<typeof setTimeout> | undefined;
  private _since = 0;
  private _from: HTMLElement | null = null;
  constructor() { super(); this._q = null; this._in = false; }

  /** Shows the question; false when it is refused, left alone or replaced by another */
  ask(q: Question): Promise<boolean> {
    this._end(false);
    let from = document.activeElement as HTMLElement | null;
    while (from?.shadowRoot?.activeElement) from = from.shadowRoot.activeElement as HTMLElement;
    this._from = from;
    document.body.append(this);
    this._since = performance.now();
    this._q = q;
    window.addEventListener('keydown', this._key, true);
    this._timer = setTimeout(() => this._end(false), GIVE_UP);
    this.updateComplete.then(() => {
      /* On "Cancel": a second press of Enter must not say yes */
      this.renderRoot.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
      requestAnimationFrame(() => requestAnimationFrame(() => { this._in = !!this._answer; }));
    });
    return new Promise((done) => { this._answer = done; });
  }
  private _end(yes: boolean) {
    const answer = this._answer;
    if (!answer) return;
    this._answer = undefined;
    clearTimeout(this._timer);
    window.removeEventListener('keydown', this._key, true);
    this._in = false;
    this._from?.focus?.({ preventScroll: true });
    setTimeout(() => { if (!this._answer) { this._q = null; this.remove(); } }, LEAVE);
    answer(yes);
  }
  /* The end of a double tap lands here: too soon to be an answer */
  private _reply = (yes: boolean) => () => { if (performance.now() - this._since > 350) this._end(yes); };
  /* The page and the panel below don't get the keys: Escape would close the panel too */
  private _key = (e: KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); this._end(false); }
    if (e.key !== 'Tab') return;
    e.preventDefault();
    const [no, yes] = this.renderRoot.querySelectorAll<HTMLElement>('button');
    (this.shadowRoot!.activeElement === no ? yes : no)?.focus();
  };
  protected render() {
    const q = this._q;
    if (!q) return nothing;
    return html`<div class="${this._in ? 'in' : ''} ${motionOn() ? '' : 'still'}"><div class="bd" @click=${this._reply(false)}></div>
      <div class="box card frost" role="alertdialog" aria-modal="true" aria-labelledby="q" aria-describedby="s">
        <div class="ic"><ha-icon icon=${q.icon}></ha-icon></div><h2 id="q">${q.title}</h2>${q.text ? html`<p id="s">${q.text}</p>` : nothing}
        <div class="btns"><button @click=${this._reply(false)}>${q.no || t('Cancel')}</button><button class="main" @click=${this._reply(true)}>${q.yes}</button></div>
      </div></div>`;
  }
}
customElements.get('glasshaus-confirm') || customElements.define('glasshaus-confirm', GlasshausConfirm);
declare global {
  interface HTMLElementTagNameMap { 'glasshaus-confirm': GlasshausConfirm }
}
let box: GlasshausConfirm | undefined;
export const ask = (q: Question): Promise<boolean> => (box ||= document.createElement('glasshaus-confirm')).ask(q);
