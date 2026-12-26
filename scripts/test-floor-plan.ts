// The floor plan card's geometry (src/cards/floor-plan/geometry.ts): arranging rooms, moving walls, finding the walls between rooms.
import assert from 'node:assert/strict';
import { anyCollision, arrange, boundsOf, collide, lineOf, moveLine, openingAt, outerSide, place, sizeOf, swap, wallsOf, type Room } from '../src/cards/floor-plan/geometry.ts';

const room = (key: string, x: number, y: number, w: number, h: number, more: Partial<Room> = {}): Room => ({ key, name: key, icon: '', kind: 'other', floor: '', outdoor: false, lamps: [], openings: [], x, y, w, h, ...more });
const rect = (r: Room) => [r.x, r.y, r.w, r.h];
let done = 0;
const check = (name: string, fn: () => void) => { try { fn(); done += 1; } catch (e) { console.error(`✗ ${name}`); throw e; } };

/* A small house: two rooms above, one wide below */
const house = () => [room('a', 0, 0, 4, 3), room('b', 4, 0, 4, 3), room('c', 0, 3, 8, 3)];

check('walls: one per pair of rooms, the outside ones apart', () => {
  const [a, b, c] = house(), walls = wallsOf([a, b, c]);
  const between = (p: Room, q: Room | null) => walls.filter((w) => (w.lo === p && w.hi === q) || (w.lo === q && w.hi === p)).reduce((n, w) => n + w.n, 0);
  assert.equal(between(a, b), 3); assert.equal(between(a, c), 4); assert.equal(between(b, c), 4);
  assert.equal(walls.filter((w) => !w.lo || !w.hi).reduce((n, w) => n + w.n, 0), 8 + 8 + 6 + 6);
});
check('walls: none around a garden, but the house keeps its own', () => {
  const walls = wallsOf([room('a', 0, 0, 4, 3), room('g', 0, 3, 4, 2, { outdoor: true })]);
  assert.equal(walls.reduce((n, w) => n + w.n, 0), 14);
});
check('moving a wall: the neighbours follow on both sides', () => {
  const [a, b, c] = house(), rooms = [a, b, c];
  assert.equal(moveLine(lineOf(a, 's', rooms), 1, rooms), 1);
  assert.deepEqual([a, b, c].map(rect), [[0, 0, 4, 4], [4, 0, 4, 4], [0, 4, 8, 2]]);
  assert.equal(moveLine(lineOf(b, 'w', rooms), -1.2, rooms), -1);
  assert.deepEqual([a, b].map(rect), [[0, 0, 3, 4], [3, 0, 5, 4]]);
});
check('moving a wall: stops before a room gets too small or runs into another', () => {
  const [a, b, c] = house(), rooms = [a, b, c];
  assert.equal(moveLine(lineOf(c, 'n', rooms), 50, rooms), 2);
  assert.equal(c.h, 1);
  const far = [room('a', 0, 0, 2, 2), room('b', 4, 0, 2, 2)];
  assert.equal(moveLine(lineOf(far[0], 'e', far), 9, far), 2);
  assert.ok(!anyCollision(far));
});
check('moving a wall back and forth in one gesture gives the start again', () => {
  const rooms = house(), line = lineOf(rooms[0], 's', rooms), start = rooms.map(rect);
  moveLine(line, 1.5, rooms); moveLine(line, -2, rooms); moveLine(line, 0, rooms);
  assert.deepEqual(rooms.map(rect), start);
});
check('arranging: no overlap, no gap, whatever the rooms', () => {
  const kinds = ['living', 'kitchen', 'bed', 'bed', 'bed', 'bath', 'office', 'hall', 'laundry', 'garage', 'closet', 'other', 'dining'];
  for (let n = 1; n <= 40; n++) {
    const rooms = Array.from({ length: n }, (_, i) => room(`r${i}`, 0, 0, 0, 0, { kind: kinds[(i * 7) % kinds.length] }));
    arrange(rooms);
    assert.ok(!anyCollision(rooms), `${n} rooms`);
    assert.ok(rooms.every((r) => r.w >= 1 && r.h >= 1 && r.w % 0.5 === 0 && r.x % 0.5 === 0), `${n} rooms: sizes`);
    const [x0, y0, x1, y1] = boundsOf(rooms);
    assert.equal(rooms.reduce((s, r) => s + r.w * r.h, 0), (x1 - x0) * (y1 - y0), `${n} rooms: a full rectangle`);
  }
  arrange([]);
});
check('one more room: against the house, never over it', () => {
  const rooms = house();
  for (let i = 0; i < 12; i++) {
    const r = room(`n${i}`, 0, 0, 0, 0, { kind: i % 2 ? 'bath' : 'bed' });
    place(r, rooms);
    assert.ok(!rooms.some((q) => collide(q, r)));
    assert.deepEqual([r.w, r.h], sizeOf(r.kind));
    rooms.push(r);
  }
});
check('swapping two rooms', () => {
  const [a, b, c] = house();
  swap(a, c);
  assert.deepEqual([a, b, c].map(rect), [[0, 3, 8, 3], [4, 0, 4, 3], [0, 0, 4, 3]]);
});
check('doors and windows: on their side, by default towards the outside', () => {
  const [a, b, c] = house();
  assert.deepEqual(openingAt(b, { side: 'e', at: 0.5 }), { dir: 'v', c: 8, p: 1.5 });
  assert.deepEqual(openingAt(a, { side: 'n', at: 0.25 }), { dir: 'h', c: 0, p: 1 });
  assert.equal(outerSide(a, [a, b, c]), 'n'); assert.equal(outerSide(a, [a, b, c], ['n']), 'w'); assert.equal(outerSide(c, [a, b, c]), 's');
});
console.log(`✓ Floor plan: ${done} checks (walls, moves, automatic arrangement)`);
