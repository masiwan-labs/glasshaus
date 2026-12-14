// Generates the README images from the demo: desktop view, header image (hand-arranged
// screens on a computer and two phones, in the three themes), gesture animation (tap, drag, long press, details panel) and one screenshot per card,
// plus the small visuals of the showcase site's feature panels (docs/images/site/).
// Run: npm run images (after npm run build). Optional browser: CHROME_PATH=/usr/bin/google-chrome
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { showcaseImages } from './lib/docs.ts';
import { imageConfig, openDemo, placeCard } from './lib/page-demo.ts';
import showcase from './lib/showcase.ts';

const root = new URL('../', import.meta.url);
const output = new URL('docs/images/', root);
const cardsDir = new URL('cards/', output);
mkdirSync(cardsDir, { recursive: true });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const THEMES = [['Glasshaus Midnight', 'Midnight'], ['Glasshaus Frost', 'Frost'], ['Glasshaus Pastel', 'Pastel']];
const open = (viewport, options = {}) => openDemo(browser, viewport, options);
const view = async (page, p) => { await page.evaluate((x) => window.__glasshausDemo.navigate(`/my-home/${x}`), p); await page.waitForTimeout(600); };
const png = (buf) => `data:image/png;base64,${buf.toString('base64')}`;

/* 1. Desktop view */
{
  // The whole view: the window takes the page height, so the background and the navigation bar (in the footer) are in place
  const { page, context } = await open({ width: 1440, height: 900 }, { format: 'desktop' });
  await view(page, 'home');
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.setViewportSize({ width: 1440, height: height });
  await page.waitForTimeout(400);
  const desktop = await page.screenshot();
  await context.close();
  const p = await browser.newPage({ viewport: { width: 1440, height: height }, deviceScaleFactor: 1 });
  await p.setContent(`<body style="margin:0"><img src="${png(desktop)}" style="width:1440px;height:${height}px;display:block"></body>`);
  await p.screenshot({ path: new URL('preview-desktop.png', output).pathname });
  await p.close();
}

/* 2. Header: hand-arranged screens (scripts/lib/showcase.ts) — the desktop in a window (Midnight),
   the living room on one phone (Frost), energy on the other (Pastel), each named by a glass tag,
   on the showcase site's background (three soft glows, fine grain, Manrope) */
{
  const shot = async (config, viewport, options) => {
    const { page, context } = await open(viewport, options);
    await page.evaluate((c) => {
      const host = document.querySelector('.view');
      host.innerHTML = '';
      const el: any = document.createElement('glasshaus-layout-card');
      el.setConfig(c);
      host.appendChild(el);
      window.__glasshausDemo.follow(el);
    }, config);
    await page.waitForTimeout(800);
    if (options.format === 'desktop') {
      // The whole page, so the navigation bar sits under the cards
      await page.setViewportSize({ width: viewport.width, height: await page.evaluate(() => document.documentElement.scrollHeight) });
      await page.waitForTimeout(400);
    }
    const buf = await page.screenshot();
    await context.close();
    return buf;
  };
  const screen = await shot(showcase.desktop, { width: 1440, height: 900 }, { format: 'desktop' });
  const left = await shot(showcase.livingRoom, { width: 390, height: 844 }, { theme: 'Glasshaus Frost' });
  const right = await shot(showcase.energy, { width: 390, height: 844 }, { theme: 'Glasshaus Pastel' });
  const tag = (x, name, word, swatch, glow) => `<div class="tag" style="left:${x}px"><i style="background:${swatch};--glow:${glow}"></i>${name}<small>${word}</small></div>`;
  const grain = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";
  const page = await browser.newPage({ viewport: { width: 1280, height: 680 }, deviceScaleFactor: 1.5 });
  await page.setContent(`<!doctype html><html><head>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@600;700&display=swap">
  <style>
    *{box-sizing:border-box}
    body{margin:0;width:1280px;height:680px;overflow:hidden;position:relative;background:#0b111e;font-family:Manrope,'Segoe UI',system-ui,sans-serif}
    .glow{position:absolute;width:760px;height:760px;border-radius:50%;filter:blur(110px)}
    .g1{background:#2c4f86;top:-380px;left:-200px;opacity:.55}
    .g2{background:#6a5a9e;top:200px;right:-420px;opacity:.45}
    .g3{background:#1d5a5a;bottom:-520px;left:260px;opacity:.5}
    body::after{content:'';position:absolute;inset:0;z-index:9;opacity:.06;mix-blend-mode:overlay;background-image:${grain}}
    .window{position:absolute;left:290px;top:40px;width:700px;border-radius:20px;overflow:hidden;background:#0c1322;
      box-shadow:0 50px 100px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.16)}
    .window .bar{height:30px;display:flex;align-items:center;gap:7px;padding:0 14px;background:rgba(255,255,255,.06);border-bottom:1px solid rgba(255,255,255,.08)}
    .window .bar i{width:10px;height:10px;border-radius:50%;background:rgba(255,255,255,.22)}
    .window img{width:100%;display:block}
    .phone{position:absolute;top:100px;width:300px;height:640px;padding:8px;border-radius:46px;background:#05070c;z-index:2;
      box-shadow:0 50px 90px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.16),inset 0 0 0 2px rgba(255,255,255,.06)}
    .phone img{width:100%;height:100%;object-fit:cover;object-position:top;border-radius:38px;display:block}
    .left{left:22px;transform:rotate(-3deg)} .right{right:22px;transform:rotate(3deg)}
    .fade{position:absolute;left:0;right:0;bottom:0;height:150px;background:linear-gradient(transparent,#0b111e 88%);z-index:3}
    .tag{position:absolute;z-index:6;top:596px;transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:9px 18px 9px 10px;border-radius:999px;
      background:rgba(12,18,32,.62);border:1px solid rgba(255,255,255,.14);backdrop-filter:blur(22px) saturate(140%);
      box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 18px 40px rgba(0,0,0,.35);color:#f4f6fb;font-weight:700;font-size:15px;letter-spacing:.01em}
    .tag i{width:18px;height:18px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(255,255,255,.35),0 0 12px var(--glow)}
    .tag small{font-weight:600;font-size:12px;color:rgba(236,240,250,.6);margin-left:2px}
  </style></head><body>
    <div class="glow g1"></div><div class="glow g2"></div><div class="glow g3"></div>
    <div class="window"><div class="bar"><i></i><i></i><i></i></div><img src="${png(screen)}"></div>
    <div class="phone left"><img src="${png(left)}"></div>
    <div class="phone right"><img src="${png(right)}"></div>
    <div class="fade"></div>
    ${tag(185, 'Frost', 'light', 'linear-gradient(135deg,#ffffff,#bcd3ea)', 'rgba(188,211,234,.5)')}
    ${tag(640, 'Midnight', 'dark', 'linear-gradient(135deg,#4d7fd0,#0b111e)', 'rgba(77,127,208,.55)')}
    ${tag(1095, 'Pastel', 'soft', 'linear-gradient(135deg,#c9b8f0,#f3c9dc)', 'rgba(201,184,240,.55)')}
  </body></html>`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await page.screenshot({ path: new URL('preview-themes.png', output).pathname });
  await page.close();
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

/* 5. Showcase site: one real visual per feature panel (details panel, animations, visual editor) */
{
  const siteDir = new URL('site/', output);
  mkdirSync(siteDir, { recursive: true });
  const find = (page, filterFn) => page.evaluateHandle((source) => {
    const everyone = (r) => [...r.querySelectorAll('*')].flatMap((el) => [el].concat(el.shadowRoot ? everyone(el.shadowRoot) : []));
    return everyone(document).find(new Function('el', `return ${source}`));
  }, filterFn);
  const tile = (page, id) => find(page, `el.localName === 'glasshaus-tile-card' && el._config?.entity === '${id}'`);

  // Details panel: a long press on the floor lamp opens its panel (brightness, white temperature, colours)
  {
    const { page, context } = await open({ width: 400, height: 860 });
    await view(page, 'living-room');
    const lamp = await tile(page, 'light.living_room_lamp');
    await lamp.evaluate((t) => t.scrollIntoView({ block: 'center' }));
    const b = await lamp.boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down(); await page.waitForTimeout(900); await page.mouse.up();
    await page.waitForTimeout(900);
    await page.locator('glasshaus-popup .sheet').screenshot({ path: new URL('details-panel.png', siteDir).pathname });
    await context.close();
  }

  // Subtle animations: rain in the weather, a spinning fan, a shutter whose slats follow its position
  {
    const tmp = new URL('tmp-anim/', siteDir);
    rmSync(tmp, { recursive: true, force: true });
    mkdirSync(tmp, { recursive: true });
    const { page, context } = await open({ width: 440, height: 520 }, { animations: true, weather: 'rainy' });
    await page.evaluate(() => {
      const view = document.querySelector('.view');
      view.innerHTML = '<div id="frame" style="width:400px;padding:20px;box-sizing:content-box;display:grid;grid-template-columns:1fr 1fr;gap:12px"></div>';
      const cards = [{ type: 'glasshaus-weather-card', entity: 'weather.home', wide: true },
        { type: 'glasshaus-tile-card', entity: 'fan.living_room', icon: 'mdi:fan' }, { type: 'glasshaus-tile-card', entity: 'cover.bedroom_shutter' }];
      for (const { type, wide, ...cfg } of cards) {
        const el: any = document.createElement(type);
        el.setConfig({ type: `custom:${type}`, ...cfg });
        if (wide) el.style.gridColumn = '1 / -1';
        document.getElementById('frame').appendChild(el);
        (window as any).__glasshausDemo.follow(el);
      }
    });
    await page.waitForTimeout(800);
    for (const id of ['fan.living_room', 'cover.bedroom_shutter']) await (await tile(page, id)).click();
    const frame = page.locator('#frame');
    // The shutter opens then closes again, so that the loop starts over where it ended
    for (let i = 0; i < 56; i += 1) {
      if (i === 28) await (await tile(page, 'cover.bedroom_shutter')).click();
      await frame.screenshot({ path: new URL(`f${String(i).padStart(4, '0')}.png`, tmp).pathname });
      await page.waitForTimeout(70);
    }
    await context.close();
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '10', '-i', new URL('f%04d.png', tmp).pathname, '-vf',
      'scale=340:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=sierra2_4a', new URL('animations.gif', siteDir).pathname]);
    rmSync(tmp, { recursive: true, force: true });
  }

  // Visual editor: the real form of a tile card, as in "Edit card"
  {
    const context = await browser.newContext({ viewport: { width: 1180, height: 900 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto(new URL('demo/glasshaus-editor.html', root).href);
    await page.locator('#types button', { hasText: /^Tile$/ }).click();
    await page.waitForTimeout(800);
    await page.locator('.panel').screenshot({ path: new URL('editor.png', siteDir).pathname });
    await context.close();
  }
}

await browser.close();
writeFileSync(new URL('README.txt', output), 'Images generated by scripts/build-images.ts (npm run images): do not edit by hand.\n');
console.log(`README images generated: header, desktop, animation, ${GALLERY.length} cards and the site's feature visuals`);
