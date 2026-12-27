import { html, type TemplateResult } from 'lit';
import { GlassBase } from '../../core/base.ts';
import { B, E, F, G, LIST, SPAN, T, X, type EditorDef } from '../../core/editor.ts';
import { domainOf, icon, num, runAction } from '../../core/utils.ts';
import { stopEvents } from '../../core/lit.ts';
import { addAirCard, adviceHint, adviceIcon, adviceTitle, AIR, AIR_CLASSES, airRooms, kindOf, LEVEL_NAMES, measureText, outsideAir, removeAirCard, roomAir, valueText, type Advice, type AirLevel, type Measure, type Outside, type RoomAir } from '../../core/air.ts';
import { plural, t } from '../../core/i18n.ts';
import type { CardConfig, Hass } from '../../types.ts';
/* ------------------------------------------------------------------ */
/* Air quality (glasshaus-air-quality-card)                            */
/* ------------------------------------------------------------------ */
/* What to do first (open the window, close it, run the purifier), then the air of each room. Rooms, limits and advice
   come from src/core/air.ts; without a list, the rooms with an air sensor are found by themselves. */

const LEVEL_CLASS = ['good', 'fair', 'poor', 'bad'];

export class GlasshausAirQualityCard extends GlassBase {
  /* Configuration offered when the card is added from Home Assistant: every room found */
  static getStubConfig(): CardConfig { return {}; }

  /* Visual editor */
  static get editor(): EditorDef {
    return {
      presets: [
        { id: 'air-rooms', label: 'One line per room', config: { details: false } },
        { id: 'air-details', label: 'Every measure', config: { details: true } },
      ],
      schema: [T('title'), B('details'),
        LIST('rooms', {
          area: F('Room', { area: {} }),
          name: F('Name', { text: {} }),
          icon: F('Icon', { icon: {} }),
          sensors: F('Sensors (the room\'s if empty)', { entity: { multiple: true, domain: 'sensor', device_class: AIR_CLASSES } }),
          windows: F('Windows (the room\'s if empty)', { entity: { multiple: true, domain: 'binary_sensor' } }),
          purifier: F('Air purifier', { entity: { domain: ['fan', 'switch'] } }),
        }, { label_field: 'name', description_field: 'area' }),
        X('outside_air', 'Air outside', [B('show_outside'), { name: 'outside', selector: { entity: { multiple: true, domain: 'sensor', device_class: AIR_CLASSES } } }, E('weather', 'weather')], 'mdi:tree-outline'), SPAN],
      note: 'Leave the list empty to show every room that has an air sensor. Windows and purifiers are found in the same room; the advice follows them.',
      labels: { rooms: 'Rooms (all if empty)', details: 'Every measure, with its scale', show_outside: 'Show the air outside', outside: 'Outdoor sensors (found automatically if empty)', weather: 'Weather (temperature and humidity outside)' },
    };
  }

  validate(c: CardConfig) {
    if (c.rooms !== undefined && !Array.isArray(c.rooms)) throw new Error(t('"{option}" must be a list', { option: 'rooms' }));
    if (c.outside !== undefined && !Array.isArray(c.outside)) throw new Error(t('"{option}" must be a list', { option: 'outside' }));
    (c.rooms || []).forEach((r) => {
      if (typeof r !== 'string' && !r?.area && !r?.sensors?.length) throw new Error(t('"{option}": "area" or "sensors" is required for each item', { option: 'rooms' }));
      ['sensors', 'windows'].forEach((k) => { if (r?.[k] !== undefined && !Array.isArray(r[k])) throw new Error(t('"{option}" must be a list', { option: k })); });
    });
  }
  connectedCallback() { super.connectedCallback(); addAirCard(this); }
  disconnectedCallback() { super.disconnectedCallback(); removeAirCard(this); }

  /* What the card reads: air sensors, windows, purifiers and humidifiers, the weather. The chosen ones may be of any kind */
  needsRedraw(o: Hass, n: Hass) {
    if (super.needsRedraw(o, n) || o.entities !== n.entities || o.areas !== n.areas) return true;
    if (o.states === n.states) return false;
    const mine = new Set((this._config?.rooms || []).flatMap((r) => [...(r?.sensors || []), ...(r?.windows || []), r?.purifier]));
    return Object.keys(n.states).some((id) => o.states[id] !== n.states[id] && (mine.has(id) || kindOf(n.states[id]) || ['fan', 'switch', 'humidifier', 'weather'].includes(domainOf(id)) || n.states[id].attributes.device_class === 'window'));
  }

  css() {
    return `.card{padding:14px}
    :host{container-type:inline-size}
    .good{--c:var(--_okI);--tint:var(--_ok)}.fair{--c:var(--_onI);--tint:var(--_warm)}.poor{--c:var(--_heatI);--tint:var(--_heat)}.bad{--c:var(--_heatI);--tint:var(--_heat)}
    .hd{display:flex;align-items:baseline;justify-content:space-between;gap:10px;padding:0 2px 12px}.hd .lbl{white-space:nowrap}
    .todo{display:flex;align-items:center;gap:12px;padding:10px 12px;margin-bottom:8px;border-radius:calc(var(--_r) - 10px);background:var(--tint)}
    .todo>ha-icon{flex:none;color:var(--c);--mdc-icon-size:24px}
    .todo .t{flex:1;min-width:0}.todo b{display:block;font-size:14px;font-weight:700;line-height:1.3}.todo .lbl{margin-top:2px}
    .todo.bad{box-shadow:inset 0 0 0 1.5px var(--c)}
    .act{flex:none;border:0;border-radius:999px;padding:10px 14px;min-height:40px;background:var(--_text);color:var(--gh-popup-background,var(--card-background-color,#0c1322));font:inherit;font-size:13px;font-weight:700;cursor:pointer}
    .act:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
    .row{display:flex;align-items:center;gap:12px;padding:9px 2px}
    .row+.row,.room+.room,.out{border-top:1px solid var(--_line)}
    .row .ic{background:var(--tint,var(--_chip));color:var(--c,var(--_muted))}
    .t{flex:1;min-width:0}.t .lbl{margin-top:2px}.row .t .lbl{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
    .lv{flex:none;min-width:64px;white-space:nowrap;text-align:right;font-size:13px;font-weight:700}
    /* Four steps, from good to bad: filled up to the room's */
    .st{display:flex;gap:3px;margin-top:6px}.st i{flex:1;height:4px;border-radius:2px;background:var(--_track);transition:background .4s}.st i.f{background:var(--c)}
    /* Every measure */
    .room{padding:10px 2px 4px}.room:first-of-type{padding-top:0}.rn{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin-bottom:2px}
    .ms{display:block;padding:7px 0}.ms .l{display:flex;justify-content:space-between;gap:10px;font-size:13px;font-weight:600;font-variant-numeric:tabular-nums}.ms .l span:first-child{color:var(--_muted)}
    .sc{position:relative;display:flex;gap:3px;margin-top:7px}.sc i{flex:1;height:4px;border-radius:2px;background:var(--_track)}.sc i.f{background:var(--c)}
    .sc b{position:absolute;top:50%;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;background:var(--c);border:2px solid var(--_text);transition:left .6s cubic-bezier(.3,.7,.3,1)}
    .out{display:flex;align-items:center;gap:8px;margin-top:4px;padding:11px 2px 0}.out ha-icon{flex:none;--mdc-icon-size:18px;color:var(--c,var(--_muted))}
    .empty{padding:0 2px 6px}
    @container (max-width:290px){.row .ic{display:none}.hd{display:block}.todo{flex-wrap:wrap}.act{width:100%}}`;
  }

  /* The same advice for several rooms is said once */
  private advice(rooms: RoomAir[], out: Outside): TemplateResult[] {
    const groups = new Map<string, { a: Advice; list: RoomAir[] }>();
    rooms.forEach((x) => { if (x.advice) { const g = groups.get(x.advice.kind); if (g) { g.list.push(x); if (x.advice.level > g.a.level) g.a = x.advice; } else groups.set(x.advice.kind, { a: x.advice, list: [x] }); } });
    return [...groups.values()].sort((x, y) => Number(y.a.kind === 'leave') - Number(x.a.kind === 'leave') || y.a.level - x.a.level).map(({ a, list }) => {
      const devices = list.map((x) => x.advice!.device).filter((d): d is string => !!d);
      const why = list.length === 1 && a.because ? measureText(a.because) : '';
      const where = list.map((x) => x.room.name).join(', ');
      const calm = ['opened', 'purifying', 'close', 'humidify', 'dehumidify'].includes(a.kind);
      return html`<div class="todo ${calm ? (a.kind === 'humidify' || a.kind === 'dehumidify' ? 'fair' : 'good') : LEVEL_CLASS[a.level]}" role=${a.kind === 'leave' ? 'alert' : 'status'} data-advice=${a.kind}>${icon(adviceIcon(a.kind))}
        <div class="t"><b>${adviceTitle(a.kind, list.length)}</b><div class="lbl m">${[where, why, adviceHint(a.kind, out)].filter(Boolean).join(' · ')}</div></div>
        ${devices.length ? html`<button class="act" ${stopEvents()} @click=${() => this._hass.callService('homeassistant', 'turn_on', { entity_id: devices })}>${t('Turn on')}</button>` : ''}</div>`;
    });
  }
  private steps(level: AirLevel) { return html`<div class="st" aria-hidden="true">${[0, 1, 2, 3].map((i) => html`<i class=${i <= level ? 'f' : ''}></i>`)}</div>`; }

  /* A room on one line: its measures, the worst first, and its level */
  private row(x: RoomAir) {
    const level = x.level!; const word = t(LEVEL_NAMES[level]);
    const line = [...x.measures].sort((a, b) => b.level - a.level || Number(a.kind === 'co') - Number(b.kind === 'co')).slice(0, 3).map(measureText).join(' · ');
    const tap = this.press(x.worst!.entity, undefined, undefined, { action: 'more-info' });
    return html`<div class="row press ${LEVEL_CLASS[level]}" tabindex="0" role="button" aria-label=${`${x.room.name}, ${word}, ${line}`} ${tap}>
      <div class="ic">${icon(x.open ? 'mdi:window-open-variant' : x.room.icon || AIR[level ? x.worst!.kind : x.measures.find((m) => m.kind !== 'co')?.kind ?? 'co'].icon)}</div>
      <div class="t"><div class="name">${x.room.name}</div><div class="lbl m">${line}</div></div><div class="lv">${word}${this.steps(level)}</div></div>`;
  }
  /* A room with a scale for each measure */
  private detail(x: RoomAir, alone: boolean) {
    return html`<div class="room">${alone ? '' : html`<div class="rn"><div class="name">${x.room.name}</div><div class="lbl m">${t(LEVEL_NAMES[x.level!])}</div></div>`}
      ${x.measures.map((m) => { const word = m.dry ? t('air|Dry') : t(LEVEL_NAMES[m.level]); return html`<div class="ms press ${LEVEL_CLASS[m.level]}" tabindex="0" role="button" aria-label=${`${measureText(m)}, ${word}`} ${this.press(m.entity, undefined, undefined, { action: 'more-info' })}>
        <div class="l"><span>${t(AIR[m.kind].name)}</span><span>${valueText(m)} · ${word}</span></div>
        <div class="sc" aria-hidden="true">${[0, 1, 2, 3].map((i) => html`<i class=${i <= m.level && !m.dry ? 'f' : ''}></i>`)}<b style="left:${Math.min(98, Math.max(2, m.at * 100))}%"></b></div></div>`; })}</div>`;
  }

  template() {
    const c = this._config; const hass = this._hass;
    const out = outsideAir(hass, c.outside, c.weather);
    const all = airRooms(hass, c.rooms).map((r) => roomAir(hass, r, out));
    const rooms = all.filter((x) => x.measures.length); const silent = all.filter((x) => !x.measures.length);
    const alone = rooms.length === 1 && !silent.length;
    const title = c.title ?? t('Air quality');
    const worst = rooms.length ? Math.max(...rooms.map((x) => x.level!)) as AirLevel : undefined;
    const bad = rooms.filter((x) => x.level! >= 2).length;
    const summary = worst === undefined ? '' : alone ? `${rooms[0].room.name} · ${t(LEVEL_NAMES[worst])}` : bad ? plural(bad, '{n} room to watch', '{n} rooms to watch') : worst ? t('air|Fair') : t('Good everywhere');
    const outside = out.measures.length ? [...out.measures].sort((a, b) => b.at - a.at)[0] : undefined;
    return html`<div class="card">${title ? html`<div class="hd"><div class="name">${title}</div><div class="lbl m">${summary}</div></div>` : ''}
      ${all.length ? html`${this.advice(rooms, out)}
        <div class="list">${rooms.map((x) => (c.details || alone ? this.detail(x, alone) : this.row(x)))}
          ${silent.map((x) => html`<div class="row"><div class="ic">${icon(x.room.icon || 'mdi:access-point-off')}</div><div class="t"><div class="name">${x.room.name}</div></div><div class="lbl m">${t('No measure')}</div></div>`)}</div>
          ${c.show_outside !== false && outside ? html`<div class="out press ${LEVEL_CLASS[outside.level]}" tabindex="0" role="button" ${this.press(outside.entity, undefined, undefined, { action: 'more-info' })}>${icon('mdi:tree-outline')}
            <span class="lbl m">${[`${t('Outside')}${t(': ')}${t(LEVEL_NAMES[out.level!])}`, measureText(outside), out.temperature !== undefined ? `${num(this.degrees(out.temperature), 0)}°` : ''].filter(Boolean).join(' · ')}</span></div>` : ''}`
        : html`<div class="lbl m empty">${t('No air sensor found. A CO₂, particle or VOC sensor added to Home Assistant shows up here by itself.')}</div>`}</div>`;
  }
  /** Back to the unit of the house */
  private degrees(celsius: number) { return this._hass.config?.unit_system?.temperature === '°F' ? celsius * 1.8 + 32 : celsius; }
  getCardSize() { return 5; }
}
