import { GlassBase } from '../../core/base.ts';
import { html } from 'lit';
import { countMatching, defaultIcon, domainOf, icon, isActive, num, stateIcon, stateLabel } from '../../core/utils.ts';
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

/** What a chip says: its name, its value, its icon, and the entities behind it */
export const chipParts = (host: GlassBase, c) => {
  let name; let value; let ic; let on = false; let st; let short; let ids: string[] = [];
  if (c.entity) {
    st = host.st(c.entity);
    name = c.name || (st && st.attributes.friendly_name) || c.entity;
    value = short = stateLabel(host._hass, st);
    ids = [c.entity];
    ic = c.icon || defaultIcon(st);
    on = isActive(st) && domainOf(c.entity) === 'light';
  } else if (c.temperature) {
    ids = [].concat(c.temperature);
    const vals = [].concat(c.temperature).map((id) => Number(host.st(id) && host.st(id).state)).filter(Number.isFinite);
    name = c.name || t('Climate');
    ic = c.icon || 'mdi:thermometer';
    if (!vals.length) value = '—';
    else {
      const lo = Math.min(...vals); const hi = Math.max(...vals);
      value = lo === hi ? `${num(lo, 1)}°` : `${num(lo, 0)}–${num(hi, 0)}°`;
    }
  } else {
    const all = countMatching(host._hass, c), { n } = all;
    ids = all.matching; short = String(n);
    const text = COUNT_TEXT[c.domain] || ['sensor:one|{n} active', 'sensor:many|{n} active', 'None'];
    name = c.name || (COUNT_NAME[c.domain] ? t(COUNT_NAME[c.domain]) : c.domain);
    value = n === 0 ? (c.none_label || t(text[2])) : t(n > 1 ? text[1] : text[0], { n });
    ic = c.icon || COUNT_ICON[c.domain] || 'mdi:circle-outline';
    on = n > 0 && c.domain === 'light';
  }
  return { name, value, short: short ?? value, ic, on, st, ids };
};

/** A button: an icon, a name if it has one, and what a tap does */
export const isButton = (c): boolean => !c.entity && !c.temperature && !c.domain && !!c.tap_action;

const chip = (host: GlassBase, c, i: number) => {
  if (isButton(c)) {
    return html`<div class="card pill press ${c.name ? '' : 'solo'}" data-i=${i} tabindex="0" role="button" aria-label=${c.name || t('Button')} ${host.press(undefined, c.tap_action, c.hold_action || { action: 'none' })}>
      <div class="ic">${icon(c.icon || 'mdi:gesture-tap')}</div>${c.name ? html`<div class="n">${c.name}</div>` : ''}</div>`;
  }
  const { name, value, ic, on, st } = chipParts(host, c);
  const ent = c.entity || (c.temperature ? [].concat(c.temperature)[0] : undefined);
  return html`<div class="card pill press" data-i=${i} tabindex="0" role="button" ${host.press(ent, c.tap_action, c.hold_action, { action: ent ? 'more-info' : 'none' })}>
    <div class="ic ${on ? 'on' : ''}">${stateIcon(st, ic)}</div><div><div class="n">${name}</div><div class="v m">${value}</div></div></div>`;
};

/* The row of chips: this card, and the header that carries its own */
export const chipIds = (hass, chips): string[] => (chips || []).flatMap((c) => (c.entity ? [c.entity] : c.temperature ? [].concat(c.temperature) : countMatching(hass, c).ids));
export const chipsCss = (scroll?: boolean) => `.wrap{display:flex;flex-wrap:${scroll ? 'nowrap' : 'wrap'};gap:8px;${scroll ? 'overflow-x:auto;scrollbar-width:none;padding:2px' : ''}}
    .card.pill{padding:calc(7px * var(--ghs-pad, 1)) 14px calc(7px * var(--ghs-pad, 1)) 7px;${scroll ? 'flex:none' : 'flex:1 1 0;min-width:max-content'}}.card.pill.solo{flex:none;min-width:0;padding:7px}.pill .ic{width:30px;height:30px}.pill .ic ha-icon{--mdc-icon-size:16px}
    .n{font-size:12px;font-weight:700;line-height:1.3;white-space:nowrap}.v{font-size:11px;line-height:1.3;white-space:nowrap}`;
export const chipsRow = (host: GlassBase, chips) => html`<div class="wrap">${chips.map((c, i) => chip(host, c, i))}</div>`;

export class GlassChipsCard extends GlassBase {
  static getStubConfig() { return { chips: [{ domain: 'light' }, { domain: 'person' }] }; }
  validate(c) { if (!Array.isArray(c.chips)) throw new Error(t('"{option}" must be a list', { option: 'chips' })); }
  shows() { return false; }
  watched() { return chipIds(this._hass, this._config.chips); }
  css() { return chipsCss(this._config.scroll); }
  template() { return chipsRow(this, this._config.chips); }
  getCardSize() { return 1; }
}

