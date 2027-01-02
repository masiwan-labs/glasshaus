// Generates the README images from the demo: desktop view, showcase images (dashboards arranged
// by hand, on every screen and from morning to evening), gesture animation (home tour, tap, drag, long press, details panel; English and French captions) and one screenshot per card,
// plus the small visuals of the showcase site's feature panels (docs/images/site/).
// Run: npm run images (after npm run build). Optional browser: CHROME_PATH=/usr/bin/google-chrome
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { showcaseImages as cardImages } from './lib/docs.ts';
import { HOUR, imageConfig, openDemo, placeCard } from './lib/page-demo.ts';
import { showcaseImages } from './lib/showcase-images.ts';
import { dashboardImages } from './lib/dashboard-images.ts';
import { confirmImage } from './lib/confirm-image.ts';
import { homeImage } from './lib/home-image.ts';
import { graphImage } from './lib/graph-image.ts';
import { roomImage } from './lib/room-image.ts';
import { shellImages } from './lib/shell-images.ts';
import { renderThemeCards } from './lib/theme-cards.ts';
import { voiceFilm } from './lib/voice-film.ts';
import { filmGestures } from './lib/gesture-film.ts';

const root = new URL('../', import.meta.url);
const output = new URL('docs/images/', root);
const cardsDir = new URL('cards/', output);
mkdirSync(cardsDir, { recursive: true });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const open = (viewport, options = {}) => openDemo(browser, viewport, options);
const view = async (page, p) => { await page.evaluate((x) => window.__glasshausDemo.navigate(`/my-home/${x}`), p); await page.waitForTimeout(600); };
const png = (buf) => `data:image/png;base64,${buf.toString('base64')}`;

/* 1. Desktop view */
{
  // The whole view: the window takes the page height, so the background and the navigation bar (in the footer) are in place
  const { page, context } = await open({ width: 1440, height: 900 }, { format: 'desktop', calm: true });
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

/* 2. Showcase images (scripts/lib/showcase-images.ts): every screen in its theme, the same home from morning
   to evening, the whole house, the wall tablet */
await showcaseImages(browser, output);

/* 2 bis. The "Dashboards" section of the READMEs: from the wizard to its dashboard, and "Rearrange" */
await dashboardImages(browser, output);

/* 2 ter. The voice command: animated for the READMEs, still for the website */
await voiceFilm(browser, output);

/* 2 quater. The question before a sensitive action, for the installation guide */
await confirmImage(browser, output);

/* 2 quinquies. The home page on a phone, the four drawings of the Graph card, four drawn rooms, the live pill and the notifications, for the READMEs and the website */
await homeImage(browser, output);
await graphImage(browser, output);
await roomImage(browser, output);
await shellImages(browser, output);

/* 2 sexies. One small card per theme, in its real colours */
await renderThemeCards(browser, new URL('themes/glasshaus-themes.yaml', root), new URL('themes/', output));

/* 3. "In action" animation (scripts/lib/gesture-film.ts): a phone on the night background with a glass caption,
   a tour of the home view, the living room opened from its card, the four README gestures, then back home */
await filmGestures(browser, output);

/* 4. Gallery: each card alone, with the config from its info file (or from the dashboard) */
const GALLERY = await Promise.all(cardImages().map(async (i) => [i.file, await imageConfig(i), i.width || 420]));
{
  const { page, context } = await open({ width: 900, height: 900 });
  // Clock stopped 5 s after the page opened: departures and "min ago" must not depend on how long the previous cards took
  await page.clock.setFixedTime(new Date(+HOUR + 5e3));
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
      const cards = [{ type: 'glasshaus-weather-card', entity: 'weather.home', scene: 'house', wide: true },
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
console.log(`README images generated: desktop, showcase, animation, ${GALLERY.length} cards and the site's feature visuals`);
