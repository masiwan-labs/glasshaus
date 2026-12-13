// Generates the README images from the demo: header image (three themes on a phone),
// desktop view, gesture animation (tap, drag, long press, details panel) and one screenshot per card.
// Run: npm run images (after npm run build). Optional browser: CHROME_PATH=/usr/bin/google-chrome
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { showcaseImages } from './lib/docs.ts';
import { imageConfig, openDemo, placeCard } from './lib/page-demo.ts';

const root = new URL('../', import.meta.url);
const output = new URL('docs/images/', root);
const cardsDir = new URL('cards/', output);
mkdirSync(cardsDir, { recursive: true });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const THEMES = [['Glasshaus Midnight', 'Midnight'], ['Glasshaus Frost', 'Frost'], ['Glasshaus Pastel', 'Pastel']];
const open = (viewport, options = {}) => openDemo(browser, viewport, options);
const view = async (page, p) => { await page.evaluate((x) => window.__glasshausDemo.navigate(`/my-home/${x}`), p); await page.waitForTimeout(600); };
const png = (buf) => `data:image/png;base64,${buf.toString('base64')}`;

/* 1. Header: the home view on a phone in the three themes */
const screens = [];
for (const [theme, name] of THEMES) {
  const { page, context } = await open({ width: 390, height: 820 }, { theme });
  await view(page, 'home');
  screens.push([name, await page.screenshot()]);
  await context.close();
}
{
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 }, deviceScaleFactor: 1.5 });
  await page.setContent(`<!doctype html><html><head><style>
    body{margin:0;height:760px;display:flex;align-items:center;justify-content:center;gap:44px;font-family:system-ui,sans-serif;
      background:radial-gradient(circle at 20% 15%,#2b3a63 0,transparent 45%),radial-gradient(circle at 85% 90%,#6b4a2b 0,transparent 40%),#0d1322}
    figure{margin:0;text-align:center;color:#e8ecf5;font-size:20px;font-weight:600;letter-spacing:.3px}
    .tel{width:330px;height:640px;border-radius:44px;padding:9px;background:#05070c;box-shadow:0 30px 60px rgba(0,0,0,.45),0 0 0 1px rgba(255,255,255,.12)}
    .tel img{width:100%;height:100%;object-fit:cover;object-position:top;border-radius:36px;display:block}
    figcaption{margin-top:18px;opacity:.85}
  </style></head><body>${screens.map(([name, b]) => `<figure><div class="tel"><img src="${png(b)}"></div><figcaption>${name}</figcaption></figure>`).join('')}</body></html>`);
  await page.waitForTimeout(300);
  await page.screenshot({ path: new URL('preview-themes.png', output).pathname });
  await page.close();
}

/* 2. Vue desktop */
{
  // The whole view: the window takes the page height, so the background and the navigation bar (in the footer) are in place
  const { page, context } = await open({ width: 1440, height: 900 }, { format: 'desktop' });
  await view(page, 'home');
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.setViewportSize({ width: 1440, height: height });
  await page.waitForTimeout(400);
  const buf = await page.screenshot();
  await context.close();
  const p = await browser.newPage({ viewport: { width: 1440, height: height }, deviceScaleFactor: 1 });
  await p.setContent(`<body style="margin:0"><img src="${png(buf)}" style="width:1440px;height:${height}px;display:block"></body>`);
  await p.screenshot({ path: new URL('preview-desktop.png', output).pathname });
  await p.close();
}

/* 3. "In action" animation: a finger (white dot) performs the four README gestures.
   Short press to turn on, drag to adjust, long press to open the details panel,
   pick a colour in the panel, then close.
   Frames captured one by one (no video), assembled into a GIF by ffmpeg. */
{
  const tmp = new URL('tmp-gif/', output);
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp, { recursive: true });
  const { page, context } = await open({ width: 390, height: 700 }, { animations: true });
  await page.evaluate(() => {
    document.documentElement.style.scrollBehavior = 'auto';
    const d = document.createElement('div');
    d.id = 'finger';
    d.style.cssText = 'position:fixed;left:0;top:0;width:38px;height:38px;margin:-19px 0 0 -19px;border-radius:50%;'
      + 'background:rgba(255,255,255,.28);border:2px solid rgba(255,255,255,.85);box-shadow:0 4px 14px rgba(0,0,0,.35);'
      + 'pointer-events:none;z-index:2147483647;opacity:0;transition:none';
    document.body.appendChild(d);
  });
  let n = 0;
  const photo = async (times = 1) => {
    for (let i = 0; i < times; i += 1) {
      await page.screenshot({ path: new URL(`f${String(n).padStart(4, '0')}.png`, tmp).pathname });
      n += 1;
    }
  };
  // The finger follows the mouse; it shrinks when it presses
  let pos = { x: 300, y: 640 };
  const finger = (x, y, press = false, visible = true) => page.evaluate(([x, y, press, visible]) => {
    const d = document.getElementById('finger');
    d.style.left = `${x}px`; d.style.top = `${y}px`;
    d.style.transform = press ? 'scale(.78)' : 'none';
    d.style.opacity = visible ? '1' : '0';
  }, [x, y, press, visible]);
  const goTo = async (x, y, images = 6) => {
    const de = pos;
    for (let i = 1; i <= images; i += 1) {
      const t = i / images, e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      const p = { x: de.x + (x - de.x) * e, y: de.y + (y - de.y) * e };
      await page.mouse.move(p.x, p.y);
      await finger(p.x, p.y);
      await photo();
    }
    pos = { x, y };
  };
  const press = async (long = false) => {
    await finger(pos.x, pos.y, true);
    await page.mouse.down();
    if (long) { for (let i = 0; i < 8; i += 1) { await page.waitForTimeout(80); await photo(); } }
    else await photo(2);
    await page.mouse.up();
    await finger(pos.x, pos.y);
  };
  const find = (filterFn) => page.evaluateHandle((source) => {
    const everyone = (r) => [...r.querySelectorAll('*')].flatMap((el) => [el].concat(el.shadowRoot ? everyone(el.shadowRoot) : []));
    return everyone(document).find(new Function('el', `return ${source}`));
  }, filterFn);
  const center = async (el, fx = 0.5, fy = 0.5) => {
    const b = await el.boundingBox();
    return { x: b.x + b.width * fx, y: b.y + b.height * fy };
  };

  await view(page, 'living-room');
  const tileEl = (id) => find(`el.localName === 'glasshaus-tile-card' && el._config?.entity === '${id}'`);
  const ceiling = await tileEl('light.living_room_ceiling');
  const lamp = await tileEl('light.living_room_lamp');
  await lamp.evaluate((t) => t.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(800);
  await finger(pos.x, pos.y);
  await photo(8);

  // 1. Short tap: turns on the ceiling light
  let c = await center(ceiling);
  await goTo(c.x, c.y, 8);
  await press();
  await photo(10);

  // 2. Drag: sets the floor lamp, down then up
  const b = await lamp.boundingBox();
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

  // 3. Long press: opens the details panel
  await goTo(b.x + b.width * 0.45, b.y + b.height * 0.45, 6);
  await press(true);
  await photo(12);

  // 4. In the panel: a colour, then close
  const rose = await find(`el.classList?.contains('sw') && el.dataset.sw === '4'`);
  c = await center(rose);
  await goTo(c.x, c.y, 8);
  await press();
  await photo(12);
  const close = await find(`el.localName === 'button' && el.classList.contains('x') && el.getRootNode().host?.localName === 'glasshaus-popup'`);
  c = await center(close);
  await goTo(c.x, c.y, 8);
  await press();
  await photo(8);
  await finger(pos.x, pos.y, false, false);
  await photo(14);
  await context.close();
  const gif = new URL('demo-interactions.gif', output).pathname;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '12', '-i', new URL('f%04d.png', tmp).pathname, '-vf',
    'scale=320:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=sierra2_4a', gif]);
  rmSync(tmp, { recursive: true, force: true });
}

/* 4. Gallery: each card alone, with the config from its info file (or from the dashboard) */
const GALLERY = await Promise.all(showcaseImages().map(async (i) => [i.file, await imageConfig(i), i.width || 420]));
{
  const { page, context } = await open({ width: 900, height: 900 });
  await page.evaluate(() => window.__glasshausDemo.navigate('/my-home/home'));
  for (const [name, cfg, width] of GALLERY) {
    await placeCard(page, cfg, width);
    await page.waitForTimeout(500);
    await page.locator('#frame').screenshot({ path: new URL(`${name}.png`, cardsDir).pathname });
  }
  await context.close();
}

await browser.close();
writeFileSync(new URL('README.txt', output), 'Images generated by scripts/build-images.ts (npm run images): do not edit by hand.\n');
console.log(`README images generated: header, desktop, animation and ${GALLERY.length} cards`);
