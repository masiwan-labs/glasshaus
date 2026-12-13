import { GlassBase } from '../../socle/base.ts';
import { countMatching, defaultIcon, domainOf, esc, icon, isActive, num, stateLabel } from '../../socle/outils.ts';
/* ------------------------------------------------------------------ */
/* 2. Pastilles d'état                                                 */
/* ------------------------------------------------------------------ */
export const COUNT_SUFFIX = {
  light: ['allumée', 'allumées', 'Tout éteint'], switch: ['allumé', 'allumés', 'Tout éteint'], person: ['à la maison', 'à la maison', 'Personne'],
  media_player: ['en lecture', 'en lecture', 'Rien en cours'], lock: ['ouverte', 'ouvertes', 'Tout verrouillé'],
  cover: ['ouvert', 'ouverts', 'Tout fermé'], binary_sensor: ['actif', 'actifs', 'Rien à signaler'], fan: ['en marche', 'en marche', 'Tout arrêté'],
  climate: ['actif', 'actifs', 'Tout éteint'],
};
export const COUNT_ICON = {
  light: 'mdi:lightbulb-group', person: 'mdi:account-group', media_player: 'mdi:music', lock: 'mdi:lock', cover: 'mdi:window-shutter',
  switch: 'mdi:power-plug', binary_sensor: 'mdi:shield-home', fan: 'mdi:fan', climate: 'mdi:thermostat',
};
export const COUNT_NAME = {
  light: 'Lumières', person: 'Présence', media_player: 'Média', lock: 'Serrures', cover: 'Volets', switch: 'Prises',
  binary_sensor: 'Sécurité', fan: 'Ventilation', climate: 'Climat',
};

export class GlassChipsCard extends GlassBase {
  static getStubConfig() { return { chips: [{ domain: 'light' }, { domain: 'person' }] }; }
  validate(c) { if (!Array.isArray(c.chips)) throw new Error('"chips" doit être une liste'); }
  watched() {
    return this._config.chips.flatMap((c) => (c.entity ? [c.entity] : c.temperature ? [].concat(c.temperature) : countMatching(this._hass, c).ids));
  }
  css() {
    return `.wrap{display:flex;flex-wrap:${this._config.scroll ? 'nowrap' : 'wrap'};gap:8px;${this._config.scroll ? 'overflow-x:auto;scrollbar-width:none;padding:2px' : ''}}
    .card.pill{padding:7px 14px 7px 7px;flex:none}.pill .ic{width:30px;height:30px}.pill .ic ha-icon{--mdc-icon-size:16px}
    .n{font-size:12px;font-weight:700;line-height:1.3;white-space:nowrap}.v{font-size:11px;line-height:1.3;white-space:nowrap}`;
  }
  chip(c, i) {
    let name; let value; let ic; let on = false;
    if (c.entity) {
      const st = this.st(c.entity);
      name = c.name || (st && st.attributes.friendly_name) || c.entity;
      value = stateLabel(this._hass, st);
      ic = c.icon || defaultIcon(st);
      on = isActive(st) && domainOf(c.entity) === 'light';
    } else if (c.temperature) {
      const vals = [].concat(c.temperature).map((id) => Number(this.st(id) && this.st(id).state)).filter(Number.isFinite);
      name = c.name || 'Climat';
      ic = c.icon || 'mdi:thermometer';
      if (!vals.length) value = '—';
      else {
        const lo = Math.min(...vals); const hi = Math.max(...vals);
        value = lo === hi ? `${num(lo, 1)}°` : `${num(lo, 0)}–${num(hi, 0)}°`;
      }
    } else {
      const { n } = countMatching(this._hass, c);
      const suf = COUNT_SUFFIX[c.domain] || ['actif', 'actifs', 'Aucun'];
      name = c.name || COUNT_NAME[c.domain] || c.domain;
      value = n === 0 ? (c.none_label || suf[2]) : `${n} ${n > 1 ? suf[1] : suf[0]}`;
      ic = c.icon || COUNT_ICON[c.domain] || 'mdi:circle-outline';
      on = n > 0 && c.domain === 'light';
    }
    return `<div class="card pill press" data-i="${i}" tabindex="0" role="button">
      <div class="ic ${on ? 'on' : ''}">${icon(ic)}</div><div><div class="n">${esc(name)}</div><div class="v m">${esc(value)}</div></div></div>`;
  }
  template() { return `<div class="wrap">${this._config.chips.map((c, i) => this.chip(c, i)).join('')}</div>`; }
  bind() {
    this.shadowRoot.querySelectorAll<HTMLElement>('.pill').forEach((el) => {
      const c = this._config.chips[Number(el.dataset.i)];
      const ent = c.entity || (c.temperature ? [].concat(c.temperature)[0] : undefined);
      this.press(el, ent, c.tap_action, c.hold_action, { action: ent ? 'more-info' : 'none' });
    });
  }
  getCardSize() { return 1; }
}

