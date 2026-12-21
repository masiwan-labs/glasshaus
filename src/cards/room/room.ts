import { GlassBase } from '../../core/base.ts';
import { html } from 'lit';
import { entIcon, icon, isActive, num, stateLabel } from '../../core/utils.ts';
import { pct, t } from '../../core/i18n.ts';
/* ------------------------------------------------------------------ */
/* 6. Room                                                             */
/* ------------------------------------------------------------------ */
export class GlassRoomCard extends GlassBase {
  static get columnCount() { return 6; }
  static getStubConfig() { return { name: t('Living room'), icon: 'mdi:sofa-outline', buttons: [] }; }
  validate(c) { if (!c.name) throw new Error(t('"{option}" is required', { option: 'name' })); }
  watched() {
    const c = this._config;
    return [c.temperature, c.humidity, c.active_entity, ...[].concat(c.info || []), ...(c.buttons || []).map((b) => (typeof b === 'string' ? b : b.entity))].filter(Boolean);
  }
  css() {
    return `.card{padding:calc(14px * var(--ghs-pad, 1));display:flex;flex-direction:column;gap:16px;height:100%;min-height:150px;justify-content:space-between}
    .hd{display:flex;gap:10px;align-items:center;position:relative}.hd>div:last-child{min-width:0}
    .btns{display:flex;gap:6px;position:relative}
    .btns .rb{width:auto;height:auto;flex:0 1 var(--gh-room-button,44px);aspect-ratio:1;min-width:30px}
    .tint{position:absolute;inset:0;background:var(--_ok);pointer-events:none}`;
  }
  template() {
    const c = this._config;
    const parts = [];
    const t = this.st(c.temperature); const h = this.st(c.humidity);
    if (t) parts.push(`${num(t.state, 1)}°`);
    if (h) parts.push(pct(num(h.state, 0)));
    [].concat(c.info || []).forEach((id) => { const s = this.st(id); if (s) parts.push(stateLabel(this._hass, s)); });
    const active = c.active_entity && isActive(this.st(c.active_entity));
    const btns = (c.buttons || []).map((b) => {
      const cfg = typeof b === 'string' ? { entity: b } : b;
      const st = this.st(cfg.entity);
      const on = isActive(st);
      return html`<button class="rb ${on ? 'on' : ''}${this.anim(cfg.entity)}" aria-label=${cfg.name || (st && st.attributes.friendly_name) || cfg.entity} aria-pressed=${String(on)} ${this.press(cfg.entity, cfg.tap_action, cfg.hold_action)}>${entIcon(st, cfg.icon, 20)}</button>`;
    });
    const def = c.navigation_path ? { action: 'navigate', navigation_path: c.navigation_path } : { action: 'more-info', entity: c.temperature };
    return html`<div class="card">${active ? html`<div class="tint"></div>` : ''}
      <div class="hd press" tabindex="0" role="button" ${this.press(c.temperature, c.tap_action || def, c.hold_action)}><div class="ic">${icon(c.icon || 'mdi:home-outline')}</div>
        <div><div class="name">${c.name}</div><div class="lbl m">${parts.join(' · ') || ' '}</div></div></div>
      ${btns.length ? html`<div class="btns">${btns}</div>` : ''}</div>`;
  }
}
