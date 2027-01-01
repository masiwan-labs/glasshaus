import { html } from 'lit';
import { icon, isActive, stateLabel } from '../core/utils.ts';
import { pct, t } from '../core/i18n.ts';
import { canDo, vacuumBattery, vacuumParts, wearsOf, type WearPart } from '../core/vacuum.ts';
import { ROBOT_CSS, robot } from '../cards/vacuum/drawing.ts';
import { since } from './history.ts';
import { choice, type Draw } from './parts.ts';
/* ------------------------------------------------------------------ */
/* Robot vacuum: suction, mop, last run and wear, if the robot gives it */
/* ------------------------------------------------------------------ */
const WEAR_NAMES: Record<WearPart, string> = { filter: 'Filter', main_brush: 'Main brush', side_brush: 'Side brush', mop: 'Mop', dust_bag: 'Dust bag', sensors: 'Sensors', strainer: 'Dock strainer', dock_brush: 'Dock brush' };
const words = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' ');

export const vacuumWindow: Draw = (p, st) => {
  const h = p._hass, parts = vacuumParts(h, st.entity_id), off = st.state === 'unavailable', battery = vacuumBattery(h, st.entity_id);
  const pick = (title: string, list: string[], now: string | undefined, text: (v: string) => string | undefined, send: (v: string) => void) => (list.length > 1
    ? choice(title, list.map((v) => ({ key: v, text: words(text(v) || v), on: v === now, off })), 'choice', send) : '');
  const select = (title: string, id?: string) => {
    const s = h.states[id || ''];
    return s && s.state !== 'unavailable' ? pick(title, s.attributes.options || [], s.state, (v) => h.formatEntityState?.(s, v), (v) => { h.callService('select', 'select_option', { entity_id: id, option: v }); }) : '';
  };
  const speeds: string[] = canDo(st, 'suction') ? st.attributes.fan_speed_list || [] : [], last = since(h.states[parts.lastClean || '']?.state || ''), wears = wearsOf(h, parts);
  const button = (service: string, text: string, name: string, main = false) => html`<button class="pb ${main ? 'pri' : ''}" data-svc=${service} ?disabled=${off} @click=${() => p.call('vacuum', service)}>${icon(name)}${text}</button>`;
  const on = isActive(st);
  return {
    sub: [stateLabel(h, st), battery !== undefined ? t('battery {value}', { value: pct(Math.round(battery)) }) : ''].filter(Boolean).join(' · '),
    body: html`<div class="bot">${robot(battery, on, st.state === 'error')}</div>
      <div class="duo trio">${on ? button('pause', t('Pause'), 'mdi:pause', true) : button('start', t('Start'), 'mdi:play', true)}${button('return_to_base', t('Return to dock'), 'mdi:home-import-outline')}</div>
      ${pick(t('Suction'), speeds, st.attributes.fan_speed, (v) => h.formatEntityAttributeValue?.(st, 'fan_speed', v), (v) => p.call('vacuum', 'set_fan_speed', { fan_speed: v }))}
      ${select(t('Mopping'), parts.mopMode)}${select(t('Water'), parts.water)}
      ${last || wears.length ? html`<h4>${t('Care')}</h4>${last ? html`<div class="li"><span class="n">${t('Last clean')}</span><span class="m">${last}</span></div>` : ''}
        ${wears.map((w) => html`<div class="li"><span class="n">${t(WEAR_NAMES[w.part])}</span><span class="m" style=${w.due ? 'color:var(--_heatI);font-weight:700' : ''}>${w.due ? t('care|Due') : w.percent !== undefined ? pct(w.percent) : t('{n} h left', { n: w.hours! })}</span></div>`)}` : ''}`,
  };
};
export const VACUUM_CSS = `${ROBOT_CSS}
    .bot:not(g){width:190px;height:190px;margin:4px auto 20px}`;
