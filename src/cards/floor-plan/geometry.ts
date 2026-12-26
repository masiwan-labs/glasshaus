/* ------------------------------------------------------------------ */
/* The plan: rooms on a grid, and the walls between them                */
/* ------------------------------------------------------------------ */
/* Pure functions (tested in scripts/test-floor-plan.ts). A room is a rectangle on a grid; x goes right, y goes down (towards the viewer).
   Everything snaps to half a square. Walls are never stored: they are where rooms end. */
export const STEP = 0.5;
/** Smallest side of a room, and the farthest a plan can go: a typing mistake in the YAML must not freeze the page */
export const MIN = 1, FAR = 60;
export type Side = 'n' | 'e' | 's' | 'w';
export const SIDES: Side[] = ['n', 'e', 's', 'w'];
export interface Rect { x: number; y: number; w: number; h: number }
/** A light in its room: u and v from 0 to 1, from the left and from the back */
export interface Lamp { id: string; u: number; v: number }
/** A door or a window on a side of its room: at from 0 to 1 along that side */
export interface Opening { id: string; type: 'door' | 'window' | 'garage'; side: Side; at: number }
export interface Room extends Rect {
  /** Its area, or its name when it has none */
  key: string;
  name: string;
  icon: string;
  kind: string;
  floor: string;
  outdoor: boolean;
  lamps: Lamp[];
  openings: Opening[];
}

export const snap = (v: number): number => Math.round(v / STEP) * STEP;
export const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));
/** Two stretches overlap by more than a point */
export const overlap = (a0: number, a1: number, b0: number, b1: number): boolean => Math.min(a1, b1) - Math.max(a0, b0) > 1e-6;
export const collide = (a: Rect, b: Rect): boolean => overlap(a.x, a.x + a.w, b.x, b.x + b.w) && overlap(a.y, a.y + a.h, b.y, b.y + b.h);
export const anyCollision = (rooms: Rect[]): boolean => rooms.some((a, i) => rooms.some((b, j) => j > i && collide(a, b)));
export type Box = [x0: number, y0: number, x1: number, y1: number];
export const boundsOf = (rooms: Rect[]): Box => (rooms.length
  ? [Math.min(...rooms.map((r) => r.x)), Math.min(...rooms.map((r) => r.y)), Math.max(...rooms.map((r) => r.x + r.w)), Math.max(...rooms.map((r) => r.y + r.h))]
  : [0, 0, 8, 6]);

/* ---------- Walls ---------- */
/** A wall: horizontal (along x) or vertical (along y), at `c`, from `p` over `n`; `lo` is the room before it (above or left), `hi` the one after */
export interface Wall<R extends Room = Room> { dir: 'h' | 'v'; c: number; p: number; n: number; lo: R | null; hi: R | null }
const same = (a: number, b: number) => Math.abs(a - b) < 1e-6;
/** Every side of every room, cut on the half grid, then merged where the same two rooms share it. Outdoor rooms have no walls of their own. */
export const wallsOf = <R extends Room>(rooms: R[]): Wall<R>[] => {
  const pieces = new Map<string, Wall<R>>();
  for (const r of rooms) {
    const sides: ['h' | 'v', number, number, number, 'lo' | 'hi'][] = [['h', r.y, r.x, r.w, 'hi'], ['h', r.y + r.h, r.x, r.w, 'lo'], ['v', r.x, r.y, r.h, 'hi'], ['v', r.x + r.w, r.y, r.h, 'lo']];
    for (const [dir, c, from, length, mine] of sides) {
      for (let p = from; p < from + length - 1e-6; p += STEP) {
        const k = `${dir}${c}_${p}`;
        const piece = pieces.get(k) || { dir, c, p, n: STEP, lo: null, hi: null };
        piece[mine] = r;
        pieces.set(k, piece);
      }
    }
  }
  const out: Wall<R>[] = [];
  [...pieces.values()].filter((w) => (w.lo && !w.lo.outdoor) || (w.hi && !w.hi.outdoor))
    .sort((a, b) => (a.dir === b.dir ? a.c - b.c || a.p - b.p : a.dir < b.dir ? -1 : 1))
    .forEach((w) => {
      const last = out[out.length - 1];
      if (last && last.dir === w.dir && same(last.c, w.c) && last.lo === w.lo && last.hi === w.hi && same(last.p + last.n, w.p)) last.n += w.n;
      else out.push(w);
    });
  return out;
};
/** Where a door or a window is on the plan */
export const openingAt = (r: Rect, o: Pick<Opening, 'side' | 'at'>): { dir: 'h' | 'v'; c: number; p: number } => (o.side === 'n' || o.side === 's'
  ? { dir: 'h', c: o.side === 'n' ? r.y : r.y + r.h, p: r.x + o.at * r.w }
  : { dir: 'v', c: o.side === 'w' ? r.x : r.x + r.w, p: r.y + o.at * r.h });
/** The side with the longest wall to the outside, where a window most likely is; `skip`: sides already chosen */
export const outerSide = (r: Room, rooms: Room[], skip: Side[] = []): Side => {
  const length = (s: Side) => wallsOf(rooms).filter((w) => {
    const other = s === 'n' || s === 'w' ? w.lo : w.hi, mine = s === 'n' || s === 'w' ? w.hi : w.lo;
    return mine === r && w.dir === (s === 'n' || s === 's' ? 'h' : 'v') && (!other || other.outdoor);
  }).reduce((n, w) => n + w.n, 0);
  return SIDES.filter((s) => !skip.includes(s)).map((s) => [s, length(s)] as const).sort((a, b) => b[1] - a[1])[0]?.[0] || 'n';
};

/* ---------- Moving a wall ---------- */
/* The whole wall moves: every room whose side continues it, on both sides, so that no gap and no overlap appears */
interface Move { q: Rect; far: boolean; o: number; n: number }
export interface Line { axis: 'x' | 'y'; moves: Move[] }
export const lineOf = (r: Rect, side: Side, rooms: Rect[]): Line => {
  const axis = side === 'w' || side === 'e' ? 'x' : 'y', size = axis === 'x' ? 'w' : 'h';
  const along = axis === 'x' ? 'y' : 'x', length = axis === 'x' ? 'h' : 'w';
  const far = side === 'e' || side === 's', c = r[axis] + (far ? r[size] : 0);
  let from = r[along], to = r[along] + r[length];
  const got = new Map<Rect, boolean>([[r, far]]);
  for (let more = true; more;) {
    more = false;
    for (const q of rooms) {
      if (got.has(q) || !overlap(from, to, q[along], q[along] + q[length])) continue;
      const end = same(q[axis], c) ? false : same(q[axis] + q[size], c) ? true : null;
      if (end === null) continue;
      got.set(q, end); more = true;
      from = Math.min(from, q[along]); to = Math.max(to, q[along] + q[length]);
    }
  }
  return { axis, moves: [...got].map(([q, end]) => ({ q, far: end, o: q[axis], n: q[size] })) };
};
/** Moves the wall by `d`, or as far as the rooms allow (none smaller than MIN, none over another); returns the distance done */
export const moveLine = (line: Line, d: number, rooms: Rect[]): number => {
  const size = line.axis === 'x' ? 'w' : 'h';
  const put = (v: number) => line.moves.forEach(({ q, far, o, n }) => { if (far) q[size] = n + v; else { q[line.axis] = o + v; q[size] = n - v; } });
  const steps = Math.round(d / STEP), sign = Math.sign(steps);
  let done = 0;
  for (let i = 1; i <= Math.abs(steps); i++) {
    put(sign * i * STEP);
    if (line.moves.some(({ q }) => q[size] < MIN || Math.abs(q[line.axis]) > FAR || q[size] > FAR) || anyCollision(rooms)) break;
    done = sign * i * STEP;
  }
  put(done);
  return done;
};

/* ---------- Placing rooms ---------- */
/* Usual sizes, in squares of about a metre */
const SIZES: Record<string, [number, number]> = { living: [6, 5], kitchen: [4, 3], dining: [4, 3], bed: [4, 4], bath: [3, 3], office: [3, 3], hall: [3, 2], laundry: [3, 2], garage: [4, 5], garden: [6, 2], closet: [2, 3] };
export const sizeOf = (kind: string): [number, number] => SIZES[kind] || [3, 3];
/** Rooms without a place yet: rows of rooms that make a full rectangle, the outdoor ones last. A start, to be moved about. */
export const arrange = (rooms: Room[]): void => {
  const inside = rooms.filter((r) => !r.outdoor), outside = rooms.filter((r) => r.outdoor);
  const area = inside.reduce((n, r) => n + sizeOf(r.kind)[0] * sizeOf(r.kind)[1], 0);
  const width = Math.max(4, Math.ceil(Math.sqrt(area * 1.3)), ...rooms.map((r) => sizeOf(r.kind)[0]));
  let y = 0;
  const lay = (row: Room[]) => {
    const natural = row.reduce((n, r) => n + sizeOf(r.kind)[0], 0), height = Math.max(...row.map((r) => sizeOf(r.kind)[1]));
    let x = 0, sum = 0;
    row.forEach((r) => {
      sum += sizeOf(r.kind)[0];
      const end = snap((sum / natural) * width);
      Object.assign(r, { x, y, w: end - x, h: height });
      x = end;
    });
    y += height;
  };
  for (const list of [inside, outside]) {
    let row: Room[] = [], used = 0;
    /* Tall rooms side by side: fewer stretched ones */
    for (const r of [...list].sort((a, b) => sizeOf(b.kind)[1] - sizeOf(a.kind)[1])) {
      const w = sizeOf(r.kind)[0];
      if (row.length && used + w > width) { lay(row); row = []; used = 0; }
      row.push(r); used += w;
    }
    if (row.length) lay(row);
  }
};
/** One more room: the free place against the house that keeps the plan the most compact */
export const place = (r: Room, others: Room[]): void => {
  const [w, h] = sizeOf(r.kind);
  Object.assign(r, { x: 0, y: 0, w, h });
  if (!others.length) return;
  const [x0, y0, x1, y1] = boundsOf(others).map(snap) as Box;
  let best = Infinity, spot: [number, number] = [x1, y0];
  for (let y = y0 - h; y <= y1; y += STEP) {
    for (let x = x0 - w; x <= x1; x += STEP) {
      const here = { x, y, w, h };
      if (others.some((q) => collide(here, q))) continue;
      const touches = others.some((q) => (overlap(x, x + w, q.x, q.x + q.w) && (same(y, q.y + q.h) || same(y + h, q.y))) || (overlap(y, y + h, q.y, q.y + q.h) && (same(x, q.x + q.w) || same(x + w, q.x))));
      if (!touches) continue;
      const [a, b, c, d] = boundsOf([...others, here]);
      const cost = (c - a) * (d - b) + (y < y0 ? 1 : 0);
      if (cost < best) { best = cost; spot = [x, y]; }
    }
  }
  [r.x, r.y] = spot;
};
/** Each room takes the other's place and size */
export const swap = (a: Rect, b: Rect): void => {
  const { x, y, w, h } = a;
  Object.assign(a, { x: b.x, y: b.y, w: b.w, h: b.h });
  Object.assign(b, { x, y, w, h });
};
const SPOTS: [number, number][][] = [[[0.5, 0.3]], [[0.22, 0.28], [0.78, 0.28]], [[0.2, 0.25], [0.8, 0.25], [0.75, 0.8]], [[0.2, 0.22], [0.8, 0.22], [0.2, 0.8], [0.8, 0.8]]];
/** Where the n-th of `count` lights goes, until someone moves it */
export const spotOf = (i: number, count: number): [number, number] => {
  if (count <= 4) return SPOTS[count - 1][i];
  const a = (i / count) * 2 * Math.PI - Math.PI / 2;
  return [0.5 + 0.36 * Math.cos(a), 0.5 + 0.34 * Math.sin(a)];
};
