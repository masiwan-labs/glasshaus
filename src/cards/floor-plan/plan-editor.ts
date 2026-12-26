import { LitElement, html, nothing, unsafeCSS } from 'lit';
import { BASE_CSS } from '../../core/styles.ts';
import { G, I, T, localizeSchema, clean, opts, sel, SELECT } from '../../core/editor.ts';
import { icon } from '../../core/utils.ts';
import { t } from '../../core/i18n.ts';
import { SIDES, STEP, arrange, clamp, collide, lineOf, moveLine, openingAt, snap, swap, type Lamp, type Line, type Opening, type Side } from './geometry.ts';
import { KINDS, planOf, toConfig, type Plan, type PlanRoom, type RoomConfig } from './house.ts';
import { PLAN_CSS, PlanStage, handlesOf, type Photo } from './stage.ts';
import type { CardConfig, Hass } from '../../types.ts';
/* ------------------------------------------------------------------ */
/* Drawing the plan, in the card's visual editor                       */
/* ------------------------------------------------------------------ */
/* The plan seen from straight above, on a grid. A room is dragged to its place, a wall takes its neighbours along, and what is in the
 * room (lights, doors, windows) is put where it really is. Every gesture gives a complete list of rooms ("option-changed"), so the YAML
 * stays readable and nothing is hidden. A photo of the real plan can lie under the grid: it stays in the page, never in Home Assistant. */

const KIND_TEXT: Record<string, string> = {
  living: 'Living room', kitchen: 'Kitchen', dining: 'Dining room', bed: 'Bedroom', bath: 'Bathroom', office: 'Office', hall: 'Hallway or stairs', laundry: 'Laundry room', closet: 'Walk-in closet',
  garage: 'Garage', garden: 'Garden or terrace', other: 'Other room',
};
const ROOM_FORM = [G([T('name'), I('icon')]), sel('kind', SELECT(opts([['auto', 'Automatic'], ...KINDS.map((k): [string, string] => [k, KIND_TEXT[k]])])))];
const ROOM_DEVICES = [sel('outdoor', { boolean: {} }), sel('temperature', { entity: { domain: ['sensor', 'climate'] } }), sel('entities', { entity: { multiple: true } }), sel('navigation_path', { navigation: {} })];
const FORM_TEXT: Record<string, string> = { name: 'Name', icon: 'Icon', kind: 'Kind of room (its furniture)', floor: 'Floor', outdoor: 'Outside (no walls)', temperature: 'Temperature sensor', entities: 'Other devices in this room', navigation_path: 'Room view (e.g. /home/living-room)' };
const FORM = [...ROOM_FORM, ...ROOM_DEVICES], FORM_FLOORS = [...ROOM_FORM, sel('floor', { floor: {} }), ...ROOM_DEVICES];

type Grab = { id: number; x: number; y: number; px: number; py: number; moved: boolean; before: RoomConfig[] } & (
  { what: 'room'; room: PlanRoom; ox: number; oy: number; over?: PlanRoom } | { what: 'wall'; lines: { side: Side; line: Line }[] }
  | { what: 'lamp'; lamp: Lamp } | { what: 'opening'; opening: Opening } | { what: 'photo'; ox: number; oy: number } | { what: 'none' });
const copy = (list: RoomConfig[]): RoomConfig[] => list.map((r) => ({ ...r, ...(r.places ? { places: { ...r.places } } : {}) }));
const near = (v: number) => Math.round(v * 100) / 100;

export class GlasshausFloorPlanEditor extends LitElement {
  static styles = unsafeCSS(`${BASE_CSS}${PLAN_CSS}
    :host{margin:0 0 20px}
    .bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px}.bar b{flex:1;font-size:14px;font-weight:600}
    .rb{width:40px;height:40px}.rb:disabled{opacity:.4;cursor:default}
    .chip{display:inline-flex;align-items:center;gap:7px;min-height:38px;padding:0 14px;border-radius:999px;border:1px solid var(--_stroke);background:var(--_btn);color:var(--_btnT);font:inherit;font-size:13px;font-weight:600;cursor:pointer;-webkit-tap-highlight-color:transparent}
    .chip ha-icon{--mdc-icon-size:18px}.chip.on{background:var(--_accent);color:var(--_accentT);border-color:transparent}
    button:focus-visible,.chip:focus-within,svg:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
    svg.plan{outline:none}svg.plan:focus-visible{box-shadow:inset 0 0 0 2px var(--_accent)}
    .stage{position:relative;height:clamp(280px,80cqi,420px);border:1px solid var(--_stroke);border-radius:20px;overflow:hidden;background:var(--_chip)}
    :host{container-type:inline-size}
    .hint{margin:8px 2px 0;font-size:13px;line-height:1.4;color:var(--_muted)}
    .chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
    .say{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);width:max-content;max-width:calc(100% - 20px);padding:9px 16px;border-radius:999px;font-size:13px;font-weight:600;background:var(--gh-popup-background,var(--card-background-color,#222));border:1px solid var(--_stroke);pointer-events:none}
    .box{margin-top:14px;padding:14px;border:1px solid var(--_stroke);border-radius:20px}.box .bar{margin-bottom:12px}
    label.range{display:flex;align-items:center;gap:12px;margin-top:10px;font-size:13px}label.range input{flex:1;accent-color:var(--_accent);min-height:32px}
    input[type=file]{position:absolute;width:1px;height:1px;opacity:0}`);
  declare _hass: Hass | undefined;
  declare _config: CardConfig | undefined;
  declare _plan: Plan | undefined;
  declare _floor: string | undefined;
  declare _selected: string | undefined;
  declare _stage: PlanStage<PlanRoom> | undefined;
  declare _photos: Map<string, Photo>;
  declare _movePhoto: boolean;
  declare _past: (RoomConfig[] | undefined)[];
  declare _future: (RoomConfig[] | undefined)[];
  declare _grab: Grab | undefined;
  /** The room whose form is being typed in: one undo for the whole text */
  declare _typing: string | undefined;
  declare _say: string | undefined;
  declare _sayTimer: ReturnType<typeof setTimeout> | undefined;
  constructor() { super(); this._photos = new Map(); this._past = []; this._future = []; this._movePhoto = false; }

  set hass(h: Hass) {
    const old = this._hass; this._hass = h;
    if (!old || old.areas !== h.areas || old.floors !== h.floors || old.entities !== h.entities) { this.read(); this.requestUpdate(); }
  }
  set config(value: CardConfig) {
    if (this._config?.rooms === value.rooms && this._plan) { this._config = value; return; }
    this._config = value; this.read(); this.requestUpdate();
  }
  disconnectedCallback() { super.disconnectedCallback(); this._stage?.destroy(); this._stage = undefined; clearTimeout(this._sayTimer); }
  connectedCallback() { super.connectedCallback(); this.requestUpdate(); }

  /* ---------------- The rooms ---------------- */
  /* A room being dragged is not taken away from the finger by an update */
  private read() { if (this._hass && this._config && !this._grab) this._plan = planOf(this._hass, this._config.rooms); }
  private get rooms() { return this._plan?.rooms || []; }
  private get floor() { const list = this._plan?.floors || []; return list.some((f) => f.id === this._floor) ? this._floor! : this._plan?.main ?? ''; }
  private get here() { return this.rooms.filter((r) => r.floor === this.floor); }
  private get chosen() { return this.here.find((r) => r.key === this._selected); }
  private send(rooms: RoomConfig[] | undefined) {
    this._config = { ...this._config, rooms };
    this.read(); this.requestUpdate();
    this.dispatchEvent(new CustomEvent('option-changed', { detail: { value: rooms } }));
  }
  private commit(rooms: RoomConfig[], typing?: string) {
    if (!typing || typing !== this._typing) { this._past.push(this._config!.rooms); this._future = []; }
    if (this._past.length > 60) this._past.shift();
    this._typing = typing;
    /* A room that was just added has found its place: written like the others */
    this.send(toConfig(planOf(this._hass!, rooms).rooms));
  }
  private travel(from: (RoomConfig[] | undefined)[], to: (RoomConfig[] | undefined)[]) {
    if (!from.length) return;
    to.push(this._config!.rooms); this._typing = undefined; this.send(from.pop());
  }
  private note(text: string) { clearTimeout(this._sayTimer); this._say = text; this._sayTimer = setTimeout(() => { this._say = undefined; this.requestUpdate(); }, 3500); this.requestUpdate(); }

  private addRoom(room: RoomConfig) {
    const floor = this.floor && (!room.area || this._hass!.areas?.[room.area]?.floor_id !== this.floor) ? { floor: this.floor } : {};
    this._selected = room.area || room.name;
    this.commit([...toConfig(this.rooms), { ...room, ...floor }]);
  }
  private addOther() {
    let name = t('New room');
    for (let i = 2; this.rooms.some((r) => r.key === name); i++) name = `${t('New room')} ${i}`;
    this.addRoom({ name });
  }
  private edit(room: PlanRoom, ev: CustomEvent) {
    ev.stopPropagation();
    const list = toConfig(this.rooms), i = this.rooms.indexOf(room), next = clean({ ...list[i], ...ev.detail.value }) as RoomConfig;
    if (next.kind === 'auto') delete next.kind;
    if (next.outdoor === (planOf(this._hass!, [{ ...next, outdoor: undefined }]).rooms[0]?.outdoor ?? false)) delete next.outdoor;
    /* A room without an area is known by its name: it can't be empty */
    if (!next.area && !next.name) return;
    if (next.floor !== list[i].floor) {
      /* On another floor, it finds a free place again */
      delete next.x; delete next.y;
      if (next.floor === this._hass!.areas?.[next.area || '']?.floor_id) delete next.floor;
      this._floor = next.floor || this._hass!.areas?.[next.area || '']?.floor_id || undefined;
    }
    list[i] = next;
    this._selected = next.area || next.name;
    this.commit(list, `form ${i}`);
  }

  /* ---------------- Fingers ---------------- */
  private down = (e: PointerEvent) => {
    const stage = this._stage;
    if (!stage || e.button || this._grab) return;
    const h = stage.pick(e), sel = this.chosen;
    if (!h.view) return;
    stage.svg.setPointerCapture(e.pointerId);
    const base = { id: e.pointerId, x: h.x, y: h.y, px: h.p, py: h.q, moved: false, before: copy(toConfig(this.rooms)) };
    const photo = this._photos.get(this.floor);
    if (this._movePhoto && photo) { this._grab = { ...base, what: 'photo', ox: photo.x, oy: photo.y }; return; }
    if (sel) {
      /* The closest handle under the finger, with room for a thumb */
      const away = (x: number, y: number) => { const [a, b] = h.view!.at(x, y); return Math.hypot(a - h.p, b - h.q); };
      const list: { d: number; take: () => Grab }[] = [
        ...sel.lamps.map((lamp) => ({ d: away(sel.x + lamp.u * sel.w, sel.y + lamp.v * sel.h), take: (): Grab => ({ ...base, what: 'lamp', lamp }) })),
        ...sel.openings.map((opening) => { const a = openingAt(sel, opening); return { d: a.dir === 'h' ? away(a.p, a.c) : away(a.c, a.p), take: (): Grab => ({ ...base, what: 'opening', opening }) }; }),
        ...handlesOf(sel).map((k) => ({ d: away(k.x, k.y), take: (): Grab => ({ ...base, what: 'wall', lines: k.sides.map((side) => ({ side, line: lineOf(sel, side, this.here) })) }) })),
      ].sort((a, b) => a.d - b.d);
      if (list[0].d < (e.pointerType === 'mouse' ? 13 : 22)) { this._grab = list[0].take(); stage.frozen = true; return; }
    }
    if (h.room) {
      this._grab = { ...base, what: 'room', room: h.room, ox: h.room.x, oy: h.room.y }; stage.frozen = true;
      if (this._selected !== h.room.key) { this._selected = h.room.key; this.requestUpdate(); }
    } else { this._grab = { ...base, what: 'none' }; if (sel) { this._selected = undefined; this.requestUpdate(); } }
  };
  private move = (e: PointerEvent) => {
    const g = this._grab, stage = this._stage, sel = this.chosen;
    if (!g || !stage || e.pointerId !== g.id) return;
    const h = stage.pick(e);
    if (!g.moved && Math.hypot(h.p - g.px, h.q - g.py) < 7) return;
    g.moved = true;
    /* Measured from this floor's view, even when the finger leaves it */
    const [x, y] = stage.views[0].back(h.p, h.q), dx = x - g.x, dy = y - g.y;
    if (g.what === 'photo') { const p = this._photos.get(this.floor)!; p.x = g.ox + dx; p.y = g.oy + dy; }
    else if (g.what === 'room') {
      g.room.x = snap(g.ox + dx); g.room.y = snap(g.oy + dy);
      g.over = this.here.find((q) => q !== g.room && x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h);
      stage.scene!.hover = g.over?.key;
    } else if (g.what === 'wall') g.lines.forEach(({ side, line }) => moveLine(line, side === 'w' || side === 'e' ? dx : dy, this.here));
    else if (sel && g.what === 'lamp') { g.lamp.u = clamp(near((x - sel.x) / sel.w), 0.05, 0.95); g.lamp.v = clamp(near((y - sel.y) / sel.h), 0.05, 0.95); }
    else if (sel && g.what === 'opening') {
      const u = clamp(near((x - sel.x) / sel.w), 0, 1), v = clamp(near((y - sel.y) / sel.h), 0, 1);
      const away: Record<Side, number> = { n: Math.abs(y - sel.y), s: Math.abs(y - sel.y - sel.h), w: Math.abs(x - sel.x), e: Math.abs(x - sel.x - sel.w) };
      g.opening.side = [...SIDES].sort((a, b) => away[a] - away[b])[0];
      g.opening.at = g.opening.side === 'n' || g.opening.side === 's' ? u : v;
    }
    stage.wake();
  };
  private up = (e: PointerEvent) => {
    const g = this._grab, stage = this._stage, sel = this.chosen;
    if (!g || !stage || e.pointerId !== g.id) return;
    this._grab = undefined; stage.frozen = false; stage.scene!.hover = undefined;
    if (!g.moved || g.what === 'none' || g.what === 'photo') { stage.wake(); return; }
    if (e.type === 'pointercancel') { this.read(); this.requestUpdate(); return; }
    if (g.what === 'room' && this.here.some((q) => q !== g.room && collide(q, g.room))) {
      g.room.x = g.ox; g.room.y = g.oy;
      if (g.over) { swap(g.room, g.over); this.note(t('{a} and {b} have swapped places', { a: g.room.name, b: g.over.name })); } else { this.note(t('Not enough room here')); stage.wake(); return; }
    }
    if (sel && (g.what === 'lamp' || g.what === 'opening')) {
      const [id, at]: [string, [number, number] | [Side, number]] = g.what === 'lamp' ? [g.lamp.id, [g.lamp.u, g.lamp.v]] : [g.opening.id, [g.opening.side, g.opening.at]];
      sel.config = { ...sel.config, places: { ...sel.config.places, [id]: at } };
    }
    this.commit(toConfig(this.rooms));
  };
  /* The arrows move the chosen room */
  private key = (e: KeyboardEvent) => {
    const d = ({ ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] } as Record<string, [number, number]>)[e.key], r = this.chosen;
    if (!d || !r) return;
    e.preventDefault();
    const to = { ...r, x: r.x + d[0], y: r.y + d[1] };
    if (this.here.some((q) => q !== r && collide(q, to))) { this.note(t('Not enough room here')); return; }
    r.x = to.x; r.y = to.y; this.commit(toConfig(this.rooms), `move ${r.key}`);
  };

  /* ---------------- Photo ---------------- */
  private choosePhoto(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0], floor = this.floor;
    if (!file) return;
    const url = URL.createObjectURL(file), image = new Image();
    image.onload = () => {
      /* Made smaller: a phone's photo would slow each redraw down */
      const k = Math.min(1, 1600 / Math.max(image.width, image.height)), canvas = document.createElement('canvas');
      canvas.width = Math.round(image.width * k); canvas.height = Math.round(image.height * k);
      canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      const ratio = canvas.height / canvas.width;
      this._photos.set(floor, { src: canvas.toDataURL('image/jpeg', 0.85), x: 0, y: 0, w: ratio > 1 ? 10 / ratio : 10, ratio, opacity: 0.7 });
      this.requestUpdate();
    };
    image.onerror = () => { URL.revokeObjectURL(url); this.note(t('This image can\'t be opened')); };
    image.src = url;
  }
  private photoBox() {
    const p = this._photos.get(this.floor);
    const range = (label: string, min: number, max: number, step: number, value: number, set: (v: number) => void) => html`<label class="range"><span>${label}</span><input type="range" min=${min} max=${max} step=${step} .value=${String(value)}
      @input=${(e: Event) => { set(Number((e.target as HTMLInputElement).value)); this._stage?.wake(); }}></label>`;
    if (!p) return html`<label class="chip">${icon('mdi:image-outline')}${t('Photo of your plan')}<input type="file" accept="image/*" @change=${this.choosePhoto}></label>`;
    return html`<div class="box" style="flex:1 1 100%"><div class="bar" style="margin:0"><b>${t('Photo of your plan')}</b>
        <button type="button" class="chip ${this._movePhoto ? 'on' : ''}" aria-pressed=${String(this._movePhoto)} @click=${() => { this._movePhoto = !this._movePhoto; this.requestUpdate(); }}>${icon('mdi:cursor-move')}${t('Move the photo')}</button>
        <button type="button" class="rb" aria-label=${t('Remove the photo')} title=${t('Remove the photo')} @click=${() => { this._photos.delete(this.floor); this._movePhoto = false; this.requestUpdate(); }}>${icon('mdi:trash-can-outline')}</button></div>
      ${range(t('Visibility'), 0.1, 1, 0.05, p.opacity, (v) => { p.opacity = v; })}${range(t('Size'), 4, 30, 0.1, p.w, (v) => { p.x -= (v - p.w) / 2; p.y -= ((v - p.w) * p.ratio) / 2; p.w = v; })}
      <p class="hint">${t('It lies under the grid to help you draw. It stays on this screen and is not saved.')}</p></div>`;
  }

  protected updated() {
    const drawing = this.renderRoot.querySelector<SVGSVGElement>('svg.plan');
    if (this._stage && this._stage.svg !== drawing) { this._stage.destroy(); this._stage = undefined; }
    if (!drawing || !this._hass) return;
    this._stage ||= new PlanStage<PlanRoom>(drawing);
    this._stage.show({
      rooms: this.rooms, floors: [{ id: this.floor }], furniture: false, edit: true, still: this._movePhoto, selected: this._selected, photo: this._photos.get(this.floor),
      motion: !matchMedia('(prefers-reduced-motion:reduce)').matches, light: () => null, open: () => false, temperature: () => '', occupied: () => false,
    });
  }
  protected render() {
    if (!this._hass || !this._plan) return nothing;
    const { floors, spare } = this._plan, room = this.chosen;
    const button = (label: string, name: string, click: () => void, disabled = false) => html`<button type="button" class="rb" aria-label=${label} title=${label} ?disabled=${disabled} @click=${click}>${icon(name)}</button>`;
    return html`<div class="bar"><b>${t('Plan of the house')}</b>
        ${button(t('Undo'), 'mdi:undo', () => this.travel(this._past, this._future), !this._past.length)}${button(t('Redo'), 'mdi:redo', () => this.travel(this._future, this._past), !this._future.length)}
        ${button(t('Arrange the rooms by themselves'), 'mdi:auto-fix', () => { arrange(this.here); this.commit(toConfig(this.rooms)); }, !this.here.length)}</div>
      ${floors.length > 1 ? html`<div class="bar" role="group" aria-label=${t('Floor')}>${floors.map((f) => html`<button type="button" class="chip ${f.id === this.floor ? 'on' : ''}" aria-pressed=${String(f.id === this.floor)}
        @click=${() => { this._floor = f.id; this._selected = undefined; this._movePhoto = false; this.requestUpdate(); }}>${f.name}</button>`)}</div>` : nothing}
      <div class="stage"><svg class="plan flat" tabindex="0" role="application" aria-label=${t('Plan of the house')} @pointerdown=${this.down} @pointermove=${this.move} @pointerup=${this.up} @pointercancel=${this.up} @keydown=${this.key} @contextmenu=${(e: Event) => e.preventDefault()}></svg>
        ${this._say ? html`<div class="say" role="status">${this._say}</div>` : nothing}</div>
      <p class="hint">${this._movePhoto ? t('Drag the photo to line it up with the grid.') : room ? t('Drag the round handles to move the walls, the yellow dots to place the lights, the orange squares for doors and windows.') : t('Tap a room to change it. Drag it to move it: onto another one, they swap places.')}</p>
      <div class="chips">${spare.map((a) => html`<button type="button" class="chip" @click=${() => this.addRoom({ area: a.area })}>${icon('mdi:plus')}${a.name}</button>`)}
        <button type="button" class="chip" @click=${() => this.addOther()}>${icon('mdi:plus')}${t('Other room')}</button>${this.photoBox()}</div>
      ${room ? html`<div class="box"><div class="bar"><b>${room.name}</b>${button(t('Take it off the plan'), 'mdi:trash-can-outline', () => { this._selected = undefined; this.commit(toConfig(this.rooms.filter((r) => r !== room))); })}</div>
        <ha-form .hass=${this._hass} .schema=${localizeSchema(floors.length > 1 || Object.keys(this._hass.floors || {}).length > 1 ? FORM_FLOORS : FORM)} .data=${{ ...room.config, kind: room.config.kind || 'auto', outdoor: room.outdoor, floor: room.floor || undefined }}
          .computeLabel=${(s: { name: string }) => t(FORM_TEXT[s.name] || s.name)} @value-changed=${(e: CustomEvent) => this.edit(room, e)}></ha-form></div>` : nothing}`;
  }
}
if (!customElements.get('glasshaus-floor-plan-editor')) customElements.define('glasshaus-floor-plan-editor', GlasshausFloorPlanEditor);
declare global {
  interface HTMLElementTagNameMap { 'glasshaus-floor-plan-editor': GlasshausFloorPlanEditor }
}
