import { GlassBase } from '../../core/base.ts';
import { html } from 'lit';
import { entIcon, icon, isActive, num, stateLabel } from '../../core/utils.ts';
import { pct, t } from '../../core/i18n.ts';
import { find, inArea } from '../../core/editor.ts';
import { domainOf } from '../../core/domain.ts';
import type { Hass } from '../../types.ts';
import { glowOf } from '../../core/light-color.ts';
/* ------------------------------------------------------------------ */
/* 6. Room                                                             */
/* ------------------------------------------------------------------ */
/* The glass takes the colour of the room's lights that are on: one soft pool of light per colour (three at most),
   as strong as the lights are bright. A room that follows lights shows presence as a small dot on the icon: a tint would pass for a light. */
const POOLS = 3;
export class GlassRoomCard extends GlassBase {
  /** Last colour of each pool of light */
  declare _pools: string[] | undefined;
  declare _areaLights: { entities: Hass['entities']; area: string; ids: string[] } | undefined;
  static get columnCount() { return 6; }
  static getStubConfig() { return { name: t('Living room'), icon: 'mdi:sofa-outline', buttons: [] }; }
  validate(c) { if (!c.name) throw new Error(t('"{option}" is required', { option: 'name' })); }
  /* Lights whose colour shows on the glass: those listed, otherwise the buttons' and the area's */
  lights(): string[] {
    const c = this._config;
    if (c.light_glow === false) return [];
    if (c.lights && c.lights.length) return c.lights;
    const own = (c.buttons || []).map((b) => (typeof b === 'string' ? b : b.entity)).filter((id) => id && domainOf(id) === 'light');
    if (!c.area || !this._hass) return own;
    /* The area's lights are looked up again only when Home Assistant's registry or the area changes */
    const k = this._areaLights;
    if (!k || k.entities !== this._hass.entities || k.area !== c.area) {
      this._areaLights = { entities: this._hass.entities, area: c.area, ids: find(this._hass, (id) => domainOf(id) === 'light' && inArea(this._hass, c.area)(id)) };
    }
    return [...own, ...this._areaLights!.ids];
  }
  watched() {
    const c = this._config;
    return [...this.lights(), c.temperature, c.humidity, c.active_entity, ...[].concat(c.info || []), ...(c.buttons || []).map((b) => (typeof b === 'string' ? b : b.entity))].filter(Boolean);
  }
  css() {
    return `.card{padding:calc(14px * var(--ghs-pad, 1));display:flex;flex-direction:column;gap:16px;height:100%;min-height:150px;justify-content:space-between}
    .hd{display:flex;gap:10px;align-items:center;position:relative}.hd>div:last-child{min-width:0}
    .btns{display:flex;gap:6px;position:relative}
    .btns .rb{width:auto;height:auto;flex:0 1 var(--gh-room-button,44px);aspect-ratio:1;min-width:30px}
    .tint{position:absolute;inset:0;background:var(--_ok);pointer-events:none}
    .glow{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .8s ease,background-color .8s ease}
    .glow.g0{mask-image:radial-gradient(130% 120% at 0% 0%,#000,rgba(0,0,0,.3) 85%);-webkit-mask-image:radial-gradient(130% 120% at 0% 0%,#000,rgba(0,0,0,.3) 85%)}
    .glow.g1{mask-image:radial-gradient(110% 120% at 100% 100%,#000,transparent 72%);-webkit-mask-image:radial-gradient(110% 120% at 100% 100%,#000,transparent 72%)}
    .glow.g2{mask-image:radial-gradient(90% 100% at 100% 0%,#000,transparent 70%);-webkit-mask-image:radial-gradient(90% 100% at 100% 0%,#000,transparent 70%)}
    .dot{position:absolute;right:0;top:0;width:11px;height:11px;border-radius:50%;background:var(--_okI);box-shadow:0 0 0 2px var(--_glass)}`;
  }
  template() {
    const c = this._config;
    const parts = [];
    const t = this.st(c.temperature); const h = this.st(c.humidity);
    if (t) parts.push(`${num(t.state, 1)}°`);
    if (h) parts.push(pct(num(h.state, 0)));
    [].concat(c.info || []).forEach((id) => { const s = this.st(id); if (s) parts.push(stateLabel(this._hass, s)); });
    const active = c.active_entity && isActive(this.st(c.active_entity));
    const lights = this.lights();
    const glow = glowOf(this._hass, lights, POOLS);
    /* A lamp dimmed to the minimum still shows a little; at full power the text stays readable */
    const pools = Array.from({ length: POOLS }, (_, i) => {
      const g = glow[i];
      if (g) (this._pools = this._pools || [])[i] = `rgb(${g.rgb.join(',')})`;
      /* Going out, a pool keeps its last colour while it fades */
      return html`<div class="glow g${i}" style="background-color:${this._pools?.[i] || 'transparent'};opacity:${g ? Math.round((0.2 + 0.36 * g.level) * 100) / 100 : 0}"></div>`;
    });
    const btns = (c.buttons || []).map((b) => {
      const cfg = typeof b === 'string' ? { entity: b } : b;
      const st = this.st(cfg.entity);
      const on = isActive(st);
      return html`<button class="rb ${on ? 'on' : ''}${this.anim(cfg.entity)}" aria-label=${cfg.name || (st && st.attributes.friendly_name) || cfg.entity} aria-pressed=${String(on)} ${this.press(cfg.entity, cfg.tap_action, cfg.hold_action)}>${entIcon(st, cfg.icon, 20)}</button>`;
    });
    const def = c.navigation_path ? { action: 'navigate', navigation_path: c.navigation_path } : { action: 'more-info', entity: c.temperature };
    return html`<div class="card">${pools}${active && !lights.length ? html`<div class="tint"></div>` : ''}
      <div class="hd press" tabindex="0" role="button" ${this.press(c.temperature, c.tap_action || def, c.hold_action)}><div class="ic">${icon(c.icon || 'mdi:home-outline')}${active && lights.length ? html`<span class="dot"></span>` : ''}</div>
        <div><div class="name">${c.name}</div><div class="lbl m">${parts.join(' · ') || ' '}</div></div></div>
      ${btns.length ? html`<div class="btns">${btns}</div>` : ''}</div>`;
  }
}
