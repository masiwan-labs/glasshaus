import { html, nothing } from 'lit';
import { GlassBase } from '../../core/base.ts';
import { B, G, N, SPAN, T, sel, type EditorDef } from '../../core/editor.ts';
import { icon, navigate, num, stateLabel } from '../../core/utils.ts';
import { pct, plural, t } from '../../core/i18n.ts';
import { domainOf } from '../../core/domain.ts';
import { lightColor } from '../../core/light-color.ts';
import { isLost } from '../../core/security.ts';
import { undoCalls } from '../../core/undo.ts';
import { motionOn } from '../../core/settings.ts';
import { press } from '../../core/lit.ts';
import { lightsOf, planOf, wrongRoom, type Plan, type PlanRoom } from './house.ts';
import { PLAN_CSS, PlanStage, type Scene } from './stage.ts';
import './plan-editor.ts';
import type { CardConfig, Hass, HassEntity } from '../../types.ts';
/* ------------------------------------------------------------------ */
/* Floor plan of the house (glasshaus-floor-plan-card)                 */
/* ------------------------------------------------------------------ */
/* The house seen from above with glass walls: each room is lit by its real lights, open doors and windows stand out. A tap on a room
 * shows its controls, a long press turns its lights on or off, a sideways drag turns the house. The rooms are Home Assistant's areas,
 * arranged by themselves until the plan is drawn in the visual editor (plan-editor.ts). */

type Tile = HTMLElement & { setConfig(c: CardConfig): void; hass: Hass };
const ALL = '*', HOLD = 480, WIDE = 620;
/** Order of the controls of a room; what is not here isn't shown */
const ORDER = ['light', 'climate', 'cover', 'fan', 'humidifier', 'media_player', 'switch', 'lock', 'vacuum', 'water_heater', 'binary_sensor'];

export const lightOf = (st: HassEntity | undefined) => {
  const rgb = lightColor(st);
  const b = st?.attributes.brightness;
  return rgb ? { rgb, level: b == null ? 1 : Math.min(1, Math.max(0, Number(b) / 255)) } : null;
};
export const openOf = (st: HassEntity | undefined): boolean | null => (isLost(st) ? null : domainOf(st!.entity_id) === 'cover' ? st!.state !== 'closed' : st!.state === 'on');
export const temperatureOf = (hass: Hass, r: PlanRoom): string => {
  const st = r.temperature ? hass.states[r.temperature] : undefined;
  const v = domainOf(r.temperature) === 'climate' ? st?.attributes.current_temperature : st?.state;
  return v == null || v === '' || !Number.isFinite(Number(v)) ? '' : `${num(v, 1)}°`;
};

export class GlasshausFloorPlanCard extends GlassBase {
  declare _plan: Plan | undefined;
  /** Floor shown (ALL: every floor side by side); the configured one until someone taps another */
  declare _floor: string | undefined;
  /** The room whose controls are open */
  declare _room: string | undefined;
  declare _stage: PlanStage<PlanRoom> | undefined;
  declare _tiles: Map<string, Tile>;
  /** What was just done, with the way to undo it */
  declare _note: { text: string; undo: () => void } | undefined;
  declare _noteTimer: ReturnType<typeof setTimeout> | undefined;
  constructor() { super(); this._tiles = new Map(); }

  /* Configuration offered when the card is added from Home Assistant: every area, arranged by itself */
  static getStubConfig(): CardConfig { return {}; }

  /* Visual editor: the plan is drawn with the finger, the form keeps the rest */
  static get editor(): EditorDef {
    return {
      custom: { option: 'rooms', tag: 'glasshaus-floor-plan-editor',
        fields: ['area', 'name', 'icon', 'kind', 'floor', 'outdoor', 'temperature', 'entities', 'navigation_path', 'places', 'x', 'y', 'w', 'h'] },
      schema: [T('title'), G([sel('floor', { floor: {} }), N('height', 200, 900, 10, 'px')]), G([B('furniture'), sel('rotation', { number: { min: -180, max: 180, step: 15, mode: 'slider', unit_of_measurement: '°' } })]), SPAN],
      labels: { floor: 'Floor shown first', furniture: 'Simple furniture in the rooms', rotation: 'Turn the house (°)', rooms: 'Rooms drawn on the plan (every area if empty)' },
    };
  }

  validate(c: CardConfig) {
    if (c.rooms === undefined || c.rooms === null) return;
    if (!Array.isArray(c.rooms)) throw new Error(t('"{option}" must be a list', { option: 'rooms' }));
    if (wrongRoom(c) >= 0) throw new Error(t('"{option}": each room needs an "area" or a "name"', { option: 'rooms' }));
  }
  setConfig(config: CardConfig) { super.setConfig(config); this._plan = undefined; }
  connectedCallback() { super.connectedCallback(); this._stage?.start(); if (this._stage) this.requestUpdate(); }
  disconnectedCallback() { super.disconnectedCallback(); this._stage?.destroy(); clearTimeout(this._noteTimer); this._note = undefined; }

  /* ---------------- The house ---------------- */
  plan(): Plan { return this._plan ||= planOf(this._hass, this._config.rooms); }
  hassChanged(old: Hass | undefined, hass: Hass) {
    /* Another light, another area, or devices that only just answered: the plan is read again */
    if (!old || (['areas', 'floors', 'devices', 'entities'] as const).some((k) => old[k] !== hass[k]) || (old.states !== hass.states && Object.keys(old.states).length !== Object.keys(hass.states).length)) {
      this._plan = undefined;
      if (old && this._config) this.requestUpdate();
    }
    this._tiles.forEach((el) => { el.hass = hass; });
  }
  watched() { return this._config ? [...new Set(this.plan().rooms.flatMap((r) => [...r.lamps.map((l) => l.id), ...r.openings.map((o) => o.id), ...r.presence, r.temperature, r.humidity]))].filter(Boolean) as string[] : []; }
  /* It shows the whole house: a voice command doesn't light it up */
  shows() { return false; }

  wide() { return (this._stage?.width || this.clientWidth) >= WIDE; }
  shownFloor(): string {
    const { floors, main } = this.plan();
    const wanted = this._floor ?? this._config.floor;
    return wanted === ALL && floors.length > 1 && this.wide() ? ALL : floors.some((f) => f.id === wanted) ? wanted! : main;
  }
  scene(): Scene<PlanRoom> {
    const { floors, rooms } = this.plan(), shown = this.shownFloor(), h = this._hass;
    return {
      rooms, floors: shown === ALL ? floors : [{ id: shown }], furniture: this._config.furniture !== false, selected: this._room,
      motion: motionOn() && !this.classList.contains('off') && !matchMedia('(prefers-reduced-motion:reduce)').matches,
      light: (id) => lightOf(h.states[id]), open: (id) => openOf(h.states[id]), temperature: (r) => temperatureOf(h, r),
      occupied: (r) => r.presence.some((id) => h.states[id]?.state === 'on'),
    };
  }
  bind() {
    const drawing = this.shadowRoot!.querySelector<SVGSVGElement>('svg.plan');
    if (this._stage && this._stage.svg !== drawing) { this._stage.destroy(); this._stage = undefined; }
    if (!drawing) return;
    if (!this._stage) {
      let wide = this.wide();
      this._stage = new PlanStage<PlanRoom>(drawing, () => { if (wide !== this.wide()) { wide = !wide; this.requestUpdate(); } });
      this._stage.turn += this.offset();
      this._turned = this.offset();
      this.gestures(drawing, this._stage);
    }
    /* The angle was changed in the editor */
    if (this._turned !== this.offset()) { this._stage.turn += this.offset() - this._turned!; this._turned = this.offset(); }
    this._stage.show(this.scene());
  }
  declare _turned: number | undefined;
  private offset() { return ((Number(this._config.rotation) || 0) * Math.PI) / 180; }

  /* ---------------- Fingers ---------------- */
  /* Tap: the room's controls; long press: its lights; sideways: the house turns (up and down scrolls the page) */
  private gestures(el: SVGSVGElement, stage: PlanStage<PlanRoom>) {
    let g: { id: number; x: number; y: number; turn: number; room?: PlanRoom; moved: boolean; turning: boolean; held: boolean; timer: ReturnType<typeof setTimeout> } | undefined;
    el.addEventListener('pointerdown', (e) => {
      if (e.button || g) return;
      const { room } = stage.pick(e);
      g = { id: e.pointerId, x: e.clientX, y: e.clientY, turn: stage.turn, room, moved: false, turning: false, held: false,
        timer: setTimeout(() => { if (g && !g.moved && g.room) { g.held = true; navigator.vibrate?.(12); this.toggleLights([g.room], g.room.name); } }, HOLD) };
    });
    el.addEventListener('pointermove', (e) => {
      if (!g) { if (e.pointerType === 'mouse') this.hover(stage.pick(e).room?.key); return; }
      if (e.pointerId !== g.id) return;
      const dx = e.clientX - g.x;
      if (!g.moved && Math.hypot(dx, e.clientY - g.y) > 7) {
        g.moved = true; clearTimeout(g.timer);
        g.turning = !g.held && Math.abs(dx) > Math.abs(e.clientY - g.y);
        if (g.turning) { el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing'; }
      }
      if (g.turning) { stage.turn = g.turn - (dx / Math.min(stage.width || 1, 700)) * 2.6; stage.wake(); }
    });
    const end = (e: PointerEvent) => {
      if (!g || e.pointerId !== g.id) return;
      const { moved, held, room, timer } = g;
      clearTimeout(timer); g = undefined; el.style.cursor = '';
      if (e.type === 'pointerup' && !moved && !held) this.open(room?.key);
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('pointerleave', (e) => { this.hover(undefined); if (g && !g.turning) end(new PointerEvent('pointercancel', { pointerId: e.pointerId })); });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  private hover(key: string | undefined) {
    const s = this._stage;
    if (!s?.scene || s.scene.hover === key) return;
    s.scene.hover = key; s.svg.classList.toggle('room', !!key); s.wake();
  }
  open(key: string | undefined) {
    this._room = this._room === key ? undefined : key;
    this._opened = performance.now();
    this.redraw();
    /* On a phone the controls come under the plan: brought into view when they start below the screen */
    if (this._room) this.updateComplete.then(() => this.shadowRoot!.querySelector('.rh')?.scrollIntoView({ block: 'nearest', behavior: motionOn() ? 'smooth' : 'auto' }));
  }
  /** The controls can appear right under the finger: the end of the same tap must not change them */
  declare _opened: number | undefined;
  private guard = { handleEvent: (e: Event) => { if (performance.now() - (this._opened || 0) < 400) { e.stopPropagation(); e.preventDefault(); } }, capture: true };

  /* ---------------- Lights ---------------- */
  toggleLights(rooms: PlanRoom[], name: string) {
    const h = this._hass, ids = lightsOf(h, rooms).filter((id) => !isLost(h.states[id])), on = ids.filter((id) => h.states[id].state === 'on');
    const target = on.length ? on : ids;
    if (!target.length) { this.say(t('No light in this room')); return; }
    const before = h.states;
    h.callService('light', on.length ? 'turn_off' : 'turn_on', { entity_id: target });
    this.say(`${name}${t(': ')}${on.length ? plural(target.length, '{n} light turned off', '{n} lights turned off') : plural(target.length, '{n} light turned on', '{n} lights turned on')}`,
      () => undoCalls(before, target, this._hass).forEach(([domain, service, data]) => { this._hass.callService(domain, service, data); }));
  }
  private say(text: string, undo?: () => void) {
    clearTimeout(this._noteTimer);
    this._note = { text, undo: undo as () => void };
    this._noteTimer = setTimeout(() => { this._note = undefined; this.redraw(); }, 5000);
    this.redraw();
  }

  css() {
    const height = Math.max(160, Number(this._config.height) || 0);
    return `:host{container-type:inline-size}${PLAN_CSS}
    .card{padding:14px}
    /* The light around the house fades out in the card, without an edge */
    .plan{overflow:visible}
    .hd{display:flex;align-items:center;gap:8px;position:relative;z-index:1;min-height:40px}.hd .name{flex:1;min-width:0;padding-left:4px}
    .floors{display:flex;gap:4px;min-width:0;overflow-x:auto;scrollbar-width:none;background:var(--_chip);border-radius:999px;padding:3px}.floors::-webkit-scrollbar{display:none}
    .floors button{flex:none;min-height:34px;padding:0 13px;border:0;border-radius:999px;background:none;color:var(--_muted);font:inherit;font-size:13px;font-weight:600;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background .25s,color .25s}
    .floors button[aria-pressed=true]{background:var(--_btn);color:var(--_btnT);box-shadow:inset 0 0 0 1px var(--_stroke)}
    button:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
    .hd .rb{width:40px;height:40px}.hd.bare{position:absolute;right:14px;top:14px}
    .stage{position:relative;height:${this._config.height ? `${height}px` : 'clamp(260px,78cqi,440px)'};margin:0 -6px}
    /* The rooms one by one, for a keyboard or a screen reader: hidden until focused */
    .keys button{position:absolute;left:8px;bottom:8px;z-index:2;min-height:36px;padding:0 14px;border-radius:999px;border:1px solid var(--_stroke);background:var(--_accent);color:var(--_accentT);font:inherit;font-size:13px;font-weight:600}
    .keys button:not(:focus){width:1px;height:1px;min-height:0;padding:0;border:0;overflow:hidden;clip-path:inset(50%)}
    .pane{animation:fp-in .3s cubic-bezier(.2,.8,.2,1)}@keyframes fp-in{from{opacity:0;transform:translateY(8px)}}
    .rh{scroll-margin:90px;display:flex;align-items:center;gap:12px;margin:4px 0 12px}.rh .t{flex:1;min-width:0}.rh .lbl{margin-top:2px;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
    .rh .rb{width:40px;height:40px}
    .tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:10px}
    .tiles>*{min-width:0}.empty{padding:10px 4px}
    .say{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);z-index:3;display:flex;align-items:center;gap:6px;width:max-content;max-width:calc(100% - 20px);min-height:44px;padding:4px 6px 4px 16px;border-radius:999px;font-size:13px;font-weight:600;
      background:var(--gh-popup-background,var(--card-background-color,#222));border:1px solid var(--_stroke);box-shadow:0 8px 24px var(--_shadow);animation:fp-say .25s ease-out}@keyframes fp-say{from{opacity:0}}
    .say.only{padding-right:16px}.say button{flex:none;min-height:36px;padding:0 14px;border-radius:999px;border:0;background:var(--_accent);color:var(--_accentT);font:inherit;cursor:pointer}
    @container (max-width:420px){.floors button{padding:0 10px}}
    /* Room beside the plan for the controls */
    @container (min-width:760px){.open{display:grid;grid-template-columns:minmax(0,1fr) min(340px,40%);gap:18px;align-items:center}.open .pane{max-height:${this._config.height ? `${height}px` : '440px'};overflow:auto;scrollbar-width:thin}}`;
  }

  private tile(entity: string): Tile {
    let el = this._tiles.get(entity);
    if (!el) {
      el = document.createElement('glasshaus-tile-card') as unknown as Tile;
      el.setConfig({ type: 'custom:glasshaus-tile-card', entity, height: 100 });
      this._tiles.set(entity, el);
    }
    el.hass = this._hass;
    return el;
  }
  private summary(r: PlanRoom): string {
    const h = this._hass, humidity = r.humidity && Number(h.states[r.humidity]?.state);
    const on = r.lamps.filter((l) => h.states[l.id]?.state === 'on').length, open = r.openings.filter((o) => openOf(h.states[o.id])).length;
    return [temperatureOf(h, r), humidity && Number.isFinite(humidity) ? pct(num(humidity)) : '', on ? plural(on, '{n} light on', '{n} lights on') : '', open ? t('{n} open', { n: open }) : ''].filter(Boolean).join(' · ');
  }
  /* The controls of the room that was tapped */
  private pane(r: PlanRoom) {
    const rank = (id: string) => ORDER.indexOf(domainOf(id));
    const ids = r.devices.filter((id) => rank(id) >= 0 && this._hass.states[id]).sort((a, b) => rank(a) - rank(b));
    const on = r.lamps.some((l) => this._hass.states[l.id]?.state === 'on'), text = this.summary(r), path = r.config.navigation_path;
    return html`<div class="pane" role="group" aria-label=${r.name} @pointerdown=${this.guard} @click=${this.guard}>
      <div class="rh"><div class="ic">${icon(r.icon)}</div>
        <div class="t"><div class="name">${r.name}</div>${text ? html`<div class="lbl m" aria-live="polite">${text}</div>` : nothing}</div>
        ${r.lamps.length > 1 ? html`<button class="rb ${on ? 'on' : ''}" aria-label=${on ? t('Turn off the lights') : t('Turn on the lights')} title=${on ? t('Turn off the lights') : t('Turn on the lights')} @click=${() => this.toggleLights([r], r.name)}>${icon(on ? 'mdi:lightbulb-group' : 'mdi:lightbulb-group-outline')}</button>` : nothing}
        ${path ? html`<button class="rb" aria-label=${t('Open the room view')} title=${t('Open the room view')} @click=${() => navigate(path)}>${icon('mdi:arrow-top-right')}</button>` : nothing}
        <button class="rb" aria-label=${t('Close')} @click=${() => this.open(undefined)}>${icon('mdi:close')}</button></div>
      ${ids.length ? html`<div class="tiles">${ids.map((id) => this.tile(id))}</div>` : html`<div class="lbl m empty">${t('No device in this room. Give it one in Home Assistant, or in the card\'s editor.')}</div>`}</div>`;
  }

  template() {
    const { floors, rooms } = this.plan(), heading = this._config.title;
    if (!rooms.length) {
      return html`<div class="card">${heading ? html`<div class="hd"><div class="name">${heading}</div></div>` : nothing}
        <div class="lbl m empty">${t('No room yet. Create areas in Home Assistant (Settings > Areas) and they appear here.')}</div></div>`;
    }
    const shown = this.shownFloor(), here = rooms.filter((r) => shown === ALL || r.floor === shown), room = here.find((r) => r.key === this._room);
    if (!room) this._room = undefined;
    const pick = (id: string) => { this._floor = id; this.redraw(); };
    const choices = floors.length > 1 ? [...floors, ...(this.wide() ? [{ id: ALL, name: t('floors|All') }] : [])] : [];
    return html`<div class="card">
      <div class="hd ${heading || choices.length ? '' : 'bare'}">${heading ? html`<div class="name">${heading}</div>` : nothing}
        ${choices.length ? html`<div class="floors" role="group" aria-label=${t('Floor')}>${choices.map((f) => html`<button aria-pressed=${String(f.id === shown)} @click=${() => pick(f.id)}>${f.name}</button>`)}</div>${heading ? nothing : html`<div style="flex:1"></div>`}` : nothing}
        <button class="rb" aria-label=${t('Turn the house')} title=${t('Turn the house')} @click=${() => { if (this._stage) { this._stage.turn += Math.PI / 2; this._stage.wake(); } }}>${icon('mdi:rotate-right')}</button></div>
      <div class=${room ? 'open' : ''}><div class="stage"><svg class="plan" aria-hidden="true"></svg>
        <div class="keys">${here.map((r) => html`<button aria-expanded=${String(r === room)} @focus=${() => this.hover(r.key)} @blur=${() => this.hover(undefined)} @click=${() => this.open(r.key)}>${[r.name, this.summary(r)].filter(Boolean).join(', ')}</button>`)}</div>
        ${this._note ? html`<div class="say ${this._note.undo ? '' : 'only'}" role="status"><span>${this._note.text}</span>${this._note.undo ? html`<button ${press(() => { this._note?.undo(); this._note = undefined; this.redraw(); })}>${t('Undo')}</button>` : nothing}</div>` : nothing}</div>
      ${room ? this.pane(room) : nothing}</div></div>`;
  }
  getCardSize() { return 8; }
}
