import { html } from 'lit';
import { GlassBase } from '../../core/base.ts';
import { ACTIONS, ACTION_FIELDS, B, F, G, LIST, N, SPAN, T, X, areaOf, asCompact, asObjects, type EditorDef } from '../../core/editor.ts';
import { hvacActionText, icon, num, runAction, stateText } from '../../core/utils.ts';
import { press, stopEvents } from '../../core/lit.ts';
import { HEAT_MODES, callsFor, defaultTemperatures, findThermostats, isHeating, isOn, isReachable, modeOf, turnOff, turnOn, type ClimateCall, type HeatMode, type Thermostat } from '../../core/heating.ts';
import { t } from '../../core/i18n.ts';
import type { ActionConfig, CardConfig, Hass, HassEntity } from '../../types.ts';
/* ------------------------------------------------------------------ */
/* Heating of the house (glasshaus-heating-card)                       */
/* ------------------------------------------------------------------ */
/* Every thermostat on one card: a mode for all of them (comfort, eco, away), each room's temperature with − and +, and
 * "Turn everything off". Without a list, the thermostats of the house are found by themselves (src/core/heating.ts). */

type Row = Thermostat & { name?: string; icon?: string; tap_action?: ActionConfig; hold_action?: ActionConfig };
const MODES: Record<HeatMode, [string, string]> = { comfort: ['Comfort', 'mdi:sofa'], eco: ['Eco', 'mdi:leaf'], away: ['mode|Away', 'mdi:home-export-outline'] };
/** Taps on − and + are gathered for this long before the temperature is sent */
const SEND_AFTER = 700;
/** Without an answer from the thermostat after this long, the card shows its real state again */
const GIVE_UP = 8000;

/* What each thermostat was doing before "Turn everything off" (heating, on its schedule…), kept on this device */
const MEMORY = 'glasshaus:heating';
const remembered = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(MEMORY) || '{}'); } catch { return {}; } };
const remember = (states: Record<string, string>) => { try { localStorage.setItem(MEMORY, JSON.stringify({ ...remembered(), ...states })); } catch { /* no storage */ } };

/* The radiator icon (mdi:radiator) in four pieces: while it heats, its three waves rise one after the other */
const RADIATOR = html`<svg class="rad" viewBox="0 0 24 24" aria-hidden="true"><path class="w" d="M7.95,3L6.53,5.19L7.95,7.4H7.94L5.95,10.5L4.22,9.6L5.64,7.39L4.22,5.19L6.22,2.09L7.95,3"/><path class="w" d="M13.95,2.89L12.53,5.1L13.95,7.3L13.94,7.31L11.95,10.4L10.22,9.5L11.64,7.3L10.22,5.1L12.22,2L13.95,2.89"/><path class="w" d="M20,2.89L18.56,5.1L20,7.3V7.31L18,10.4L16.25,9.5L17.67,7.3L16.25,5.1L18.25,2L20,2.89"/><path d="M2,22V14A2,2 0 0,1 4,12H20A2,2 0 0,1 22,14V22H20V20H4V22H2M6,14A1,1 0 0,0 5,15V17A1,1 0 0,0 6,18A1,1 0 0,0 7,17V15A1,1 0 0,0 6,14M10,14A1,1 0 0,0 9,15V17A1,1 0 0,0 10,18A1,1 0 0,0 11,17V15A1,1 0 0,0 10,14M14,14A1,1 0 0,0 13,15V17A1,1 0 0,0 14,18A1,1 0 0,0 15,17V15A1,1 0 0,0 14,14M18,14A1,1 0 0,0 17,15V17A1,1 0 0,0 18,18A1,1 0 0,0 19,17V15A1,1 0 0,0 18,14Z"/></svg>`;

export class GlasshausHeatingCard extends GlassBase {
  /** Temperatures asked with − and +, shown at once: sent a moment later, then confirmed by the thermostat */
  declare _want: Map<string, { v: number; timer?: ReturnType<typeof setTimeout> }>;
  /** Mode just asked for the house, shown at once */
  declare _asked: HeatMode | undefined;
  declare _askedTimer: ReturnType<typeof setTimeout> | undefined;
  constructor() { super(); this._want = new Map(); }

  /* Configuration offered when the card is added from Home Assistant: every thermostat found */
  static getStubConfig(): CardConfig { return {}; }

  /* Visual editor */
  static get editor(): EditorDef {
    const temperature = (label: string) => F(label, { number: { min: 5, max: 90, step: 0.5, mode: 'box' } });
    return {
      presets: [
        { id: 'heating-rooms', label: 'With the rooms', config: { compact: false } },
        { id: 'heating-compact', label: 'Modes only', config: { compact: true } },
      ],
      schema: [T('title'), G([B('compact'), B('all_off')]),
        LIST('thermostats', {
          entity: F('Thermostat', { entity: { domain: 'climate' } }, { required: true }),
          name: F('Name', { text: {} }),
          icon: F('Icon', { icon: {} }),
          comfort: temperature('Comfort: temperature in this room'),
          eco: temperature('Eco: temperature in this room'),
          away: temperature('Away: temperature in this room'),
          ...ACTION_FIELDS,
        }, { label_field: 'name', description_field: 'entity' }),
        X('temperatures', 'Temperatures of the modes', [G([N('comfort', 5, 90, 0.5, '°'), N('eco', 5, 90, 0.5, '°'), N('away', 5, 90, 0.5, '°')])], 'mdi:thermometer'),
        X('actions', 'Actions', ACTIONS, 'mdi:gesture-tap'), SPAN],
      toForm: (c) => ({ ...c, thermostats: asObjects(c.thermostats) }),
      fromForm: (v) => ({ ...v, thermostats: asCompact(v.thermostats) }),
      note: 'Leave the list empty to show every thermostat of your home. The modes use the presets of each thermostat (comfort, eco, away); the temperatures are for those that don\'t have them.',
      labels: { thermostats: 'Thermostats (all if empty)', compact: 'Modes only, without the rooms', all_off: '"Turn everything off" button', comfort: 'Comfort', eco: 'Eco', away: 'mode|Away' },
    };
  }

  validate(c: CardConfig) {
    if (c.thermostats !== undefined && !Array.isArray(c.thermostats)) throw new Error(t('"{option}" must be a list', { option: 'thermostats' }));
    const items = (c.thermostats || []).map((x) => (typeof x === 'string' ? { entity: x } : x || {}));
    items.forEach((x) => { if (!x.entity) throw new Error(t('"{option}": "entity" is required for each item', { option: 'thermostats' })); });
    [c, ...items].forEach((x) => HEAT_MODES.forEach((m) => { if (x[m] !== undefined && !Number.isFinite(Number(x[m]))) throw new Error(t('"{option}" must be a temperature', { option: m })); }));
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    clearTimeout(this._askedTimer); this._asked = undefined;
    /* Leaving the page right after a tap: what was asked is still sent */
    [...this._want].forEach(([id, w]) => { if (w.timer) this.send(id); });
    this._want.clear();
  }
  /* Without a list, a new thermostat appears by itself */
  needsRedraw(o: Hass, n: Hass) { return super.needsRedraw(o, n) || (!this._config.thermostats?.length && o.entities !== n.entities); }

  rows(): Row[] {
    const list = this._config.thermostats;
    return list?.length ? list.map((x) => (typeof x === 'string' ? { entity: x } : x)) : findThermostats(this._hass).map((entity) => ({ entity }));
  }
  watched() { return this.rows().map((r) => r.entity); }
  temperatures(): Record<HeatMode, number> {
    const out = defaultTemperatures(this._hass);
    HEAT_MODES.forEach((m) => { if (this._config[m] !== undefined) out[m] = Number(this._config[m]); });
    return out;
  }
  /** The mode shared by every thermostat that is on */
  houseMode(rows: Row[]): HeatMode | undefined {
    const house = this.temperatures();
    const modes = new Set(rows.filter((r) => isOn(this.st(r.entity))).map((r) => modeOf(this.st(r.entity), r, house)));
    return modes.size === 1 ? [...modes][0] : undefined;
  }
  /** The room's name, which says more than "Thermostat"; the device's when the room has several */
  nameOf(r: Row, rows: Row[]): string {
    if (r.name) return r.name;
    const area = areaOf(this._hass, r.entity);
    const room = area && this._hass.areas?.[area]?.name;
    return room && rows.filter((x) => areaOf(this._hass, x.entity) === area).length === 1 ? room : this.st(r.entity)?.attributes.friendly_name || r.entity;
  }

  /* ---------------- Actions ---------------- */
  /** Each thermostat gets its calls in order; one that fails doesn't hold back the others */
  private async run(plan: [string, ClimateCall[]][]) {
    await Promise.allSettled(plan.map(async ([entity_id, calls]) => { for (const [service, data] of calls) await this._hass.callService('climate', service, { entity_id, ...data }); }));
  }
  /** A temperature about to be sent would undo what is asked for the whole house */
  private forget() { this._want.forEach((w) => clearTimeout(w.timer)); this._want.clear(); }
  setMode(mode: HeatMode) {
    this.forget();
    const house = this.temperatures(); const before = remembered();
    this._asked = mode;
    clearTimeout(this._askedTimer);
    this._askedTimer = setTimeout(() => { this._asked = undefined; this.redraw(); }, GIVE_UP);
    this.redraw();
    return this.run(this.rows().map((r) => [r.entity, callsFor(this.st(r.entity), mode, r, house, before[r.entity])]));
  }
  setAll(on: boolean) {
    this.forget();
    clearTimeout(this._askedTimer); this._asked = undefined;
    const rows = this.rows();
    if (on) { const before = remembered(); return this.run(rows.map((r) => [r.entity, turnOn(this.st(r.entity), before[r.entity])])); }
    remember(Object.fromEntries(rows.filter((r) => isOn(this.st(r.entity))).map((r) => [r.entity, this.st(r.entity)!.state])));
    return this.run(rows.map((r) => [r.entity, turnOff(this.st(r.entity))]));
  }
  private send(id: string) {
    const w = this._want.get(id); if (!w) return;
    clearTimeout(w.timer);
    this._hass.callService('climate', 'set_temperature', { entity_id: id, temperature: w.v })?.catch?.(() => { this._want.delete(id); this.redraw(); });
    w.timer = undefined;
    setTimeout(() => { if (this._want.get(id) === w && !w.timer) { this._want.delete(id); this.redraw(); } }, GIVE_UP);
  }
  step(st: HassEntity, direction: number) {
    const id = st.entity_id; const a = st.attributes;
    const before = this._want.get(id);
    clearTimeout(before?.timer);
    const v = Math.round(((before?.v ?? Number(a.temperature)) + direction * (a.target_temp_step || 0.5)) * 10) / 10;
    this._want.set(id, { v: Math.min(a.max_temp ?? v, Math.max(a.min_temp ?? v, v)), timer: setTimeout(() => this.send(id), SEND_AFTER) });
    this.redraw();
  }
  /* The thermostat has caught up with what was asked */
  hassChanged() {
    this._want.forEach((w, id) => { if (!w.timer && this.st(id)?.attributes.temperature === w.v) this._want.delete(id); });
    if (this._config && this._asked && this.houseMode(this.rows()) === this._asked) { clearTimeout(this._askedTimer); this._asked = undefined; }
  }

  css() {
    return `.card{padding:14px}
    .hd{display:flex;align-items:baseline;justify-content:space-between;gap:10px;padding:0 2px 12px}.hd .lbl{white-space:nowrap}
    .modes{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
    .mode,.all{display:flex;align-items:center;justify-content:center;gap:7px;min-width:0;min-height:44px;padding:8px 10px;border-radius:999px;background:var(--_chip);border:1px solid var(--_stroke);
      color:var(--_text);font:inherit;font-size:13px;font-weight:600;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background .25s,color .25s,transform .15s}
    .mode span,.all span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .mode ha-icon,.all ha-icon{--mdc-icon-size:18px;flex:none}
    .mode.on{background:var(--_on);color:var(--_onT);border-color:transparent}
    .mode:active,.all:active{transform:scale(.97)}
    .mode:focus-visible,.all:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
    .list{margin-top:6px}
    .row{display:flex;align-items:center;gap:12px;padding:9px 2px}
    .row+.row{border-top:1px solid var(--_stroke)}
    .ic.heating{background:var(--_heat);color:var(--_heatI)}.ic.cooling{background:var(--_cool);color:var(--_coolI)}
    .rad{width:22px;height:22px;fill:currentColor;overflow:visible}
    .rad .w{animation:ht-rise 2.6s ease-in-out infinite}.rad .w:nth-child(2){animation-delay:-1.9s}.rad .w:nth-child(3){animation-delay:-1.1s}
    @keyframes ht-rise{0%{transform:translateY(2.2px);opacity:.15}45%{transform:none;opacity:1}100%{transform:translateY(-2.6px);opacity:.1}}
    .ic.cooling ha-icon{animation:gh-spin 14s linear infinite}
    /* A soft ring breathes around the rooms being heated or cooled */
    .ic.heating::after,.ic.cooling::after{content:'';position:absolute;border-radius:50%;box-shadow:0 0 0 1px var(--_heatG),0 0 10px var(--_heatG);inset:0;opacity:.25;animation:ht-ring 5s ease-in-out infinite}
    .ic.cooling::after{box-shadow:0 0 0 1px var(--_coolG),0 0 10px var(--_coolG)}
    @keyframes ht-ring{0%,100%{opacity:.1}50%{opacity:.65}}
    .off .ic{color:var(--_muted)}
    .t{flex:1;min-width:0}.t .lbl{margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
    .set{flex:none}.set .v{min-width:46px;font-size:16px}
    .v{min-width:60px;text-align:center;font-size:18px;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
    .v.word{font-size:13px;font-weight:600;color:var(--_muted);padding-right:4px;text-align:right}
    .all{width:100%;margin-top:10px}
    .empty{padding:0 2px 6px}
    /* Half a phone wide: the icons and the temperatures stay */
    :host{container-type:inline-size}
    @container (max-width:290px){.mode span,.row .ic{display:none}.hd{display:block}.row{flex-wrap:wrap;gap:6px}.row .t{flex-basis:100%}.row .set{width:100%;justify-content:space-between}}`;
  }

  /* One room: what its thermostat does, the temperature now, the one asked with − and + */
  row(r: Row, rows: Row[], mixed: boolean) {
    const c = this._config; const st = this.st(r.entity);
    const name = this.nameOf(r, rows);
    const tap = () => runAction(this, this._hass, r.tap_action || c.tap_action || { action: 'more-info' }, r.entity);
    const hold = () => runAction(this, this._hass, r.hold_action || c.hold_action || { action: 'more-info' }, r.entity);
    if (!isReachable(st)) {
      return html`<div class="row off press" tabindex="0" role="button" aria-label=${name} ${press(tap, hold)}><div class="ic">${icon(r.icon || 'mdi:radiator-off')}</div>
        <div class="t"><div class="name">${name}</div></div><div class="v word">${st ? t('Unavailable') : t('Not found')}</div></div>`;
    }
    const a = st.attributes; const on = isOn(st);
    const heating = on && isHeating(st); const cooling = on && a.hvac_action === 'cooling';
    const mode = mixed && !this._asked ? modeOf(st, r, this.temperatures()) : undefined;
    const doing = !on ? '' : mode ? t(MODES[mode][0]) : heating ? t('Heating') : hvacActionText(a.hvac_action) || stateText(st.state) || st.state;
    const target = this._want.get(r.entity)?.v ?? a.temperature;
    const range = a.target_temp_low != null && a.target_temp_high != null ? `${num(a.target_temp_low, 1)}–${num(a.target_temp_high, 1)}°` : '';
    const line = [a.current_temperature != null ? t('now {temp}°', { temp: num(a.current_temperature, 1) }) : '', doing].filter(Boolean).join(' · ');
    const step = (direction: number) => () => this.step(this.st(r.entity)!, direction);
    return html`<div class="row press ${on ? '' : 'off'}" tabindex="0" role="button" aria-label=${`${name}, ${line}`} ${press(tap, hold)}>
      <div class="ic ${heating ? 'heating' : cooling ? 'cooling' : ''}${this.anim(r.entity)}">${heating && !r.icon && !a.icon ? RADIATOR : icon(r.icon || a.icon || (cooling ? 'mdi:snowflake' : on ? 'mdi:radiator' : 'mdi:radiator-off'))}</div>
      <div class="t"><div class="name">${name}</div><div class="lbl m">${line}</div></div>
      ${on && target != null ? html`<div class="set cap" ${stopEvents()} @keydown=${(e: Event) => e.stopPropagation()}>
        <button class="rb" aria-label=${`${name}: ${t('Lower')}`} @click=${step(-1)}>${icon('mdi:minus')}</button><div class="v" aria-live="polite">${num(target, 1)}°</div>
        <button class="rb" aria-label=${`${name}: ${t('Raise')}`} @click=${step(1)}>${icon('mdi:plus')}</button></div>`
        : html`<div class="v ${on && range ? '' : 'word'}">${on ? range : t('Off')}</div>`}</div>`;
  }

  template() {
    const c = this._config;
    const rows = this.rows();
    const title = c.title ?? t('Home heating');
    const states = rows.map((r) => this.st(r.entity));
    const anyOn = states.some(isOn); const reachable = states.some(isReachable);
    const heating = states.filter((st) => isOn(st) && isHeating(st!)).length;
    const summary = !reachable ? '' : !anyOn ? t('All off') : heating ? t('{n} heating', { n: heating }) : t('Nothing heating');
    const real = this.houseMode(rows);
    const mode = this._asked || real;
    return html`<div class="card">${title || c.compact ? html`<div class="hd"><div class="name">${title}</div><div class="lbl m">${summary}</div></div>` : ''}
      ${rows.length ? html`<div class="modes" role="group" aria-label=${t('Mode for the whole house')}>${HEAT_MODES.map((m) => html`<button class="mode ${m === mode ? 'on' : ''}" data-mode=${m} aria-pressed=${String(m === mode)}
          ?disabled=${!reachable} @click=${() => this.setMode(m)}>${icon(MODES[m][1])}<span>${t(MODES[m][0])}</span></button>`)}</div>
        ${c.compact ? '' : html`<div class="list">${rows.map((r) => this.row(r, rows, !real))}</div>`}
        ${c.all_off !== false && reachable ? html`<button class="all" @click=${() => this.setAll(!anyOn)}>${icon('mdi:power')}<span>${anyOn ? t('Turn everything off') : t('Turn everything back on')}</span></button>` : ''}`
        : html`<div class="lbl m empty">${t('No thermostat found. Add one to Home Assistant, or pick it in the card\'s editor.')}</div>`}</div>`;
  }
  getCardSize() { return this._config.compact ? 3 : 3 + Math.max(1, this._hass ? this.rows().length : 2); }
}
