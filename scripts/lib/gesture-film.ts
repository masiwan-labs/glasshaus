// above it, and a finger (white dot) that tours the home view, opens the living room and performs the four README
// gestures: tap, slide, long press, brightness in the details panel. It ends back on the home view, so the GIF loops.
// The demo runs in an iframe inside a "stage" page; every frame is a screenshot of the stage, taken once with the
// English caption and once with the French one, so the two GIFs show exactly the same moves.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import type { Browser, Frame } from 'playwright';
import { EVENING } from './page-demo.ts';
import { manropeStyle } from './font.ts';

const demo = new URL('../../demo/glasshaus-demo.html?test', import.meta.url).href;
const logo = readFileSync(new URL('../../docs/brand/logo.svg', import.meta.url), 'utf8');

// Captions: [English, French] title and hint
const CAPTIONS = {
  home: [['Your whole home', 'at a glance'], ['Toute la maison', "d'un coup d'œil"]],
  list: [['Touch the header', 'to see what is on'], ['Toucher l’en-tête', 'pour voir ce qui est allumé']],
  room: [['Open a room', 'tap its card'], ['Ouvrir une pièce', 'un appui sur sa card']],
  tap: [['Tap', 'turns on or off'], ['Appui', 'allume ou éteint']],
  slide: [['Slide', 'dims the light'], ['Glisser', "règle l'intensité"]],
  hold: [['Long press', 'opens the details'], ['Appui long', 'ouvre les détails']],
  tune: [['Fine-tune', 'then close'], ['Réglage fin', 'puis on referme']],
  back: [['Back home', 'from the bar'], ["Retour à l'accueil", 'depuis la barre']],
};
const STEPS = { tap: 1, slide: 2, hold: 3, tune: 4 };

// Stage: 470×900, phone screen 390×760 at (40, 118)
const SCREEN = { x: 40, y: 118, width: 390, height: 760 };

export async function filmGestures(browser: Browser, output: URL, name = 'demo-interactions') {
  const tmp = new URL(`tmp-film/`, output);
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(new URL('en/', tmp), { recursive: true });
  mkdirSync(new URL('fr/', tmp), { recursive: true });
  const pill = (lang: number) => Object.entries(CAPTIONS).map(([k, c]) => `<div class="cap" data-k="${k}">
    ${STEPS[k] ? `<b class="n">${STEPS[k]}</b>` : `<span class="lg">${logo.replace(/width="64" height="64"/, 'width="30" height="30"')}</span>`}
    <span class="t">${c[lang][0]}</span><span class="h">${c[lang][1]}</span></div>`).join('');
  writeFileSync(new URL('stage.html', tmp), `<!doctype html><html><head><meta charset="utf-8">
${manropeStyle()}
<style>
body{margin:0;width:470px;height:900px;overflow:hidden;position:relative;font-family:Manrope,'Segoe UI',system-ui,sans-serif;color:#eef3ff;
 background:radial-gradient(circle at 10% 12%,#2f4170 0,transparent 45%),radial-gradient(circle at 92% 88%,#7a5330 0,transparent 42%),
 radial-gradient(circle at 96% 8%,#4a3f7a 0,transparent 36%),#0b111e}
.phone{position:absolute;left:${SCREEN.x - 10}px;top:${SCREEN.y - 10}px;width:${SCREEN.width + 20}px;height:${SCREEN.height + 20}px;border-radius:52px;
 background:#05070c;box-shadow:0 40px 80px -20px rgba(0,0,0,.7),0 0 0 1px rgba(255,255,255,.16),inset 0 0 0 1px rgba(255,255,255,.06)}
iframe{position:absolute;left:${SCREEN.x}px;top:${SCREEN.y}px;width:${SCREEN.width}px;height:${SCREEN.height}px;border:0;border-radius:42px;background:#0b111e}
.caps{position:absolute;left:0;right:0;top:30px;height:60px}
.cap{position:absolute;left:50%;top:0;display:flex;align-items:center;gap:10px;height:52px;padding:0 22px 0 10px;border-radius:999px;white-space:nowrap;
 background:linear-gradient(180deg,rgba(255,255,255,.16),rgba(255,255,255,.07));box-shadow:0 10px 30px -10px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.25),inset 0 0 0 1px rgba(255,255,255,.14);
 backdrop-filter:blur(14px);opacity:0;transform:translate(-50%,10px) scale(.96);transition:opacity .28s ease,transform .38s cubic-bezier(.2,.8,.2,1)}
.cap.on{opacity:1;transform:translate(-50%,0)}
.n{display:flex;width:32px;height:32px;border-radius:50%;align-items:center;justify-content:center;font-size:16px;color:#3a2706;
 background:radial-gradient(circle at 35% 30%,#ffe2a6,#f2c46d 60%,#d9a347);box-shadow:0 0 16px rgba(242,196,109,.55)}
.lg{display:flex;width:32px;height:32px;align-items:center;justify-content:center}
.t{font-size:19px;font-weight:700;letter-spacing:-.2px}.h{font-size:16px;font-weight:600;opacity:.62}
.lang{display:none}.lang.show{display:block}
#finger{position:absolute;left:0;top:0;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;background:rgba(255,255,255,.30);
 border:2px solid rgba(255,255,255,.9);box-shadow:0 4px 16px rgba(0,0,0,.4);pointer-events:none;z-index:9;opacity:0;transition:transform .12s}
#ring{position:absolute;width:40px;height:40px;margin:-22px 0 0 -22px;border-radius:50%;border:2px solid rgba(255,255,255,.8);pointer-events:none;z-index:8;opacity:0}
#ring.go{animation:ring .55s ease-out}
@keyframes ring{from{opacity:.9;transform:scale(.6)}to{opacity:0;transform:scale(2.2)}}
</style></head><body>
<div class="caps lang show" id="en">${pill(0)}</div><div class="caps lang" id="fr">${pill(1)}</div>
<div class="phone"></div><iframe src="${demo}&calm"></iframe><div id="ring"></div><div id="finger"></div>
</body></html>`);

  const context = await browser.newContext({ viewport: { width: 470, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  await context.clock.install({ time: EVENING });
  const page = await context.newPage();
  await page.goto(new URL('stage.html', tmp).href);
  const frame: Frame = page.frames().find((f) => f.url().startsWith(demo))!;
  await frame.waitForSelector('button[data-layout="mobile"]');
  await frame.click('button[data-layout="mobile"]');
  await frame.evaluate(() => {
    document.querySelector('.bar')?.remove();
    document.getElementById('bar-toggle')?.remove();
    document.documentElement.style.scrollBehavior = 'auto';
    const all = (r) => [...r.querySelectorAll('*')].flatMap((el) => [el, ...(el.shadowRoot ? all(el.shadowRoot) : [])]);
    const hass = all(document).map((el) => el._hass).find(Boolean);
    if (hass) hass.user = { ...hass.user, name: 'Alex' };
    (window as any).__glasshausDemo.navigate('/my-home/home');
  });
  await page.mouse.move(5, 5); // off the cards: nothing looks hovered
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(900);

  let n = 0;
  const photo = async (times = 1) => {
    for (let i = 0; i < times; i += 1) {
      const file = `f${String(n).padStart(4, '0')}.png`;
      await frame.evaluate(() => getSelection()?.removeAllRanges()); // a drag can select a label
      await page.screenshot({ path: new URL(`en/${file}`, tmp).pathname });
      await page.evaluate(() => { document.getElementById('en').classList.remove('show'); document.getElementById('fr').classList.add('show'); });
      await page.screenshot({ path: new URL(`fr/${file}`, tmp).pathname });
      await page.evaluate(() => { document.getElementById('fr').classList.remove('show'); document.getElementById('en').classList.add('show'); });
      n += 1;
    }
  };
  const caption = (k: string | null) => page.evaluate((key) => document.querySelectorAll('.cap')
    .forEach((c: HTMLElement) => c.classList.toggle('on', c.dataset.k === key)), k);
  let pos = { x: 330, y: 840 };
  const finger = (x: number, y: number, press = false, visible = true) => page.evaluate(([x, y, press, visible]) => {
    const d = document.getElementById('finger');
    d.style.left = `${x}px`; d.style.top = `${y}px`;
    d.style.transform = press ? 'scale(.78)' : 'none';
    d.style.opacity = visible ? '1' : '0';
  }, [x, y, press, visible] as const);
  const ring = () => page.evaluate(([x, y]) => {
    const r = document.getElementById('ring');
    r.style.left = `${x}px`; r.style.top = `${y}px`;
    r.classList.remove('go'); void r.offsetWidth; r.classList.add('go');
  }, [pos.x, pos.y]);
  const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
  const goTo = async (x: number, y: number, images = 7) => {
    const from = pos;
    for (let i = 1; i <= images; i += 1) {
      const e = ease(i / images);
      const p = { x: from.x + (x - from.x) * e, y: from.y + (y - from.y) * e };
      await page.mouse.move(p.x, p.y);
      await finger(p.x, p.y);
      await photo();
    }
    pos = { x, y };
  };
  const press = async (long = false) => {
    await finger(pos.x, pos.y, true);
    await ring();
    await page.mouse.down();
    if (long) {
      for (let i = 0; i < 8; i += 1) { await page.waitForTimeout(80); await photo(); }
      await page.mouse.up();
    } else {
      // Released at once (two screenshots per frame would last long enough to count as a long press)
      await page.waitForTimeout(60);
      await page.mouse.up();
      await photo(2);
    }
    await finger(pos.x, pos.y);
  };
  const scroll = async (to: number, images: number) => {
    const from = await frame.evaluate(() => window.scrollY);
    for (let i = 1; i <= images; i += 1) {
      await frame.evaluate((y) => window.scrollTo(0, y), from + (to - from) * ease(i / images));
      await photo();
    }
  };
  // Element of the demo (shadow roots included), and its centre in stage coordinates
  const find = (source: string) => frame.evaluateHandle((s) => {
    const all = (r) => [...r.querySelectorAll('*')].flatMap((el) => [el, ...(el.shadowRoot ? all(el.shadowRoot) : [])]);
    return all(document).find(new Function('el', `return ${s}`) as any);
  }, source);
  const centre = async (source: string, fx = 0.5, fy = 0.5) => {
    const h = (await find(source)).asElement();
    if (!h) throw new Error(`Not found in the demo: ${source}`);
    const b = await h.boundingBox();
    return { x: b!.x + b!.width * fx, y: b!.y + b!.height * fy, box: b! };
  };
  const at = (source: string) => frame.evaluate((s) => {
    const all = (r) => [...r.querySelectorAll('*')].flatMap((el) => [el, ...(el.shadowRoot ? all(el.shadowRoot) : [])]);
    const el = all(document).find(new Function('el', `return ${s}`) as any);
    return el.getBoundingClientRect().top + window.scrollY;
  }, source);

  // 0. The home view: a slow tour from the greeting to the rooms
  await caption('home');
  await photo(14);
  let c: Awaited<ReturnType<typeof centre>>;
  const lights = `el.localName === 'button' && el.classList.contains('st') && el.classList.contains('on')`;
  await caption('list');
  await finger(pos.x, pos.y);
  const capsule = `el.localName === 'button' && el.classList.contains('go') && el.getRootNode().host?.localName === 'glasshaus-header-card'`;
  c = await centre(capsule);
  await goTo(c.x, c.y, 8);
  await press();
  await photo(10);
  c = await centre(lights);
  await goTo(c.x, c.y, 8);
  await press();
  await photo(12);
  c = await centre(capsule);
  await goTo(c.x, c.y, 6);
  await press();
  await photo(3);
  await finger(pos.x, pos.y, false, false);
  await caption('home');
  const rooms = `el.localName === 'glasshaus-room-scene-card' && /living/i.test(JSON.stringify(el._config))`;
  const roomTop = await at(rooms);
  await scroll(roomTop - 260, 40);
  await photo(4);

  // 1. Open the living room from its room card
  await caption('room');
  await finger(pos.x, pos.y);
  c = await centre(`el.classList?.contains('who') && el.getRootNode().host?.localName === 'glasshaus-room-scene-card' && /living/i.test(JSON.stringify(el.getRootNode().host._config))`);
  await goTo(c.x, c.y, 9);
  await press();
  await page.waitForTimeout(500);
  await frame.evaluate(() => window.scrollTo(0, 0));
  await photo(8);

  // 2. Tap: the floor lamp in the picture, off then on again
  await caption('tap');
  c = await centre(`el.localName === 'glasshaus-room-scene-card'`, 0.575, 0.43);
  await goTo(c.x, c.y, 8);
  await press();
  await photo(14);
  await press();
  await photo(14);

  const tile = (id: string) => `el.localName === 'glasshaus-tile-card' && el._config?.entity === '${id}'`;
  const lampTop = await at(tile('light.living_room_lamp'));
  // 3. Slide: the floor lamp's tile, down then up
  await caption('slide');
  await scroll(lampTop - 300, 12);
  const b = (await centre(tile('light.living_room_lamp'))).box;
  const y = b.y + b.height * 0.6;
  await goTo(b.x + b.width * 0.75, y, 7);
  await finger(pos.x, pos.y, true);
  await page.mouse.down();
  for (let i = 1; i <= 12; i += 1) { const x = b.x + b.width * (0.75 - 0.6 * (i / 12)); await page.mouse.move(x, y); await finger(x, y, true); await photo(); }
  for (let i = 1; i <= 12; i += 1) { const x = b.x + b.width * (0.15 + 0.7 * (i / 12)); await page.mouse.move(x, y); await finger(x, y, true); await photo(); }
  await page.mouse.up();
  pos = { x: b.x + b.width * 0.85, y };
  await finger(pos.x, pos.y);
  await photo(6);

  // 4. Long press: the details panel
  await caption('hold');
  await goTo(b.x + b.width * 0.45, b.y + b.height * 0.45, 6);
  await press(true);
  await photo(12);

  // 5. In the panel: the brightness slider, down then up to full, then close
  await caption('tune');
  const bar = (await centre(`el.classList?.contains('beam') && el.getRootNode().host?.localName === 'glasshaus-popup'`)).box;
  const by = bar.y + bar.height / 2;
  const level = (v: number) => bar.x + bar.height / 2 + (bar.width - bar.height) * v;
  await goTo(level(0.8), by, 8);
  await finger(pos.x, pos.y, true);
  await page.mouse.down();
  const drag = async (from: number, to: number, images: number) => {
    for (let i = 1; i <= images; i += 1) { const x = level(from + (to - from) * ease(i / images)); await page.mouse.move(x, by); await finger(x, by, true); await photo(); }
  };
  await drag(0.8, 0.3, 12);
  await drag(0.3, 0.98, 14);
  await page.mouse.up();
  pos = { x: level(0.98), y: by };
  await finger(pos.x, pos.y);
  await photo(8);
  c = await centre(`el.localName === 'button' && el.classList.contains('x') && el.getRootNode().host?.localName === 'glasshaus-popup'`);
  await goTo(c.x, c.y, 8);
  await press();
  await photo(6);

  // 6. Back home from the navigation bar, so the loop starts again where it began
  await caption('back');
  c = await centre(`el.localName === 'button' && el.classList.contains('rb') && el.getRootNode().host?.localName === 'glasshaus-nav-card' && /home/i.test(el.getAttribute('aria-label') || '')`);
  await goTo(c.x, c.y, 9);
  await press();
  await page.waitForTimeout(400);
  await frame.evaluate(() => window.scrollTo(0, 0));
  await photo(6);
  await finger(pos.x, pos.y, false, false);
  await caption('home');
  await photo(10);
  await context.close();

  // Animated WebP: full colours (the glows and the glass have no GIF banding) at a fifth of the GIF's weight
  for (const [lang, suffix] of [['en', ''], ['fr', '-fr']]) {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '12', '-i', new URL(`${lang}/f%04d.png`, tmp).pathname,
      '-c:v', 'libwebp_anim', '-lossless', '0', '-quality', '78', '-compression_level', '6', '-loop', '0',
      new URL(`${name}${suffix}.webp`, output).pathname]);
  }
  rmSync(tmp, { recursive: true, force: true });
  return n;
}
