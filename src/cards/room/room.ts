import { GlassBase } from '../../socle/base.ts';
import { entIcon, esc, icon, isActive, num, stateLabel } from '../../socle/outils.ts';
/* ------------------------------------------------------------------ */
/* 6. Pièce                                                            */
/* ------------------------------------------------------------------ */
export class GlassRoomCard extends GlassBase {
  static get colonnes() { return 6; }
  static getStubConfig() { return { name: 'Salon', icon: 'mdi:sofa-outline', buttons: [] }; }
  validate(c) { if (!c.name) throw new Error('"name" est requis'); }
  watched() {
    const c = this._config;
    return [c.temperature, c.humidity, c.active_entity, ...[].concat(c.info || []), ...(c.buttons || []).map((b) => (typeof b === 'string' ? b : b.entity))].filter(Boolean);
  }
  css() {
    return `.card{padding:14px;display:flex;flex-direction:column;gap:16px;height:100%;justify-content:space-between}
    .hd{display:flex;gap:10px;align-items:center;position:relative}.hd>div:last-child{min-width:0}
    .btns{display:flex;gap:6px;position:relative}
    .btns .rb{width:auto;height:auto;flex:0 1 var(--gc-room-button,44px);aspect-ratio:1;min-width:30px}
    .tint{position:absolute;inset:0;background:var(--_ok);pointer-events:none}`;
  }
  template() {
    const c = this._config;
    const parts = [];
    const t = this.st(c.temperature); const h = this.st(c.humidity);
    if (t) parts.push(`${num(t.state, 1)}°`);
    if (h) parts.push(`${num(h.state, 0)} %`);
    [].concat(c.info || []).forEach((id) => { const s = this.st(id); if (s) parts.push(stateLabel(this._hass, s)); });
    const active = c.active_entity && isActive(this.st(c.active_entity));
    const btns = (c.buttons || []).map((b, i) => {
      const cfg = typeof b === 'string' ? { entity: b } : b;
      const st = this.st(cfg.entity);
      const on = isActive(st);
      return `<button class="rb ${on ? 'on' : ''}${this.anim(cfg.entity)}" data-i="${i}" aria-label="${esc(cfg.name || (st && st.attributes.friendly_name) || cfg.entity)}" aria-pressed="${on}">${entIcon(st, cfg.icon, 20)}</button>`;
    }).join('');
    return `<div class="card">${active ? '<div class="tint"></div>' : ''}
      <div class="hd press" tabindex="0" role="button"><div class="ic">${icon(c.icon || 'mdi:home-outline')}</div>
        <div><div class="name">${esc(c.name)}</div><div class="lbl m">${esc(parts.join(' · ') || ' ')}</div></div></div>
      ${btns ? `<div class="btns">${btns}</div>` : ''}</div>`;
  }
  bind() {
    const c = this._config;
    const hd = this.shadowRoot.querySelector<HTMLElement>('.hd');
    const def = c.navigation_path ? { action: 'navigate', navigation_path: c.navigation_path } : { action: 'more-info', entity: c.temperature };
    this.press(hd, c.temperature, c.tap_action || def, c.hold_action);
    this.shadowRoot.querySelectorAll<HTMLElement>('.rb').forEach((el) => {
      const b = c.buttons[Number(el.dataset.i)];
      const cfg = typeof b === 'string' ? { entity: b } : b;
      this.press(el, cfg.entity, cfg.tap_action, cfg.hold_action);
    });
  }
}

