import { GlassBase } from '../../core/base.ts';
import { html } from 'lit';
import { countMatching, defaultIcon, domainOf, icon, isActive, num, stateLabel } from '../../core/utils.ts';
import { t } from '../../core/i18n.ts';
/* ------------------------------------------------------------------ */
/* 2. Status chips                                                     */
/* ------------------------------------------------------------------ */
/* Counter text per domain: [one, many, none]; t() translates them (French agrees in gender and number) */
export const COUNT_TEXT = {
  light: ['light:one|{n} on', 'light:many|{n} on', 'All off'], switch: ['switch:one|{n} on', 'switch:many|{n} on', 'All off'],
  person: ['{n} home', '{n} home', 'Nobody'], media_player: ['{n} playing', '{n} playing', 'Nothing playing'],
  lock: ['lock:one|{n} open', 'lock:many|{n} open', 'All locked'], cover: ['cover:one|{n} open', 'cover:many|{n} open', 'All closed'],
  binary_sensor: ['sensor:one|{n} active', 'sensor:many|{n} active', 'All quiet'], fan: ['{n} running', '{n} running', 'All stopped'],
  climate: ['sensor:one|{n} active', 'sensor:many|{n} active', 'All off'],
};
export const COUNT_ICON = {
  light: 'mdi:lightbulb-group', person: 'mdi:account-group', media_player: 'mdi:music', lock: 'mdi:lock', cover: 'mdi:window-shutter',
  switch: 'mdi:power-plug', binary_sensor: 'mdi:shield-home', fan: 'mdi:fan', climate: 'mdi:thermostat',
};
export const COUNT_NAME = {
  light: 'Lights', person: 'Presence', media_player: 'Media', lock: 'Locks', cover: 'Shutters', switch: 'Outlets',
  binary_sensor: 'Security', fan: 'Ventilation', climate: 'Climate',
};

export class GlassChipsCard extends GlassBase {
  static getStubConfig() { return { chips: [{ domain: 'light' }, { domain: 'person' }] }; }
  validate(c) { if (!Array.isArray(c.chips)) throw new Error(t('"{option}" must be a list', { option: 'chips' })); }
  watched() {
    return this._config.chips.flatMap((c) => (c.entity ? [c.entity] : c.temperature ? [].concat(c.temperature) : countMatching(this._hass, c).ids));
  }
  css() {
    return `.wrap{display:flex;flex-wrap:${this._config.scroll ? 'nowrap' : 'wrap'};gap:8px;${this._config.scroll ? 'overflow-x:auto;scrollbar-width:none;padding:2px' : ''}}
    .card.pill{padding:7px 14px 7px 7px;${this._config.scroll ? 'flex:none' : 'flex:1 1 0;min-width:max-content'}}.pill .ic{width:30px;height:30px}.pill .ic ha-icon{--mdc-icon-size:16px}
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
      name = c.name || t('Climate');
      ic = c.icon || 'mdi:thermometer';
      if (!vals.length) value = '—';
      else {
        const lo = Math.min(...vals); const hi = Math.max(...vals);
        value = lo === hi ? `${num(lo, 1)}°` : `${num(lo, 0)}–${num(hi, 0)}°`;
      }
    } else {
      const { n } = countMatching(this._hass, c);
      const text = COUNT_TEXT[c.domain] || ['sensor:one|{n} active', 'sensor:many|{n} active', 'None'];
      name = c.name || (COUNT_NAME[c.domain] ? t(COUNT_NAME[c.domain]) : c.domain);
      value = n === 0 ? (c.none_label || t(text[2])) : t(n > 1 ? text[1] : text[0], { n });
      ic = c.icon || COUNT_ICON[c.domain] || 'mdi:circle-outline';
      on = n > 0 && c.domain === 'light';
    }
    const ent = c.entity || (c.temperature ? [].concat(c.temperature)[0] : undefined);
    return html`<div class="card pill press" data-i=${i} tabindex="0" role="button" ${this.press(ent, c.tap_action, c.hold_action, { action: ent ? 'more-info' : 'none' })}>
      <div class="ic ${on ? 'on' : ''}">${icon(ic)}</div><div><div class="n">${name}</div><div class="v m">${value}</div></div></div>`;
  }
  template() { return html`<div class="wrap">${this._config.chips.map((c, i) => this.chip(c, i))}</div>`; }
  getCardSize() { return 1; }
}

