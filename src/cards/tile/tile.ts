import { GlassBase } from '../../socle/base.ts';
import { html, type TemplateResult } from 'lit';
import { live } from 'lit/directives/live.js';
import { arret } from '../../socle/lit.ts';
import { DOMAIN_FR, HVAC_ACTION_FR, STATE_FR, domainOf, entIcon, icon, isActive, num, stateLabel } from '../../socle/outils.ts';
/* ------------------------------------------------------------------ */
/* 5. Tuile (lumière, serrure, thermostat, volet, capteur…)            */
/* ------------------------------------------------------------------ */
export class GlassTileCard extends GlassBase {
  declare _drag: any;
  declare _pending: any;
  static get colonnes() { return 6; }
  static getStubConfig(hass) { return { entity: Object.keys(hass.states).find((id) => id.startsWith('light.')) || 'light.salon' }; }
  validate(c) { if (!c.entity) throw new Error('"entity" est requis'); }
  watched() { return [this._config.entity]; }
  css() {
    return `.card{height:${this._config.height || 150}px;padding:14px;display:flex;flex-direction:column;justify-content:space-between}
    .z{position:relative}.big{font-size:24px;font-weight:800;margin-top:2px;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .big.xl{font-size:30px}.row{display:flex;justify-content:space-between;align-items:flex-start}
    .img{position:absolute;right:8px;bottom:8px;max-width:46%;max-height:62%;object-fit:contain;pointer-events:none;filter:drop-shadow(0 8px 14px rgba(0,0,0,.35))}
    .step{display:flex;gap:6px}.step .rb{width:36px;height:36px}.step ha-icon{--mdc-icon-size:18px}
    .card.sl{touch-action:pan-y}.card.sliding .fill{transition:none}
    .hint{position:absolute;left:14px;right:14px;bottom:8px;height:3px;border-radius:2px;background:var(--_chip);opacity:0;transition:opacity .2s}
    .card.sliding .hint{opacity:1}`;
  }
  look(st) {
    const d = domainOf(st.entity_id);
    const a = st.attributes;
    const s = st.state;
    if (d === 'light') return s === 'on' ? { fill: a.brightness != null ? Math.max(8, Math.round(a.brightness / 2.55)) : 100, bg: 'var(--_warm)', ic: 'on' } : {};
    if (d === 'lock') return s === 'locked' ? { fill: 100, bg: 'var(--_ok)', ic: 'ok' } : s === 'unavailable' ? {} : { fill: 100, bg: 'var(--_heat)', ic: 'heat' };
    if (d === 'climate') {
      const act = a.hvac_action;
      if (act === 'heating' || (s === 'heat' && !act)) return { fill: 60, bg: 'var(--_heat)', ic: 'heat' };
      if (act === 'cooling' || (s === 'cool' && !act)) return { fill: 60, bg: 'var(--_cool)', ic: 'cool' };
      return s !== 'off' ? { fill: 0, ic: s === 'cool' ? 'cool' : 'heat' } : {};
    }
    if (d === 'cover') return s === 'open' || s === 'opening' ? { fill: a.current_position != null ? a.current_position : 100, bg: 'var(--_cool)', ic: 'cool' } : {};
    if (d === 'binary_sensor') return s === 'on' ? { fill: 100, bg: 'var(--_heat)', ic: 'heat' } : {};
    if (d === 'media_player') return s === 'playing' ? { fill: 100, bg: 'var(--_cool)', ic: 'cool' } : {};
    if (['switch', 'fan', 'input_boolean', 'vacuum'].includes(d)) return isActive(st) ? { fill: 100, bg: 'var(--_warm)', ic: 'on' } : {};
    return {};
  }
  slideInfo(st): Glisse | null {
    if (!st || this._config.slider === false || ['unavailable', 'unknown'].includes(st.state)) return null;
    const d = domainOf(st.entity_id); const a = st.attributes;
    if (d === 'light') {
      const modes = a.supported_color_modes || [];
      if (!(a.brightness != null || modes.some((m) => m !== 'onoff'))) return null;
      return { v: st.state === 'on' ? Math.round((a.brightness ?? 255) / 2.55) : 0, bg: 'var(--_warm)', label: (v) => (v <= 0 ? 'Éteinte' : `${Math.round(v)} %`),
        commit: (v) => (v <= 0 ? this._hass.callService('light', 'turn_off', { entity_id: st.entity_id }) : this._hass.callService('light', 'turn_on', { entity_id: st.entity_id, brightness_pct: Math.max(1, Math.round(v)) })) };
    }
    if (d === 'cover' && a.current_position != null) {
      return { v: a.current_position, bg: 'var(--_cool)', label: (v) => (v <= 0 ? 'Fermé' : v >= 100 ? 'Ouvert' : `Ouvert ${Math.round(v)} %`),
        commit: (v) => this._hass.callService('cover', 'set_cover_position', { entity_id: st.entity_id, position: Math.round(v) }) };
    }
    if (d === 'fan' && a.percentage != null) {
      return { v: st.state === 'on' ? a.percentage : 0, bg: 'var(--_warm)', label: (v) => (v <= 0 ? 'Éteint' : `${Math.round(v)} %`),
        commit: (v) => this._hass.callService('fan', 'set_percentage', { entity_id: st.entity_id, percentage: Math.round(v) }) };
    }
    if (d === 'media_player' && a.volume_level != null && st.state !== 'off') {
      return { v: Math.round(a.volume_level * 100), bg: 'var(--_cool)', vol: true, label: (v) => `Volume ${Math.round(v)} %`,
        commit: (v) => this._hass.callService('media_player', 'volume_set', { entity_id: st.entity_id, volume_level: Math.round(v) / 100 }) };
    }
    return null;
  }
  template() {
    const c = this._config;
    const st = this.st(c.entity);
    if (!st) return html`<div class="card"><div class="lbl m">Introuvable</div><div class="name">${c.entity}</div></div>`;
    const d = domainOf(c.entity);
    const a = st.attributes;
    const lk = this.look(st);
    let label = c.label || (d === 'switch' && a.device_class === 'outlet' ? 'Prise' : DOMAIN_FR[d]) || '';
    let big = stateLabel(this._hass, st);
    let xl = false;
    let extra: TemplateResult | string = '';
    if (d === 'climate') {
      const act = HVAC_ACTION_FR[a.hvac_action] || STATE_FR[st.state] || '';
      label = c.label || [act, a.current_temperature != null ? `actuel ${num(a.current_temperature, 1)}°` : ''].filter(Boolean).join(' · ');
      big = st.state === 'off' ? 'Éteint' : a.temperature != null ? `${num(a.temperature, 1)}°` : STATE_FR[st.state] || st.state;
      xl = st.state !== 'off';
      if (st.state !== 'off' && a.temperature != null && c.controls !== false) {
        const consigne = (sens: number) => () => {
          const step = st.attributes.target_temp_step || c.step || 0.5;
          const t = Number(st.attributes.temperature) + sens * step;
          this._hass.callService('climate', 'set_temperature', { entity_id: c.entity, temperature: Math.round(t * 10) / 10 });
        };
        extra = html`<div class="step"><button class="rb" id="dn" aria-label="Baisser" ${arret()} @click=${consigne(-1)}>${icon('mdi:minus')}</button><button class="rb" id="up" aria-label="Monter" ${arret()} @click=${consigne(1)}>${icon('mdi:plus')}</button></div>`;
      }
    }
    if (d === 'light' && st.state === 'on' && a.brightness == null) big = 'Allumée';
    const sl = this.slideInfo(st);
    const showFill = (sl && !sl.vol) || (lk.fill != null && lk.bg);
    const fw = sl && !sl.vol ? sl.v : lk.fill != null && lk.bg ? lk.fill : 0;
    const f = showFill ? this.fillW('t', fw) : null;
    const fill = f ? html`<div class="fill" style="width:${f.from}%;background:${lk.bg || sl.bg}" data-w="${f.w}%"></div>` : '';
    return html`<div class="card press ${sl ? 'sl' : ''}" tabindex="0" role="button" aria-label=${c.name || a.friendly_name}
      ${this.appui(c.entity, c.tap_action, c.hold_action)} @pointerdown=${sl ? (e: PointerEvent) => this.glisseDebut(e, sl) : null}
      @pointermove=${sl ? (e: PointerEvent) => this.glisse(e, sl) : null} @pointerup=${sl ? () => this.glisseFin(sl) : null} @pointercancel=${sl ? () => this.glisseFin(sl) : null}
      >${fill}${sl ? html`<div class="hint"><div class="fill" style="border-radius:2px;background:var(--_text)"></div></div>` : ''}
      ${c.image ? html`<img class="img" src=${c.image} alt="">` : ''}
      <div class="z row"><div class="ic ${lk.ic || ''}${this.anim(c.entity)}">${entIcon(st, c.icon)}</div>${extra}</div>
      <div class="z"><div class="lbl m">${label}</div><div class="name">${c.name || a.friendly_name || c.entity}</div>
      <div class="big ${xl ? 'xl' : ''}" .textContent=${live(big)}></div></div></div>`;
  }

  /* Glisser le doigt sur la tuile règle la luminosité, la position, la vitesse ou le volume */
  declare _g: { x0: number; y0: number; v0: number; cur: number | null; down: boolean };
  glisseDebut(e: PointerEvent, sl: Glisse) { this._g = { down: true, x0: e.clientX, y0: e.clientY, v0: sl.v, cur: null }; }
  glisse(e: PointerEvent, sl: Glisse) {
    const g = this._g;
    if (!g || !g.down) return;
    /* Bouton déjà relâché (le relâchement est tombé sur le panneau ouvert par un appui long) :
       sinon, le simple survol de la tuile à la souris continuait de régler la valeur */
    if (e.pointerType === 'mouse' && e.buttons === 0) { g.down = false; return; }
    const card = e.currentTarget as HTMLElement;
    const dx = e.clientX - g.x0; const dy = e.clientY - g.y0;
    if (g.cur == null) {
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy)) return;
      card._slid = true; if (card._cancelHold) card._cancelHold();
      this._drag = true; card.classList.add('sliding');
      try { card.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    }
    const w = card.getBoundingClientRect().width;
    g.cur = Math.max(0, Math.min(100, g.v0 + (dx / w) * 100));
    const fill = card.querySelector<HTMLElement>(':scope > .fill');
    const hint = card.querySelector<HTMLElement>('.hint .fill');
    const big = card.querySelector<HTMLElement>('.big');
    if (fill && !sl.vol) fill.style.width = `${g.cur}%`;
    if (hint) hint.style.width = `${g.cur}%`;
    if (big) big.textContent = sl.label(g.cur);
  }
  glisseFin(sl: Glisse) {
    const g = this._g;
    if (!g) return;
    g.down = false;
    if (g.cur == null) return;
    const v = g.cur; g.cur = null;
    this.shadowRoot.querySelector<HTMLElement>('.card')?.classList.remove('sliding');
    this._drag = false; sl.commit(v);
    this.finGlisse();
  }
}

/** Ce qu'un glissé règle sur la tuile */
interface Glisse { v: number; bg: string; vol?: boolean; label: (v: number) => string; commit: (v: number) => unknown }
