import { LitElement, css, html, nothing } from 'lit';
/* ------------------------------------------------------------------ */
/* One choice among a few: its value, and a glass menu                  */
/* ------------------------------------------------------------------ */
/* Used by the Glasshaus panel, which gives it its colours (--_text, --_accent…). It sends "choose" with the value picked. */

export type Option = [value: string, text: string];

/** A choice, ready to place in a template */
export const choice = (label: string, value: string | undefined, options: Option[], change: (v: string) => void, disabled = false) =>
  html`<glasshaus-choice .label=${label} .value=${value} .options=${options} .disabled=${disabled} @choose=${(e: CustomEvent<string>) => change(e.detail)}></glasshaus-choice>`;

export class GlasshausChoice extends LitElement {
  static properties = { label: { attribute: false }, value: { attribute: false }, options: { attribute: false }, disabled: { attribute: false }, _open: { state: true } };
  declare label: string;
  declare value: string | undefined;
  declare options: Option[];
  declare disabled: boolean;
  declare _open: boolean;
  constructor() { super(); this.label = ''; this.options = []; this.disabled = false; this._open = false; }

  disconnectedCallback() { super.disconnectedCallback(); this._open = false; window.removeEventListener('pointerdown', this._outside, true); }
  _outside = (e: Event) => { if (!e.composedPath().includes(this)) this.close(false); };

  async open() {
    this._open = true;
    window.addEventListener('pointerdown', this._outside, true);
    await this.updateComplete;
    const menu = this.renderRoot.querySelector<HTMLElement>('.menu');
    if (!menu) return;
    /* On the side with more room (the Save bar floats at the bottom), and never taller than it */
    const r = this.getBoundingClientRect(), gap = 14;
    const below = innerHeight - r.bottom - gap, above = r.top - gap, up = menu.offsetHeight > below - 70 && above > below;
    menu.classList.toggle('up', up);
    menu.style.maxHeight = `${Math.max(140, up ? above : below)}px`;
    const now = menu.querySelector<HTMLElement>('[aria-selected=true]') || menu.querySelector<HTMLElement>('button');
    now?.focus({ preventScroll: true });
    if (now) menu.scrollTop = now.offsetTop - menu.clientHeight / 2;
  }
  close(focus = true) {
    if (!this._open) return;
    this._open = false;
    window.removeEventListener('pointerdown', this._outside, true);
    if (focus) this.renderRoot.querySelector<HTMLElement>('.val')?.focus({ preventScroll: true });
  }
  _pick(v: string) {
    this.close();
    if (v !== this.value) this.dispatchEvent(new CustomEvent('choose', { detail: v }));
  }
  _keys = (e: KeyboardEvent) => {
    const all = [...this.renderRoot.querySelectorAll<HTMLElement>('.menu button')], at = all.indexOf(this.shadowRoot?.activeElement as HTMLElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: -1 }[e.key];
    if (to !== undefined) { e.preventDefault(); all.at(to % all.length)?.focus(); }
    if (e.key === 'Tab') this.close();
    /* Escape closes the menu, not the panel behind it */
    if (e.key === 'Escape') { e.stopPropagation(); this.close(); }
  };

  render() {
    const now = this.options.find(([v]) => v === this.value), open = this._open && !this.disabled;
    return html`<button class="val" aria-haspopup="listbox" aria-expanded=${String(open)} aria-label=${`${this.label}: ${now?.[1] ?? '–'}`} ?disabled=${this.disabled} @click=${() => (open ? this.close() : this.open())}>
        <span>${now?.[1] ?? '–'}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 10 4-4 4 4M8 14l4 4 4-4"></path></svg></button>
      ${open ? html`<div class="menu" role="listbox" aria-label=${this.label} @keydown=${this._keys}>${this.options.map(([v, text]) => html`
        <button role="option" data-value=${v} aria-selected=${String(v === this.value)} @click=${() => this._pick(v)}><span>${text}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"></path></svg></button>`)}</div>` : nothing}`;
  }

  static styles = css`
    :host{display:block;position:relative;flex:none;max-width:65%}
    *{box-sizing:border-box}
    svg{flex:none;width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
    button{border:0;background:none;font:inherit;font-size:14px;font-weight:500;cursor:pointer;-webkit-tap-highlight-color:transparent}
    .val{display:flex;align-items:center;justify-content:flex-end;gap:5px;max-width:100%;min-height:40px;margin-left:auto;padding:8px 0 8px 10px;color:var(--_muted);border-radius:12px;transition:color .2s}
    .val span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .val:not(:disabled):hover,.val[aria-expanded=true]{color:var(--_text)}
    .val:disabled{opacity:.55;cursor:default}
    .val:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
    .menu{position:absolute;right:0;top:calc(100% + 4px);z-index:6;width:max-content;min-width:200px;max-width:min(300px,calc(100vw - 60px));overflow-y:auto;overscroll-behavior:contain;padding:6px;border-radius:20px;
      color:var(--_text);background:var(--gh-popup-background,var(--card-background-color));border:1px solid var(--_stroke);backdrop-filter:blur(24px) saturate(160%);-webkit-backdrop-filter:blur(24px) saturate(160%);
      box-shadow:0 16px 40px rgba(0,0,0,.28);transform-origin:top right;animation:menu .16s ease-out}
    .menu.up{top:auto;bottom:calc(100% + 4px);transform-origin:bottom right}
    @keyframes menu{from{opacity:0;transform:scale(.96)}}
    .menu button{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;color:inherit;padding:10px 12px;border-radius:14px;text-align:start}
    .menu button span{flex:1}
    .menu button:hover,.menu button:focus-visible{background:var(--_chip);outline:none}
    .menu svg{color:var(--_accent);stroke-width:2.2;visibility:hidden}.menu [aria-selected=true] svg{visibility:visible}
    @media (prefers-reduced-motion:reduce){.menu{animation:none}.val{transition:none}}
  `;
}
if (!customElements.get('glasshaus-choice')) customElements.define('glasshaus-choice', GlasshausChoice);
