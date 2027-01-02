// The Graph card: the maths of its curve (src/cards/graph/curve.ts), then the bead that a finger slides along it, in the demo.
// Options: CHROME_PATH (browser).
import { chromium } from 'playwright';
import { telling, type Happening } from '../src/cards/graph/events.ts';
import { unusual, usualDay, type Hour } from '../src/cards/graph/usual.ts';
import { averages, counted, heightAt, path, placed, type Dot } from '../src/cards/graph/curve.ts';

let failed = 0;
const is = (what: string, got: unknown, want: unknown) => { if (JSON.stringify(got) !== JSON.stringify(want)) { failed += 1; console.error(`✗ ${what}: ${JSON.stringify(got)} instead of ${JSON.stringify(want)}`); } };

const at = (...list: [number, number][]) => list.map(([t, v]) => ({ t, v }));
is('averages, a silent slot keeping the value before it', averages(at([0, 10], [5, 20], [25, 40]), 0, 40, 4), [15, 20, 40, 40]);
is('no reading at all', averages([], 0, 20, 2), [0, 0]);
is('a meter counts from the start of the day', counted(at([-5, 100], [5, 103], [10, 104]), 0), at([5, 3], [10, 4]));
is('a meter that starts again from zero', counted(at([-5, 100], [1, 0], [5, 2]), 0), at([1, 0], [5, 2]));
is('a meter that did not move today', counted(at([-5, 100]), 0), at([0, 0]));
const half = placed([1, 2, 3, 4], 50, 9);
is('the curve stops now, on the latest value', [half[0], half[half.length - 1], half.every(([x]) => x <= 50)], [[0, 1], [50, 9], true]);
const dots: Dot[] = [[0, 0], [25, 100], [50, 100], [75, 0], [100, 50]];
is('the curve passes through its points', dots.map(([x]) => Math.round(heightAt(dots, x))), dots.map(([, y]) => y));
is('and never goes past them', Array.from({ length: 101 }, (_, x) => heightAt(dots, x)).every((y) => y >= -0.001 && y <= 100.001), true);
is('one curve per interval', path(dots).split('C').length, 5);

/* What happened: only what the curve answered to */
const H = 3600e3, night: Dot[] = Array.from({ length: 25 }, (_, h) => [(h / 24) * 100, h < 6 ? 19 : h < 9 ? 19 + (h - 6) * 0.7 : h === 12 ? 19.5 : 21]);
const thing = (h: number, text: string, way: 1 | 0 | -1 = 0): Happening => ({ t: h * H, text, icon: '', way });
is('kept: the heating that warmed, the window that cooled', telling([thing(3, 'light'), thing(6, 'heat', 1), thing(11, 'window'), thing(18, 'door')], night, 0, 24 * H).map((h) => h.text), ['heat', 'window']);
is('a heating that starts while it cools explains nothing', telling([thing(11, 'heat', 1)], night, 0, 24 * H).length, 0);
is('two at the same moment: the first in effect only', telling([thing(6, 'a'), thing(6.2, 'b')], night, 0, 24 * H).length, 1);
is('a flat curve has nothing to explain', telling([thing(6, 'a')], [[0, 5], [100, 5]], 0, 24 * H), []);

/* A usual day. Wednesday 17 June 2026: the days before, at 100 at night and 500 from 8:00, a little more each week */
const today = +new Date(2026, 5, 17);
const hours = (days: number, value: (h: number, day: Date) => number, key: 'mean' | 'change' = 'mean'): Hour[] => Array.from({ length: days * 24 }, (_, i) => { const d = new Date(2026, 5, 17 - days, i); return { start: +d, [key]: value(d.getHours(), d) }; });
const flat = (h: number, d: Date) => (d.getDay() % 6 ? (h < 8 ? 100 : 500) : 900);
const wed = usualDay(hours(28, flat), today, false);
is('weekends are left out of a Wednesday', typeof wed === 'object' && [wed.mid[3], wed.high[12]], [100, 500]);
is('too few days: how many are known', usualDay(hours(3, flat), today, false), 3);
is('no statistics', usualDay([], today, false), 0);
const meter = usualDay(hours(28, () => 2, 'change'), today, true);
is('a meter is followed from midnight', typeof meter === 'object' && [meter.mid[0], meter.mid[23]], [2, 48]);
if (typeof wed === 'object') is('the hours out of the usual', unusual([100, 110, 400, 100], wed), [{ hour: 2, by: 300 }]);

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage({ viewport: { width: 430, height: 900 } });
await page.goto(`${new URL('../demo/glasshaus-demo.html?test', import.meta.url).href}&lang=en`);
await page.waitForTimeout(300);
await page.evaluate(() => {
  const hass = [...document.querySelectorAll('.view *')].map((x: any) => x._hass).find(Boolean), el: any = document.createElement('glasshaus-graph-card');
  document.querySelector('.view')!.innerHTML = '<div id="slot" style="width:390px;padding-top:60px"></div>';
  el.setConfig({ type: 'custom:glasshaus-graph-card', entity: 'sensor.living_room_temperature' });
  document.getElementById('slot')!.append(el);
  el.hass = hass;
  (window as any).__card = el;
});
await page.waitForTimeout(200);
/* A gesture with a finger: the path as parts of the plot's width */
const finger = (steps: number[]) => page.evaluate(async (xs) => {
  const card = (window as any).__card, plot = card.shadowRoot.querySelector('.plot'), r = plot.getBoundingClientRect();
  const send = (type: string, x: number) => plot.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, pointerId: 1, pointerType: 'touch', button: 0, clientX: r.left + x * r.width, clientY: r.top + 20 }));
  plot.setPointerCapture = () => {};
  send('pointerdown', xs[0]);
  for (const x of xs.slice(1)) send('pointermove', x);
  await card.updateComplete;
  const said = card.shadowRoot.querySelector('.say')?.textContent || '', left = card.shadowRoot.querySelector('.bead').style.left;
  send('pointerup', xs[xs.length - 1]);
  plot.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
  await new Promise((ok) => setTimeout(ok, 100));
  return { said, left: Math.round(parseFloat(left)), stays: !!card.shadowRoot.querySelector('.say'), popup: !!document.querySelector('glasshaus-popup') };
}, steps);
const slid = await finger([0.2, 0.3, 0.5]);
is('the bead follows the finger', slid.left, 50);
is('and says the time and the value', /\d+:\d\d.*\d+(\.\d)?°/.test(slid.said), true);
is('the reading stays a moment, and no details open', [slid.stays, slid.popup], [true, false]);
await page.waitForTimeout(2100);
is('then the bead goes back to now', await page.evaluate(() => { const r = (window as any).__card.shadowRoot; return [!!r.querySelector('.say'), r.querySelector('.bead').style.left]; }), [false, '100%']);
await page.evaluate(() => (window as any).__card.shadowRoot.querySelector('.card').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true })));
await page.waitForTimeout(50);
is('the arrow keys move it too', await page.evaluate(() => !!(window as any).__card.shadowRoot.querySelector('.say')), true);
await page.keyboard.press('Escape');
await page.evaluate(() => (window as any).__card._read(null));
const tapped = await finger([0.4]);
is('a tap is not a reading: the details open', [tapped.said, tapped.popup], ['', true]);
await browser.close();
if (failed) process.exit(1);
console.log('✓ Graph: averages, meters, curve, and the bead under a finger or the arrow keys');
