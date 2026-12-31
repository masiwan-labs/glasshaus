// The Graph card: the maths of its curve (src/cards/graph/curve.ts), then the bead that a finger slides along it, in the demo.
// Options: CHROME_PATH (browser).
import { chromium } from 'playwright';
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
