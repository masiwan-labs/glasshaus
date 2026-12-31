import type { Hass, HassEntity } from '../../types.ts';
/* ------------------------------------------------------------------ */
/* The readings of a sensor, and the curve drawn through them. No screen here. */
/* ------------------------------------------------------------------ */
/** A reading: instant (ms) and value */
export interface Reading { t: number; v: number }
/** A point of the drawing: 0 to 100 from left to right, and from top to bottom */
export type Dot = [number, number];
const round = (n: number) => Math.round(n * 100) / 100;

export const readings = async (hass: Hass, id: string, from: number, to: number): Promise<Reading[]> => {
  /* Compressed history: s = state, lu = last updated (seconds) */
  const res = await hass.callWS({
    type: 'history/history_during_period', start_time: new Date(from).toISOString(), end_time: new Date(to).toISOString(),
    entity_ids: [id], minimal_response: true, no_attributes: true,
  });
  return (res?.[id] || []).filter((p) => (p.s ?? p.state) !== '').map((p) => ({ t: (p.lu ?? p.lc) * 1000, v: Number(p.s ?? p.state) })).filter((p) => Number.isFinite(p.v));
};

/** The average of each of n equal slots; a slot without a reading keeps the value before it */
export const averages = (pts: Reading[], from: number, to: number, n: number): number[] => {
  const step = (to - from) / n, out: number[] = [];
  let last = pts.length ? pts[0].v : 0, j = 0;
  for (let i = 0; i < n; i++) {
    let sum = 0, count = 0;
    while (j < pts.length && pts[j].t < from + (i + 1) * step) { last = pts[j].v; sum += last; count++; j++; }
    out.push(count ? sum / count : last);
  }
  return out;
};

/** Does the sensor count up, like a meter? */
export const isCounter = (st: HassEntity | undefined): boolean => /^total/.test(st?.attributes.state_class || '');
/** What a meter counted since `from`, even when it went back to zero on the way */
export const counted = (pts: Reading[], from: number): Reading[] => {
  let sum = 0, last: number | undefined;
  const out: Reading[] = [];
  for (const p of pts) {
    if (p.t < from) { last = p.v; continue; }
    if (last !== undefined) sum += p.v >= last ? p.v - last : p.v;
    last = p.v;
    out.push({ t: p.t, v: sum });
  }
  return out.length ? out : [{ t: from, v: 0 }];
};

/** Averages placed in time: each in the middle of its slot, the first and the last at both ends. `until`: where the curve stops (0 to 100) */
export const placed = (values: number[], until = 100, end = values[values.length - 1]): Dot[] => {
  const n = values.length;
  const inside = values.map((v, i): Dot => [((i + 0.5) / n) * 100, v]).filter(([x]) => x < until - 40 / n);
  return [[0, values[0]], ...inside, [until, end]];
};

/* The slope at each point, such that the curve never rises above nor dips below the values it joins (Fritsch and Carlson) */
const slopes = (p: Dot[]): number[] => {
  const between = p.slice(1).map(([x, y], i) => (y - p[i][1]) / (x - p[i][0]));
  return p.map((_, i) => { const a = between[i - 1] ?? between[i], b = between[i] ?? a; return a * b <= 0 ? 0 : (2 * a * b) / (a + b); });
};
/** The curve, as the path of an SVG drawing */
export const path = (p: Dot[]): string => {
  const s = slopes(p);
  return p.slice(1).reduce((d, [x, y], i) => {
    const [px, py] = p[i], w = (x - px) / 3;
    return `${d} C${round(px + w)} ${round(py + s[i] * w)} ${round(x - w)} ${round(y - s[i + 1] * w)} ${round(x)} ${round(y)}`;
  }, `M${p[0].map(round).join(' ')}`);
};
/** Where the curve passes at x */
export const heightAt = (p: Dot[], x: number): number => {
  const i = Math.min(p.length - 2, Math.max(0, p.findIndex(([px]) => px >= x) - 1)), s = slopes(p);
  if (x >= p[p.length - 1][0]) return p[p.length - 1][1];
  const [x0, y0] = p[i], [x1, y1] = p[i + 1], w = x1 - x0, k = Math.max(0, (x - x0) / w);
  return (1 + 2 * k) * (1 - k) ** 2 * y0 + k * (1 - k) ** 2 * w * s[i] + k * k * (3 - 2 * k) * y1 + k * k * (k - 1) * w * s[i + 1];
};
