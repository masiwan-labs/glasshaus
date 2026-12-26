import { esc } from '../../core/utils.ts';
import { STEP, boundsOf, collide, openingAt, wallsOf, type Box, type Room, type Side, type Wall } from './geometry.ts';
import type { Rgb } from '../../core/light-color.ts';
/* ------------------------------------------------------------------ */
/* The drawing of the plan, for the card and for its editor             */
/* ------------------------------------------------------------------ */
/* One SVG, redrawn as text while something moves and left alone otherwise. No blur and no filter: gradients only, light enough for old
   tablets. The house is seen from above, tilted (the card) or flat (the editor): the same drawing, only the angles change. */

/** Height of the walls, in squares */
const H = 0.95;
const TILT = 0.88, TURN = -0.62;
export interface Photo { src: string; x: number; y: number; w: number; ratio: number; opacity: number }
export interface Scene<R extends Room = Room> {
  floors: { id: string; name?: string }[];
  rooms: R[];
  /** What each light gives: its colour and its strength (0 to 1); null when off */
  light: (id: string) => { rgb: Rgb; level: number } | null;
  /** true: open; null: the sensor doesn't answer */
  open: (id: string) => boolean | null;
  temperature: (r: R) => string;
  occupied: (r: R) => boolean;
  furniture: boolean;
  motion: boolean;
  selected?: string;
  hover?: string;
  /** Flat view with handles, to draw the plan */
  edit?: boolean;
  /** The photo is being moved: no handles */
  still?: boolean;
  photo?: Photo;
}
type Vec = [number, number];
export interface View {
  floor: string; X: number; Y: number; W: number; Hh: number; s: number; ex: Vec; ey: Vec; ez: Vec; o: Vec; sin: number; cos: number;
  /** Plan to screen, and back (on the ground) */
  at: (x: number, y: number, z?: number) => Vec; back: (px: number, py: number) => Vec;
}

/** The colours of the drawing, from the theme's; .light is set by the stage when the theme's text is dark */
export const PLAN_CSS = `
.plan{--fp-floor:color-mix(in srgb,var(--_accent) 12%,rgba(255,255,255,.05));--fp-pane:color-mix(in srgb,var(--_accent) 28%,#fff);--fp-pane-a:.13;--fp-rim:rgba(255,255,255,.62);
  --fp-box:#fff;--fp-box-a:.16;--fp-slab:rgba(255,255,255,.16);--fp-under:rgba(0,0,0,.45);--fp-halo:var(--gh-popup-background,var(--primary-background-color,#111));--fp-line:var(--_stroke);
  position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;cursor:grab}
.plan.light{--fp-floor:color-mix(in srgb,var(--_accent) 13%,rgba(255,255,255,.35));--fp-pane:color-mix(in srgb,var(--_accent) 42%,#a9bbd6);--fp-pane-a:.2;--fp-rim:color-mix(in srgb,var(--_accent) 14%,#fff);
  --fp-box-a:.62;--fp-slab:color-mix(in srgb,var(--_accent) 30%,rgba(90,110,150,.3));--fp-under:color-mix(in srgb,var(--_accent) 25%,rgba(40,55,90,.22));--fp-line:rgba(var(--_fg),.16)}
.plan.light.flat{--fp-rim:color-mix(in srgb,var(--_accent) 40%,#8a94ad)}
.plan.room{cursor:pointer}.plan.flat{touch-action:none;cursor:default}
.plan text{font-family:inherit;pointer-events:none}`;

const r2 = (v: number) => Math.round(v * 100) / 100;
const points = (list: Vec[]) => list.map((p) => `${r2(p[0])},${r2(p[1])}`).join(' ');
const matrix = (u: Vec, v: Vec, o: Vec) => `matrix(${[...u, ...v, ...o].map((k) => Math.round(k * 1000) / 1000).join(' ')})`;
const THIN = 'vector-effect="non-scaling-stroke"';
const WIDTH = { window: 1.3, door: 1, garage: 2.4 };

/* Simple furniture that tells what the room is: [x, y, width, depth, top, bottom]. Nothing that would not fit. */
type Block = [number, number, number, number, number, number];
const furniture = (r: Room): Block[] => {
  const { w, h } = r, out: Block[] = [];
  const put = (x: number, y: number, bw: number, bh: number, top: number, from = 0) => { if (x >= 0 && y >= 0 && bw > 0 && bh > 0 && x + bw <= w + 0.01 && y + bh <= h + 0.01) out.push([r.x + x, r.y + y, bw, bh, top, from]); };
  switch (r.kind) {
    case 'living': put(0.35, h * 0.5 - 0.35, 0.85, Math.min(2.4, h * 0.45), 0.3); put(0.35, h * 0.5 - 0.35, 0.25, Math.min(2.4, h * 0.45), 0.5); put(1.7, h * 0.5 + 0.2, 0.8, 1.1, 0.18); put(w - 0.5, h * 0.5 - 0.2, 0.3, Math.min(2, h * 0.4), 0.28); break;
    case 'kitchen': put(0.15, 0.15, w - 0.3, 0.55, 0.42); put(w * 0.5 - 0.8, h * 0.62 - 0.28, 1.6, 0.56, 0.42); break;
    case 'dining': put(w * 0.5 - 0.9, h * 0.5 - 0.45, 1.8, 0.9, 0.34); [-0.65, 0.25].forEach((d) => { put(w * 0.5 + d, h * 0.5 - 0.95, 0.4, 0.36, 0.22); put(w * 0.5 + d, h * 0.5 + 0.6, 0.4, 0.36, 0.22); }); break;
    case 'bed': put(w * 0.45 - 0.8, 0.2, 1.6, Math.min(2, h - 0.8), 0.25); put(w * 0.45 - 0.8, 0.1, 1.6, 0.14, 0.55); put(w * 0.45 - 0.65, 0.32, 0.55, 0.36, 0.33, 0.25); put(w * 0.45 + 0.1, 0.32, 0.55, 0.36, 0.33, 0.25); if (w > 4) put(w - 0.6, h * 0.45, 0.45, Math.min(1.6, h * 0.45), 0.75); break;
    case 'bath': put(w - 1.05, 0.15, 0.9, Math.min(1.7, h - 0.3), 0.24); put(0.15, 0.15, Math.min(1.2, w * 0.45), 0.45, 0.38); break;
    case 'office': put(w * 0.6 - 0.8, 0.25, 1.6, 0.65, 0.36); put(w * 0.6 - 0.4, 0.32, 0.8, 0.08, 0.66, 0.36); put(w * 0.6 - 0.22, 1.1, 0.44, 0.44, 0.24); break;
    case 'hall': put(0.12, h - 1.3, 0.32, 0.9, 0.38); break;
    case 'laundry': put(0.2, 0.2, 0.65, 0.65, 0.45); put(0.95, 0.2, 0.65, 0.65, 0.45); break;
    case 'closet': put(0.12, 0.2, 0.45, h - 0.4, 0.75); break;
    case 'garage': put(w * 0.5 - 0.85, h * 0.5 - 1.7, 1.7, 3.4, 0.32); put(w * 0.5 - 0.7, h * 0.5 - 0.8, 1.4, 1.7, 0.55, 0.32); break;
    case 'garden': put(w * 0.3 - 0.6, h * 0.5 - 0.4, 1.2, 0.8, 0.28); put(w * 0.3 - 1.1, h * 0.5 - 0.2, 0.36, 0.4, 0.18); put(w * 0.3 + 0.74, h * 0.5 - 0.2, 0.36, 0.4, 0.18); break;
  }
  return out;
};
/** The handles of the chosen room; a side's one keeps clear of its doors and windows */
export interface Handle { sides: Side[]; x: number; y: number }
export const handlesOf = (r: Room): Handle[] => {
  const free = (s: Side) => [0.5, 0.22, 0.78].find((p) => r.openings.every((o) => o.side !== s || Math.abs(o.at - p) * (s === 'n' || s === 's' ? r.w : r.h) > 0.7)) ?? 0.22;
  const { x, y, w, h } = r;
  return [{ sides: ['w'], x, y: y + h * free('w') }, { sides: ['e'], x: x + w, y: y + h * free('e') }, { sides: ['n'], x: x + w * free('n'), y }, { sides: ['s'], x: x + w * free('s'), y: y + h },
    { sides: ['n', 'w'], x, y }, { sides: ['n', 'e'], x: x + w, y }, { sides: ['s', 'w'], x, y: y + h }, { sides: ['s', 'e'], x: x + w, y: y + h }];
};

let count = 0;
export class PlanStage<R extends Room = Room> {
  scene: Scene<R> | undefined;
  views: View[] = [];
  width = 0;
  height = 0;
  /** The plan keeps its place while a finger moves a wall */
  frozen = false;
  /** Angle wanted; the drawing goes there by itself */
  turn = TURN;
  private angle = TURN;
  private tilt: number | undefined;
  private boxes = new Map<string, Box>();
  /* What shows now, on its way to the real state */
  private levels = new Map<string, number>();
  private colours = new Map<string, Rgb>();
  private swings = new Map<string, number>();
  private frame = 0;
  private last = 0;
  private light = false;
  private readonly uid = `fp${++count}`;
  private readonly watch: ResizeObserver;
  constructor(readonly svg: SVGSVGElement, private readonly resized?: () => void) {
    this.watch = new ResizeObserver(() => this.measure());
    this.start();
  }
  /** The card is back on the page */
  start() { this.watch.observe(this.svg); }
  destroy() { this.watch.disconnect(); cancelAnimationFrame(this.frame); this.frame = 0; }
  private measure() {
    const { clientWidth: w, clientHeight: h } = this.svg.parentElement || this.svg;
    if (!w || !h || (w === this.width && h === this.height)) return;
    this.width = w; this.height = h;
    this.svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    this.resized?.();
    if (this.scene) this.draw();
  }
  /** A new state of the house: the drawing moves towards it */
  show(scene: Scene<R>) {
    const first = !this.scene;
    this.scene = scene;
    this.svg.classList.toggle('flat', !!scene.edit);
    /* A theme with light text is a dark one */
    const rgb = getComputedStyle(this.svg).color.match(/[\d.]+/g)?.map(Number) || [255, 255, 255];
    this.light = 0.3 * rgb[0] + 0.59 * rgb[1] + 0.11 * rgb[2] < 140;
    this.svg.classList.toggle('light', this.light);
    if (scene.edit && this.tilt === undefined) { this.angle = this.turn = 0; }
    if (first) { this.advance(1); this.measure(); this.draw(); } else { this.measure(); this.wake(); }
  }
  wake() { if (!this.frame) { this.last = performance.now() - 16; this.frame = requestAnimationFrame((t) => this.step(t)); } }
  private step(now: number) {
    this.frame = 0;
    if (!this.scene || !this.svg.isConnected) return;
    const dt = Math.min(50, Math.max(1, now - this.last)); this.last = now;
    const busy = this.advance(this.scene.motion ? 1 - Math.exp(-dt / 110) : 1);
    this.draw();
    if (busy) this.frame = requestAnimationFrame((t) => this.step(t));
  }
  /* Every value goes a part (k) of the way to its goal; true while something still moves */
  private advance(k: number): boolean {
    const s = this.scene!; let busy = false;
    const to = (from: number | undefined, goal: number, near = 0.003) => {
      if (from === undefined || k >= 1 || Math.abs(goal - from) < near) return goal;
      busy = true; return from + (goal - from) * k;
    };
    this.angle = to(this.angle, this.turn);
    this.tilt = to(this.tilt, s.edit ? 0 : TILT);
    for (const { id } of s.floors) {
      const box = boundsOf(s.rooms.filter((r) => r.floor === id)), old = this.boxes.get(id);
      if (!this.frozen || !old) this.boxes.set(id, box.map((v, i) => to(old?.[i], v, 0.006)) as Box);
    }
    for (const r of s.rooms) {
      for (const l of r.lamps) {
        const on = s.light(l.id);
        /* Going out, a light keeps its last colour while it fades */
        if (on) this.colours.set(l.id, on.rgb);
        this.levels.set(l.id, to(this.levels.get(l.id), on ? Math.max(0.12, on.level) : 0, 0.005));
      }
      for (const o of r.openings) this.swings.set(o.id, to(this.swings.get(o.id), s.open(o.id) ? 1 : 0, 0.005));
    }
    return busy;
  }

  private view(floor: string, X: number, Y: number, W: number, Hh: number): View {
    const [x0, y0, x1, y1] = this.boxes.get(floor) || [0, 0, 8, 6];
    const room = this.scene!.edit ? 0.8 : 0, a = this.angle, tilt = this.tilt ?? TILT;
    const sin = Math.sin(a), cos = Math.cos(a), flat = Math.cos(tilt), up = Math.sin(tilt);
    const ex: Vec = [cos, sin * flat], ey: Vec = [-sin, cos * flat], ez: Vec = [0, -up];
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    for (const x of [x0 - room, x1 + room]) for (const y of [y0 - room, y1 + room]) for (const z of [-0.2, H]) {
      const px = x * ex[0] + y * ey[0], py = x * ex[1] + y * ey[1] + z * ez[1];
      l = Math.min(l, px); r = Math.max(r, px); t = Math.min(t, py); b = Math.max(b, py);
    }
    const pad = W < 500 ? 10 : 22, s = Math.max(4, Math.min((W - 2 * pad) / (r - l), (Hh - 2 * pad) / (b - t), 92));
    const scale = (v: Vec): Vec => [v[0] * s, v[1] * s];
    const v = { floor, X, Y, W, Hh, s, ex: scale(ex), ey: scale(ey), ez: scale(ez), o: [X + W / 2 - ((l + r) / 2) * s, Y + Hh / 2 - ((t + b) / 2) * s] as Vec, sin, cos } as View;
    v.at = (x, y, z = 0) => [v.o[0] + x * v.ex[0] + y * v.ey[0], v.o[1] + x * v.ex[1] + y * v.ey[1] + z * v.ez[1]];
    v.back = (px, py) => {
      const p = px - v.o[0], q = py - v.o[1], d = v.ex[0] * v.ey[1] - v.ey[0] * v.ex[1];
      return [(p * v.ey[1] - q * v.ey[0]) / d, (q * v.ex[0] - p * v.ex[1]) / d];
    };
    return v;
  }
  private draw() {
    const s = this.scene;
    if (!s || !this.width) return;
    /* A floor just chosen has no frame yet */
    if (s.floors.some((f) => !this.boxes.has(f.id))) this.advance(0);
    const n = s.floors.length, beside = this.width > this.height;
    this.views = s.floors.map(({ id }, i) => (beside ? this.view(id, (this.width / n) * i, 0, this.width / n, this.height)
      /* One above the other: the ground floor below */
      : this.view(id, 0, (this.height / n) * (n - 1 - i), this.width, this.height / n)));
    this.svg.innerHTML = this.views.map((v, i) => this.floor(v, i)).join('') + (n > 1 ? this.views.map((v, i) => `<text x="${r2(v.X + v.W / 2)}" y="${r2(v.Y + 16)}" text-anchor="middle" font-size="13" font-weight="600" fill="var(--_muted)">${esc(s.floors[i].name)}</text>`).join('') : '');
  }
  /** What is under the finger: the point on the plan, and its room */
  pick(e: { clientX: number; clientY: number }) {
    const box = this.svg.getBoundingClientRect();
    /* A dialog being opened can be scaled */
    const p = (e.clientX - box.left) * (this.width / (box.width || 1)), q = (e.clientY - box.top) * (this.height / (box.height || 1));
    const v = this.views.find((k) => p >= k.X && p < k.X + k.W && q >= k.Y && q < k.Y + k.Hh) || this.views[0];
    const [x, y] = v ? v.back(p, q) : [0, 0];
    const room = v && this.scene?.rooms.find((r) => r.floor === v.floor && x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
    return { p, q, x, y, view: v as View | undefined, room: room as R | undefined };
  }

  /* ---------------- One floor ---------------- */
  private floor(v: View, index: number): string {
    const scene = this.scene!, { at, s } = v, edit = !!scene.edit, flat = (this.tilt ?? TILT) < 0.05, id = `${this.uid}_${index}`;
    const rooms = scene.rooms.filter((r) => r.floor === v.floor);
    if (!rooms.length && !edit) return '';
    const n = new Map(rooms.map((r, i) => [r, i]));
    type Hole = { o: Room['openings'][number]; r: R; w: number; c: number; swing: number; lost: boolean; hinge: Vec; dir: Vec; leaf: number };
    const walls = wallsOf(rooms).map((w, i) => ({ ...w, i, holes: [] as Hole[], back: null as R | null }));
    let defs = '', out = '';
    const level = (l: { id: string }) => this.levels.get(l.id) || 0, rgb = (l: { id: string }) => `rgb(${(this.colours.get(l.id) || [255, 190, 110]).map(Math.round).join(',')})`;
    const [bx0, by0, bx1, by1] = this.boxes.get(v.floor)!;

    if (!edit) {
      defs += `<radialGradient id="${id}s"><stop offset=".45" stop-color="var(--fp-under)"/><stop offset="1" stop-color="var(--fp-under)" stop-opacity="0"/></radialGradient>`;
      out += `<g transform="${matrix(v.ex, v.ey, at(0, 0, -0.35))}"><ellipse cx="${(bx0 + bx1) / 2}" cy="${(by0 + by1) / 2}" rx="${(bx1 - bx0) * 0.66}" ry="${(by1 - by0) * 0.66}" fill="url(#${id}s)"/></g>`;
    }
    /* On the ground: grid and photo (editor), light leaving the house, floors, light in each room */
    let ground = '';
    if (edit) {
      const [a, b, c, d] = [Math.floor(bx0) - 12, Math.floor(by0) - 12, Math.ceil(bx1) + 12, Math.ceil(by1) + 12];
      let grid = '';
      for (let x = a; x <= c; x++) grid += `M${x} ${b}V${d}`;
      for (let y = b; y <= d; y++) grid += `M${a} ${y}H${c}`;
      const f = scene.photo;
      if (f) ground += `<image href="${esc(f.src)}" x="${f.x}" y="${f.y}" width="${f.w}" height="${f.w * f.ratio}" opacity="${f.opacity}" preserveAspectRatio="none"/>`;
      ground += `<path d="${grid}" fill="none" stroke="var(--fp-line)" ${THIN}/>`;
    }
    let spill = '';
    const glow = new Map<string, string>();
    for (const r of rooms) r.lamps.forEach((l, j) => {
      const b = level(l);
      if (b < 0.01) return;
      const k = `${id}g${n.get(r)}_${j}`, reach = 1.7 + Math.min(4.6, Math.max(r.w, r.h) * 0.75) * (0.45 + 0.55 * b), strong = (this.light ? 0.85 : 0.8) * (0.3 + 0.7 * b) * Math.min(1, b * 8), x = r.x + l.u * r.w, y = r.y + l.v * r.h;
      defs += `<radialGradient id="${k}" gradientUnits="userSpaceOnUse" cx="${r2(x)}" cy="${r2(y)}" r="${r2(reach)}"><stop offset="0" stop-color="${rgb(l)}" stop-opacity="${r2(strong)}"/><stop offset=".4" stop-color="${rgb(l)}" stop-opacity="${r2(strong * 0.55)}"/><stop offset="1" stop-color="${rgb(l)}" stop-opacity="0"/></radialGradient>`;
      glow.set(l.id + n.get(r), k);
      if (!edit) spill += `<circle cx="${r2(x)}" cy="${r2(y)}" r="${r2(reach)}" fill="url(#${k})" opacity=".3"/>`;
    });
    ground += spill;
    for (const r of rooms) {
      const i = n.get(r)!, box = `x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}"`;
      defs += `<clipPath id="${id}c${i}"><rect ${box}/></clipPath>`;
      ground += `<rect ${box} fill="var(--fp-floor)"${edit && scene.photo ? ' opacity=".5"' : ''}/>`;
      if (r.outdoor) {
        let boards = '';
        for (let y = r.y + 1 / 3; y < r.y + r.h - 0.05; y += 1 / 3) boards += `M${r.x} ${r2(y)}h${r.w}`;
        ground += `<path d="${boards}" stroke="var(--fp-line)" fill="none" ${THIN}/><rect ${box} fill="none" stroke="var(--fp-line)" stroke-width="1.5" ${THIN}/>`;
      }
      ground += `<g clip-path="url(#${id}c${i})">${r.lamps.map((l) => (glow.has(l.id + i) ? `<rect ${box} fill="url(#${glow.get(l.id + i)})"/>` : '')).join('')}</g>`;
      const chosen = r.key === scene.selected;
      if (chosen || r.key === scene.hover) {
        const wrong = chosen && edit && rooms.some((q) => q !== r && collide(q, r));
        ground += `<rect x="${r.x + 0.07}" y="${r.y + 0.07}" width="${r.w - 0.14}" height="${r.h - 0.14}" rx=".12" fill="${chosen && edit ? 'var(--_accent)' : 'none'}" fill-opacity=".16" stroke="${wrong ? 'var(--_heatI)' : chosen ? 'var(--_accent)' : 'var(--fp-rim)'}" stroke-width="${chosen ? 2.5 : 1.5}" ${THIN}/>`;
      }
    }
    /* Doors and windows go on the wall they touch */
    for (const r of rooms) for (const o of r.openings) {
      const a = openingAt(r, o);
      const w = walls.find((k) => k.dir === a.dir && Math.abs(k.c - a.c) < 1e-6 && (k.lo === r || k.hi === r) && a.p >= k.p - 1e-6 && a.p <= k.p + k.n + 1e-6);
      if (!w) continue;
      const wide = Math.min(WIDTH[o.type], w.n - 0.2), c = Math.min(w.p + w.n - wide / 2 - 0.1, Math.max(w.p + wide / 2 + 0.1, a.p)), swing = this.swings.get(o.id) || 0;
      /* It opens to the outside of its room */
      const along = (p: number): Vec => (w.dir === 'h' ? [p, w.c] : [w.c, p]), way = w.lo === r ? 1 : -1, angle = swing * 1.15, leaf = Math.min(wide, 1.3);
      const hinge = along(c - wide / 2), dir: Vec = w.dir === 'h' ? [Math.cos(angle), way * Math.sin(angle)] : [way * Math.sin(angle), Math.cos(angle)];
      if (swing > 0.02) ground += `<path d="M${hinge}L${along(c - wide / 2 + leaf)}A${leaf} ${leaf} 0 0 ${(w.dir === 'h') === (way > 0) ? 1 : 0} ${hinge[0] + dir[0] * leaf},${hinge[1] + dir[1] * leaf}Z" fill="var(--_heatI)" fill-opacity="${r2(0.3 * swing)}"/>`;
      w.holes.push({ o, r, w: wide, c, swing, lost: scene.open(o.id) === null, hinge, dir, leaf });
    }
    /* The edge of the slab under the house, on the sides that face us */
    if (!flat) for (const r of rooms) for (const [x0, y0, x1, y1, nx, ny] of [[r.x, r.y, r.x + r.w, r.y, 0, -1], [r.x, r.y + r.h, r.x + r.w, r.y + r.h, 0, 1], [r.x, r.y, r.x, r.y + r.h, -1, 0], [r.x + r.w, r.y, r.x + r.w, r.y + r.h, 1, 0]]) {
      if (nx * v.sin + ny * v.cos > 1e-6) out += `<polygon points="${points([at(x0, y0), at(x1, y1), at(x1, y1, -0.16), at(x0, y0, -0.16)])}" fill="var(--fp-slab)"/>`;
    }
    out += `<g transform="${matrix(v.ex, v.ey, at(0, 0))}">${ground}</g>`;

    /* What stands on it. A wall takes the light of the brighter of its two rooms */
    const lightOf = (r: R | null) => {
      let a = 0; const c = [0, 0, 0];
      for (const l of r?.lamps || []) { const b = level(l), k = this.colours.get(l.id); if (b > 0.01 && k) { a += b; k.forEach((x, i) => { c[i] += x * b; }); } }
      return a > 0.01 ? { c: `rgb(${c.map((x) => Math.round(x / a)).join(',')})`, a: Math.min(1, a) } : null;
    };
    const drawWall = (w: (typeof walls)[number]) => {
      const a = w.dir === 'h' ? at(w.p, w.c) : at(w.c, w.p), u = w.dir === 'h' ? v.ex : v.ey, outer = !w.lo || !w.hi || w.lo.outdoor || w.hi.outdoor;
      const one = lightOf(w.lo), two = lightOf(w.hi), g = one && two ? (one.a > two.a ? one : two) : one || two, k = `${id}w${w.i}`;
      defs += `<linearGradient id="${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${g ? g.c : 'var(--fp-pane)'}" stop-opacity="${g ? r2((this.light ? 0.2 : 0.16) + 0.4 * g.a) : 'var(--fp-pane-a)'}"/><stop offset="1" stop-color="var(--fp-pane)" stop-opacity="${this.light ? 0.3 : outer ? 0.22 : 0.13}"/></linearGradient>`;
      let g1 = `<g transform="${matrix(u, v.ez, a)}"><rect width="${w.n}" height="${H}" fill="url(#${k})"/><path d="M0 0H${w.n}" stroke="var(--fp-rim)" stroke-opacity=".35" ${THIN}/><path d="M0 0V${H}M${w.n} 0V${H}" stroke="var(--fp-rim)" stroke-opacity=".55" ${THIN}/>`;
      for (const h of w.holes) {
        const x = r2(h.c - h.w / 2 - w.p), low = h.o.type === 'window' ? 0.28 : 0, high = h.o.type === 'window' ? 0.48 : 0.76, open = h.swing > 0.5;
        g1 += `<rect x="${x}" y="${low}" width="${r2(h.w)}" height="${high}" fill="${open ? 'var(--fp-halo)' : 'var(--fp-pane)'}" fill-opacity="${open ? 0.35 : 0.16}" stroke="${open ? 'var(--_heatI)' : 'var(--fp-rim)'}" stroke-width="${open ? 2.5 : flat ? 4 : 1.5}"${h.lost ? ' stroke-dasharray="3 3"' : ''} ${THIN}/>`;
        if (h.w > 1.8) g1 += `<path d="M${r2(x + h.w / 2)} ${low}v${high}" stroke="var(--fp-rim)" ${THIN}/>`;
      }
      const end = w.dir === 'h' ? at(w.p + w.n, w.c, H) : at(w.c, w.p + w.n, H), top = w.dir === 'h' ? at(w.p, w.c, H) : at(w.c, w.p, H);
      out += `${g1}</g><polyline points="${points([top, end])}" stroke="var(--fp-rim)" stroke-width="${outer ? 3 : 2}" stroke-linecap="round" fill="none"/>`;
      /* From straight above, doors and windows are only a thicker stretch of wall */
      if (flat) for (const h of w.holes) out += `<polyline points="${points(w.dir === 'h' ? [at(h.c - h.w / 2, w.c), at(h.c + h.w / 2, w.c)] : [at(w.c, h.c - h.w / 2), at(w.c, h.c + h.w / 2)])}" stroke="var(--_heatI)" stroke-width="6" stroke-linecap="round" fill="none"/>`;
      for (const h of w.holes) if (h.swing > 0.02) {
        const d: Vec = [v.ex[0] * h.dir[0] + v.ey[0] * h.dir[1], v.ex[1] * h.dir[0] + v.ey[1] * h.dir[1]], win = h.o.type === 'window';
        out += `<g transform="${matrix(d, v.ez, at(...h.hinge))}"><rect y="${win ? 0.28 : 0}" width="${h.leaf}" height="${win ? 0.48 : 0.76}" fill="var(--_heatI)" fill-opacity=".25" stroke="var(--_heatI)" stroke-width="2" ${THIN}/></g>`;
      }
    };
    const depth = (x: number, y: number, w: number, h: number) => (x + w / 2) * v.sin + (y + h / 2) * v.cos;
    const drawBlock = ([x, y, w, h, z, z0]: Block) => {
      const face = (list: Vec[], a: number) => `<polygon points="${points(list)}" fill="var(--fp-box)" style="fill-opacity:calc(var(--fp-box-a)*${a})"/>`;
      if (!flat) {
        const X = v.sin > 0 ? x + w : x, Y = v.cos > 0 ? y + h : y;
        out += face([at(x, Y, z0), at(x + w, Y, z0), at(x + w, Y, z), at(x, Y, z)], 0.55) + face([at(X, y, z0), at(X, y + h, z0), at(X, y + h, z), at(X, y, z)], 0.35);
      }
      out += face([at(x, y, z), at(x + w, y, z), at(x + w, y + h, z), at(x, y + h, z)], 1);
    };
    const drawRoom = (r: R) => {
      if (scene.furniture) furniture(r).sort((a, b) => depth(a[0], a[1], a[2], a[3]) + a[4] * 0.01 - depth(b[0], b[1], b[2], b[3]) - b[4] * 0.01).forEach(drawBlock);
      r.lamps.forEach((l, j) => {
        const x = r.x + l.u * r.w, y = r.y + l.v * r.h, a = at(x, y), c = at(x, y, 0.62), size = Math.min(6.5, Math.max(2.8, s * 0.085)), b = level(l), on = b > 0.01, k = `${id}h${n.get(r)}_${j}`;
        if (!flat) out += `<path d="M${r2(a[0])} ${r2(a[1])}L${r2(c[0])} ${r2(c[1])}" stroke="var(--fp-rim)" stroke-opacity=".5" stroke-width="1.2"/>`;
        if (on) {
          defs += `<radialGradient id="${k}"><stop offset="0" stop-color="${rgb(l)}" stop-opacity=".95"/><stop offset=".3" stop-color="${rgb(l)}" stop-opacity=".4"/><stop offset="1" stop-color="${rgb(l)}" stop-opacity="0"/></radialGradient>`;
          out += `<circle cx="${r2(c[0])}" cy="${r2(c[1])}" r="${r2(size * (3 + 3 * b))}" fill="url(#${k})"/>`;
        }
        out += `<circle cx="${r2(c[0])}" cy="${r2(c[1])}" r="${r2(size)}" fill="${on ? (this.light ? rgb(l) : '#fff8e8') : 'var(--fp-box)'}" fill-opacity="${on ? 1 : 0.55}" stroke="${on ? rgb(l) : 'var(--fp-rim)'}"/>`;
      });
    };
    /* From the back to the front: a room comes after the walls behind it, and before those that hide it */
    const behind = new Map<R, typeof walls>(rooms.map((r) => [r, []]));
    walls.forEach((w) => {
      const near = w.dir === 'h' ? v.cos > 0 : v.sin > 0, front = near ? w.hi : w.lo;
      if (front) behind.get(front)!.push(w);
      w.back = near ? w.lo : w.hi;
    });
    const done = new Set<unknown>();
    const wallFirst = (w: (typeof walls)[number]) => { if (done.has(w)) return; done.add(w); if (w.back) roomFirst(w.back); drawWall(w); };
    const roomFirst = (r: R) => { if (done.has(r)) return; done.add(r); behind.get(r)!.forEach(wallFirst); drawRoom(r); };
    [...rooms].sort((a, b) => depth(a.x, a.y, a.w, a.h) - depth(b.x, b.y, b.w, b.h)).forEach(roomFirst);
    walls.forEach(wallFirst);

    /* Names and temperatures, upright. A name that would run into another one is left out: the temperature stays */
    const boxes: Box[] = [], small = this.width < 500, size = small ? 11.5 : 13.5, big = small ? 15 : 18;
    for (const r of rooms) {
      const room = flat ? r.w * s : Math.max(Math.hypot(...v.ex) * r.w * Math.abs(v.cos), Math.hypot(...v.ey) * r.h * Math.abs(v.sin)) * 1.05;
      const [x, y] = at(r.x + r.w / 2, r.y + r.h * 0.56), temperature = scene.temperature(r), cut = r.name.lastIndexOf(' ');
      const fits = (text: string) => text.length * size * 0.56 < room;
      let words = fits(r.name) ? [r.name] : cut > 0 && fits(r.name.slice(0, cut)) && fits(r.name.slice(cut + 1)) ? [r.name.slice(0, cut), r.name.slice(cut + 1)] : [];
      /* Without a temperature, a shortened name rather than nothing */
      if (!words.length && !temperature) { const max = Math.floor(room / (size * 0.56)) - 1; if (max > 2) words = [`${r.name.slice(0, max)}…`]; }
      const boxOf = (list: string[]): Box => { const half = Math.max(temperature ? big * 1.3 : 0, ...list.map((k) => k.length * size * 0.27)); return [x - half, y - list.length * size * 1.1 - 4, x + half, y + Math.max(0, list.length - 1) * size * 0.6 + big * 1.1]; };
      const hits = (b: Box) => boxes.some((k) => b[0] < k[2] && b[2] > k[0] && b[1] < k[3] && b[3] > k[1]);
      if (hits(boxOf(words))) words = [];
      boxes.push(boxOf(words));
      const style = 'text-anchor="middle" fill="var(--_text)" stroke="var(--fp-halo)" stroke-opacity=".6" stroke-width="3" stroke-linejoin="round" paint-order="stroke"';
      const base = y - (words.length - 1) * size * 0.5 - 2;
      words.forEach((k, i) => { out += `<text x="${r2(x)}" y="${r2(base + i * size * 1.1)}" font-size="${size}" font-weight="600" ${style}>${esc(k)}</text>`; });
      const line = base + (words.length ? (words.length - 1) * size * 1.1 + big * 1.05 : big * 0.4);
      if (temperature) out += `<text x="${r2(x)}" y="${r2(line)}" font-size="${big}" font-weight="700" ${style}>${esc(temperature)}</text>`;
      if (!edit && scene.occupied(r)) out += `<circle cx="${r2(x + (temperature ? big * 1.75 : 0))}" cy="${r2(temperature ? line - big * 0.34 : line)}" r="4" fill="var(--_okI)" stroke="var(--fp-halo)" stroke-width="1.5"/>`;
    }

    /* Editor: what can be dragged in the chosen room */
    const sel = edit && !scene.still ? rooms.find((r) => r.key === scene.selected) : undefined;
    if (sel) {
      const ring = 'stroke="var(--fp-halo)" stroke-width="2"';
      for (const l of sel.lamps) { const [x, y] = at(sel.x + l.u * sel.w, sel.y + l.v * sel.h); out += `<circle cx="${x}" cy="${y}" r="10" fill="#f2c46d" ${ring}/><circle cx="${x}" cy="${y}" r="3.5" fill="#2a1d05"/>`; }
      for (const o of sel.openings) { const a = openingAt(sel, o), [x, y] = a.dir === 'h' ? at(a.p, a.c) : at(a.c, a.p); out += `<rect x="${x - 9}" y="${y - 9}" width="18" height="18" rx="6" fill="#ff8a1f" ${ring}/>`; }
      for (const h of handlesOf(sel)) { const [x, y] = at(h.x, h.y); out += `<circle class="handle" data-sides="${h.sides.join('')}" cx="${x}" cy="${y}" r="${h.sides.length > 1 ? 6 : 8}" fill="var(--_accent)" ${ring}/>`; }
    }
    return `<defs>${defs}</defs>${out}`;
  }
}
export type { Wall };
export { STEP };
