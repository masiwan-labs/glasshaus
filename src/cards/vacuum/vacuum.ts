import { html, nothing } from 'lit';
import { GlassBase } from '../../core/base.ts';
import { ACTIONS, ACTION_FIELDS, B, E, F, G, LIST, SPAN, T, X, areaOf, type EditorDef } from '../../core/editor.ts';
import { domainOf, durationText, fire, icon, num, runAction, stateLabel } from '../../core/utils.ts';
import { press } from '../../core/lit.ts';
import { pct, plural, t } from '../../core/i18n.ts';
import { plain } from '../../core/appliances.ts';
import { askedAreas, canDo, cleanAreas, forgetAsked, linkedAreas, mapOf, mapPicture, onAsked, onSettingsOf, partIds, runOf, troublesOf, vacuumBattery, vacuumParts, wearsOf, type Trouble, type WearPart } from '../../core/vacuum.ts';
import { roomIcon } from '../setup/generator.ts';
import { ROBOT_CSS, robot } from './drawing.ts';
import type { ActionConfig, CardConfig, Hass, HassEntity } from '../../types.ts';
/* ------------------------------------------------------------------ */
/* Robot vacuum (glasshaus-vacuum-card)                                */
/* ------------------------------------------------------------------ */
/* What the robot is doing, its battery, and its rooms: a tap cleans one. The rooms are the areas linked to the robot in
 * Home Assistant (src/core/vacuum.ts); "rooms" picks and names them, or runs an action for a robot without that link. */

interface Room { key: string; area?: string; name: string; icon: string; tap_action?: ActionConfig }

const SILENT = new Set(['none', 'ok', 'no_error', 'no error', '0', 'unknown', 'unavailable', '']);

/** What to do about a worn part or a full tank, said only then */
const DUE: Record<WearPart, [text: string, icon: string]> = {
  filter: ['Filter to replace', 'mdi:air-filter'], main_brush: ['Main brush to replace', 'mdi:brush'], side_brush: ['Side brush to replace', 'mdi:brush'],
  mop: ['Mop to replace', 'mdi:water-outline'], dust_bag: ['Dust bag to replace', 'mdi:trash-can-outline'], sensors: ['Sensors to wipe', 'mdi:eye-outline'],
  strainer: ['Dock strainer to clean', 'mdi:filter-outline'], dock_brush: ['Dock brush to clean', 'mdi:brush'],
};
const WAITING: Record<Exclude<Trouble, 'dock'>, [text: string, icon: string]> = {
  clean_water: ['Clean water tank empty', 'mdi:water-off-outline'], dirty_water: ['Dirty water tank full', 'mdi:water-alert-outline'], dust_bin: ['Dust bin full', 'mdi:trash-can-outline'],
  dust_bag: ['Dust bag to check', 'mdi:trash-can-outline'], cleaning_fluid: ['Cleaning fluid empty', 'mdi:bottle-tonic-outline'],
};
const MAX_CARE = 2;

export class GlasshausVacuumCard extends GlassBase {
  /** Areas linked to the robot (undefined: not known yet) */
  declare _linked: string[] | undefined;
  /** Rooms picked to be cleaned together (null: a tap cleans at once) */
  declare _picked: string[] | null;
  /** The map is unfolded */
  declare _map: boolean;
  /** Address of a map that could not be shown */
  declare _mapFailed: string | undefined;
  declare _tick: ReturnType<typeof setInterval>;
  declare _unask: (() => void) | undefined;
  /** Stops listening to the robot's settings */
  declare _unsettle: (() => void) | undefined;
  /* Configuration offered when the card is added from Home Assistant: the first robot */
  static getStubConfig(hass: Hass): CardConfig { return { entity: Object.keys(hass.states).find((id) => domainOf(id) === 'vacuum') || 'vacuum.robot' }; }

  /* Visual editor */
  static get editor(): EditorDef {
    return {
      presets: [
        { id: 'vacuum-full', label: 'Full', config: { compact: false } },
        { id: 'vacuum-compact', label: 'Compact', config: { compact: true } },
      ],
      schema: [E('entity', 'vacuum'), T('name'), G([B('compact'), B('show_rooms')]), G([B('show_map'), B('show_care')]),
        LIST('rooms', {
          area: F('Area linked to the robot', { area: {} }),
          name: F('Name', { text: {} }),
          icon: F('Icon', { icon: {} }),
          tap_action: F('Or an action (robot without linked areas)', { ui_action: {} }),
        }, { label_field: 'name', description_field: 'area' }),
        X('sensors', 'Found automatically', [E('battery', 'sensor', { device_class: 'battery' }), E('current_room', 'sensor'), E('map', ['image', 'camera'])], 'mdi:magnify'),
        X('actions', 'Actions', ACTIONS, 'mdi:gesture-tap'), SPAN],
      toForm: (c) => ({ ...c, rooms: (c.rooms || []).map((r) => (typeof r === 'string' ? { area: r } : r)) }),
      fromForm: (v) => ({ ...v, rooms: (v.rooms || []).map((r) => (r && r.area && Object.keys(r).length === 1 ? r.area : r)) }),
      note: 'Leave the rooms empty to show the areas linked to the robot. To link them: open the robot in Home Assistant, then its settings.',
      labels: { rooms: 'Rooms (found automatically if empty)', show_rooms: 'Show the rooms', battery: 'Battery', current_room: 'Current room', map: 'Map', show_map: 'Map button', show_care: 'Say when something needs care (filter, tanks…)' },
    };
  }

  validate(c: CardConfig) {
    if (!c.entity || domainOf(c.entity) !== 'vacuum') throw new Error(t('"entity" must be a vacuum'));
    if (c.rooms !== undefined && !Array.isArray(c.rooms)) throw new Error(t('"{option}" must be a list', { option: 'rooms' }));
    (c.rooms || []).forEach((r, i) => { if (!(typeof r === 'string' ? r : r?.area || r?.tap_action)) throw new Error(t('Room {n}: "area" or "tap_action" is required', { n: i + 1 })); });
  }
  setConfig(config: CardConfig) {
    const before = this._config?.entity;
    super.setConfig(config);
    if (before !== config.entity) { this._linked = undefined; this._picked = null; if (this._hass) this.follow(); }
  }
  connectedCallback() {
    super.connectedCallback();
    clearInterval(this._tick); this._tick = setInterval(() => this.redraw(), 20e3);
    this._unask = onAsked(() => this.redraw());
    if (this._hass && this._config) this.follow();
  }
  disconnectedCallback() { super.disconnectedCallback(); clearInterval(this._tick); this._unask?.(); this._unsettle?.(); this._unsettle = undefined; }
  hassChanged(old: Hass | undefined, hass: Hass) {
    const id = this._config?.entity;
    if (id && (!old || old.connection !== hass.connection || canDo(old.states[id], 'areas') !== canDo(hass.states[id], 'areas'))) this.follow();
  }
  needsRedraw(o: Hass, n: Hass) { return super.needsRedraw(o, n) || o.areas !== n.areas || o.entities !== n.entities; }
  /* The robot's linked areas, read again when its settings change: a room linked there shows up by itself */
  follow() {
    this._unsettle?.();
    this._unsettle = this.isConnected ? onSettingsOf(this._hass, this._config.entity, () => this.readLinks()) : undefined;
    this.readLinks();
  }
  async readLinks() {
    const id = this._config?.entity;
    if (!id || !canDo(this._hass.states[id], 'areas')) return;
    const linked = await linkedAreas(this._hass, id).catch(() => undefined);
    if (id === this._config.entity && linked) { this._linked = linked; this.redraw(); }
  }

  parts() { const p = vacuumParts(this._hass, this._config.entity); return { ...p, battery: this._config.battery || p.battery, room: this._config.current_room || p.room }; }
  watched() { return [this._config.entity, ...(this._config.map ? [this._config.map] : []), ...partIds(this.parts())]; }

  /* The rooms to show, in the order of the configuration, otherwise in Home Assistant's order of areas */
  rooms(): Room[] {
    const c = this._config, areas = this._hass.areas || {};
    if (c.show_rooms === false) return [];
    const list = c.rooms?.length ? c.rooms : Object.keys(areas).filter((id) => this._linked?.includes(id));
    return list.map((x: string | Partial<Room>, i: number) => {
      const r = typeof x === 'string' ? { area: x } as Partial<Room> : x;
      const area = r.area ? areas[r.area] : undefined;
      const name = r.name || area?.name || r.area || t('Room');
      return { key: r.tap_action ? `action-${i}` : r.area!, area: r.tap_action ? undefined : r.area, name, icon: r.icon || area?.icon || roomIcon(name), tap_action: r.tap_action };
    });
  }

  /* "Cleaning · Kitchen", "Docked · Charging": what the robot is doing */
  status(st: HassEntity, now: Room[]): { text: string; more: string } {
    const p = this.parts(), s = st.state;
    if (s === 'cleaning' || s === 'paused') {
      const here = this.roomName();
      const where = here || (now.length > 2 ? plural(now.length, '{n} room', '{n} rooms') : now.map((r) => r.name).join(', '));
      const run = runOf(this._hass, p);
      /* Without its own clock: since it left, or was paused */
      const minutes = run.minutes ?? (Date.now() - Date.parse(st.last_changed)) / 60e3;
      return { text: [stateLabel(this._hass, st), where].filter(Boolean).join(' · '), more: [run.area ? `${num(run.area, run.area < 10 ? 1 : 0)} ${run.unit}` : '', minutes >= 1 ? durationText(minutes) : ''].filter(Boolean).join(' · ') };
    }
    if (s === 'error') {
      const f = this.st(p.fault);
      const why = st.attributes.error || (f && !SILENT.has(f.state.toLowerCase()) ? this._hass.formatEntityState?.(f) || f.state : '');
      return { text: t('Needs attention'), more: String(why || '') };
    }
    return { text: stateLabel(this._hass, st), more: s === 'docked' && this.st(p.charging)?.state === 'on' ? t('Charging') : '' };
  }
  /* The room the robot says it is in */
  roomName(): string {
    const s = this.st(this.parts().room);
    return s && !SILENT.has(s.state.toLowerCase()) ? s.state : '';
  }

  start() { forgetAsked(this._config.entity); this.call('start'); }
  call(service: string) { Promise.resolve(this._hass.callService('vacuum', service, { entity_id: this._config.entity })).catch(() => {}); }
  tapRoom(r: Room, asked: string[]) {
    if (this._picked) { this.pick(r); return; }
    if (r.tap_action) { runAction(this, this._hass, r.tap_action, this._config.entity); return; }
    /* Already on this very room: nothing to restart */
    if (this.st(this._config.entity)?.state === 'cleaning' && asked.length === 1 && asked[0] === r.area) return;
    cleanAreas(this._hass, this._config.entity, [r.area!]);
  }
  /* Several rooms: picked one after the other, then cleaned together */
  pick(r: Room) {
    if (!r.area) return;
    const list = this._picked || [];
    this._picked = list.includes(r.area) ? list.filter((a) => a !== r.area) : [...list, r.area];
    this.redraw();
  }
  cleanPicked() { const list = this._picked || []; this._picked = null; if (list.length) cleanAreas(this._hass, this._config.entity, list); this.redraw(); }

  css() {
    return `${ROBOT_CSS}
    .card{padding:calc(14px * var(--ghs-pad, 1))}
    .top,.who{display:flex;align-items:center;gap:14px}.who{flex:1;min-width:0;border-radius:18px}
    .pic{width:72px;height:72px;flex:none}
    .t{flex:1;min-width:0}
    .st{font-size:13px;font-weight:600;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .error .st{color:var(--_heatI)}.unavailable .st,.docked .st{color:var(--_muted);font-weight:500}
    .more{margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
    .bat{font-size:15px;font-weight:700;font-variant-numeric:tabular-nums;flex:none;padding-right:4px}.bat.low{color:var(--_heatI)}
    .bar{height:5px;border-radius:3px;background:var(--_track);overflow:hidden;margin-top:12px}
    .bar i{display:block;height:100%;border-radius:3px;background:var(--_accent);transition:width 1s ease}.paused .bar i{opacity:.45}
    .care{display:flex;flex-wrap:wrap;gap:4px 14px;margin:12px 2px 0;font-size:13px;font-weight:600;color:var(--_heatI)}
    .care span{display:flex;align-items:center;gap:6px;min-width:0}.care ha-icon{--mdc-icon-size:17px;flex:none}
    .map{display:block;width:100%;margin-top:12px;padding:10px;border:0;border-radius:18px;background:var(--_chip);box-shadow:var(--_ring);cursor:pointer;font:inherit;animation:gh-in .4s cubic-bezier(.2,.8,.2,1)}
    .map img{display:block;width:100%;max-height:300px;object-fit:contain;border-radius:10px}
    .map:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}.map.none{color:var(--_muted);font-size:12px;cursor:default;box-sizing:border-box}
    .rb.open{background:var(--_accent);color:var(--_accentT);border-color:transparent}
    .ctl{display:flex;gap:10px;margin-top:14px}
    .go{flex:1;min-width:0;min-height:44px;display:flex;align-items:center;justify-content:center;gap:8px;padding:0 16px;border-radius:999px;border:1px solid transparent;
      background:var(--_accent);color:var(--_accentT);font:inherit;font-size:14px;font-weight:700;cursor:pointer;transition:transform .15s,opacity .25s}
    .go span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.go ha-icon{--mdc-icon-size:20px;flex:none}
    .go:active{transform:scale(.98)}.go:disabled{opacity:.45;cursor:default}
    .go:focus-visible,.link:focus-visible,.rm:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
    .hd{display:flex;align-items:center;justify-content:space-between;margin:12px 2px 2px;min-height:32px}
    .link{background:none;border:0;padding:8px 2px;color:var(--_muted);font:inherit;font-size:12px;font-weight:600;cursor:pointer}
    .rooms{display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:8px}
    .rm{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:10px;min-width:0;padding:12px;border-radius:18px;border:1px solid var(--_line);
      background:var(--_chip);color:var(--_text);font:inherit;font-size:13px;font-weight:600;text-align:left;transition:background .3s,color .3s,transform .15s}
    .rm ha-icon{--mdc-icon-size:20px}.rm .n{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .rm.on,.rm.pick{background:var(--_on);color:var(--_onT);border-color:transparent}.rm:disabled{opacity:.45;cursor:default}
    .rm .nb{position:absolute;top:10px;right:10px;width:20px;height:20px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--_onT);color:var(--_on);font-size:12px;font-weight:700}
    .hint{display:block;width:100%;margin-top:12px;padding:10px 12px;border:0;border-radius:16px;background:var(--_chip);box-shadow:var(--_ring);color:var(--_muted);font:inherit;font-size:12px;line-height:1.4;text-align:left;cursor:pointer}
    .small .pic{width:52px;height:52px}.small .rooms{display:flex;flex-wrap:wrap;margin-top:12px}
    .small .rm{flex-direction:row;align-items:center;gap:6px;min-height:44px;padding:0 14px;border-radius:999px}.small .rm ha-icon{--mdc-icon-size:18px}
    .small .rm .nb{position:static}.small .ctl{margin:0;flex:none}
    .small .go{flex:none;width:44px;padding:0}.small.picking .go{width:auto;padding:0 14px}.small:not(.picking) .go span{display:none}`;
  }

  /* The main button and the others: only what makes sense now, and what the robot can do */
  controls(st: HassEntity) {
    const s = st.state, picked = this._picked, off = s === 'unavailable' || s === 'unknown';
    const main = (label: string, ic: string, act: () => void, disabled = false) => html`<button class="go" ?disabled=${disabled || off} aria-label=${label} title=${label} @click=${act}>${icon(ic)}<span>${label}</span></button>`;
    const round = (label: string, ic: string, act: () => void) => html`<button class="rb" aria-label=${label} title=${label} @click=${act}>${icon(ic)}</button>`;
    if (picked) {
      return html`<div class="ctl">${main(picked.length ? plural(picked.length, 'Clean {n} room', 'Clean {n} rooms') : t('Pick rooms'), 'mdi:play', () => this.cleanPicked(), !picked.length)}
        ${round(t('Cancel'), 'mdi:close', () => { this._picked = null; this.redraw(); })}</div>`;
    }
    const first = s === 'cleaning'
      ? canDo(st, 'pause') ? main(t('Pause'), 'mdi:pause', () => this.call('pause')) : canDo(st, 'stop') ? main(t('Stop'), 'mdi:stop', () => this.call('stop')) : nothing
      /* "start" goes on with what was paused, or stopped by a fault */
      : s === 'paused' || s === 'error' ? main(t('Resume'), 'mdi:play', () => this.call('start')) : main(t('Clean everywhere'), 'mdi:play', () => this.start());
    const away = !off && s !== 'docked';
    return html`<div class="ctl">${first}
      ${away && s !== 'returning' && canDo(st, 'dock') ? round(t('Return to dock'), 'mdi:home-import-outline', () => this.call('return_to_base')) : ''}
      ${away && !this._config.compact && s !== 'cleaning' && canDo(st, 'locate') ? round(t('Make it ring'), 'mdi:map-marker-radius-outline', () => this.call('locate')) : ''}
      ${!this._config.compact ? this.mapButton() : ''}</div>`;
  }

  /* The map: folded until asked for. A look at the house, the rooms are cleaned with their buttons */
  map() { return this._config.show_map === false ? undefined : mapOf(this._hass, this.parts(), this._config.map); }
  mapButton() {
    if (!this.map()) return '';
    const label = this._map ? t('Hide the map') : t('Show the map');
    return html`<button class="rb${this._map ? ' open' : ''}" aria-label=${label} title=${label} aria-expanded=${String(!!this._map)} @click=${() => { this._map = !this._map; this._mapFailed = undefined; this.redraw(); }}>${icon('mdi:map-outline')}</button>`;
  }
  mapBlock() {
    const st = this._map ? this.map() : undefined;
    if (!st) return '';
    const src = mapPicture(st, Math.floor(Date.now() / 20e3));
    if (!src || this._mapFailed === src) return html`<div class="map none">${t('The map can\'t be shown right now.')}</div>`;
    return html`<button class="map" aria-label=${t('Map')} @click=${() => fire(this, 'hass-more-info', { entityId: st.entity_id })}><img src=${src} alt=${t('Map')} @error=${() => { this._mapFailed = src; this.redraw(); }}></button>`;
  }
  /* What waits for someone, the tanks first. Nothing to do: nothing shown */
  care() {
    if (this._config.show_care === false) return '';
    const p = this.parts();
    const list: [string, string][] = [
      ...troublesOf(this._hass, p).map(({ what, id }): [string, string] => { const st = this.st(id)!; return what === 'dock' ? [t('Dock: {problem}', { problem: this._hass.formatEntityState?.(st) || st.state }), 'mdi:alert-circle-outline'] : [t(WAITING[what][0]), WAITING[what][1]]; }),
      ...wearsOf(this._hass, p).filter((w) => w.due).map((w): [string, string] => [t(DUE[w.part][0]), DUE[w.part][1]]),
    ];
    const more = list.length - MAX_CARE;
    return list.length ? html`<div class="care">${list.slice(0, MAX_CARE).map(([text, ic]) => html`<span>${icon(ic)}${text}</span>`)}${more > 0 ? html`<span>+${more}</span>` : ''}</div>` : '';
  }

  roomButton(r: Room, asked: string[], here: string, off: boolean) {
    const n = this._picked ? this._picked.indexOf(r.area || '') + 1 : 0;
    const on = !this._picked && (here ? plain(here) === plain(r.name) : !!r.area && asked.includes(r.area));
    return html`<button class="rm press${on ? ' on' : ''}${n ? ' pick' : ''}" ?disabled=${off || (!!this._picked && !r.area)} aria-pressed=${String(on || !!n)}
      title=${this._picked ? r.name : t('Clean: {room}', { room: r.name })} ${press(() => this.tapRoom(r, asked), () => this.pick(r))}>
      ${icon(r.icon)}<span class="n">${r.name}</span>${n ? html`<span class="nb">${n}</span>` : ''}</button>`;
  }

  template() {
    const c = this._config, id = c.entity, st = this.st(id);
    const area = areaOf(this._hass, id);
    if (!st) return html`<div class="card"><div class="name">${c.name || id}</div><div class="lbl m">${t('Not found')}</div></div>`;
    const s = st.state, off = s === 'unavailable' || s === 'unknown';
    const rooms = this.rooms();
    const asked = askedAreas(this._hass, id);
    const here = s === 'cleaning' ? this.roomName() : '';
    const level = off ? undefined : vacuumBattery(this._hass, id, c.battery);
    const { text, more } = this.status(st, rooms.filter((r) => r.area && asked.includes(r.area)));
    const name = c.name || st.attributes.friendly_name || (area && this._hass.areas?.[area]?.name) || id;
    const open = (a?: ActionConfig) => () => runAction(this, this._hass, a || { action: 'more-info' }, id);
    /* Compact: the battery goes under the state, which keeps the width */
    const under = [c.compact && level !== undefined && pct(Math.round(level)), more].filter(Boolean).join(' · ');
    const progress = s === 'cleaning' || s === 'paused' ? runOf(this._hass, this.parts()).progress : undefined;
    const severalOk = rooms.filter((r) => r.area).length > 1;
    /* The robot can clean by room, but none is linked yet: said once, to someone who can do it */
    const toLink = !c.rooms?.length && c.show_rooms !== false && canDo(st, 'areas') && this._linked?.length === 0 && this._hass.user?.is_admin;
    return html`<div class="card ${s}${c.compact ? ' small' : ''}${this._picked ? ' picking' : ''}">
      <div class="top"><div class="who press" tabindex="0" role="button" aria-label=${[name, text, level !== undefined && t('battery {value}', { value: pct(Math.round(level)) })].filter(Boolean).join(', ')} ${press(open(c.tap_action), open(c.hold_action))}>
        <div class="pic">${robot(level, s === 'cleaning', s === 'error')}</div>
        <div class="t"><div class="name">${name}</div><div class="st">${text}</div>${under ? html`<div class="lbl m more">${under}</div>` : ''}</div>
        ${level !== undefined && !c.compact ? html`<div class="bat${level <= 20 ? ' low' : ''}">${pct(Math.round(level))}</div>` : ''}</div>
        ${c.compact ? this.controls(st) : ''}</div>
      ${progress !== undefined ? html`<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow=${Math.round(progress * 100)}><i style="width:${Math.max(3, progress * 100)}%"></i></div>` : ''}
      ${off ? '' : this.care()}
      ${c.compact ? '' : this.controls(st)}
      ${c.compact ? '' : this.mapBlock()}
      ${rooms.length || (c.compact && this.map()) ? html`${c.compact ? '' : html`<div class="hd"><span class="lbl m">${this._picked ? t('Pick the rooms to clean') : t('Tap a room to clean it')}</span>
          ${severalOk && !this._picked && !off ? html`<button class="link" @click=${() => { this._picked = []; this.redraw(); }}>${t('Several')}</button>` : ''}</div>`}
        <div class="rooms">${rooms.map((r) => this.roomButton(r, asked, here, off))}${c.compact ? this.mapButton() : ''}</div>` : ''}
      ${/* Under its button, which stays in place */ c.compact ? this.mapBlock() : ''}
      ${toLink ? html`<button class="hint" @click=${() => fire(this, 'hass-more-info', { entityId: id })}>${t('To clean one room at a time, link the robot\'s rooms to your areas in its settings.')}</button>` : ''}</div>`;
  }
  getCardSize() { const n = this._hass && this._config ? this.rooms().length : 4; return this._config.compact ? 2 + Math.ceil(n / 3) : 3 + Math.ceil(n / 3) * 2; }
}
