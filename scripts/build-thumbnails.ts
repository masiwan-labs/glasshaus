// README gallery thumbnails, all the same size, in Midnight: the card centred on the theme background,
// its name and tagline below. A card whose screenshot has a "gesture" (info: drag, tap) is animated,
// looping seamlessly; the others are still.
// Output: docs/images/thumbnails/<card>.webp in English and docs/images/thumbnails/fr/<card>.webp in French
// (animated or still). Run: npm run images (after npm run build).
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { chromium } from 'playwright';
import catalog from '../src/catalog.ts';
import { slugDe } from './lib/docs.ts';
import { fr } from './lib/docs-fr.ts';
import { imageConfig, openDemo, placeCard } from './lib/page-demo.ts';

const WIDTH = 400, HEIGHT = 280; // thumbnail size (CSS px; images at scale 2)
const output = new URL('../docs/images/thumbnails/', import.meta.url);
rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
const tmp = new URL('../docs/images/tmp-thumbnails/', import.meta.url);
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});

let total = 0;
for (const lang of ['en', 'fr']) for (const c of catalog) {
  const i = c.images?.[0];
  if (!i) continue;
  const tr = (s: string) => (lang === 'fr' ? fr(s) : s);
  const dir = lang === 'en' ? output : new URL('fr/', output);
  mkdirSync(dir, { recursive: true });
  const cfg = await imageConfig({ ...i, card: c });
  const { page, context } = await openDemo(browser, { width: 900, height: 900 }, { theme: 'Glasshaus Midnight', animations: !!i.gesture, scale: 2, lang });
  await page.evaluate(() => (window as any).__glasshausDemo.navigate('/my-home/home'));
  await page.waitForTimeout(400);
  await placeCard(page, cfg, i.width || 420);
  await page.waitForTimeout(400); // data that arrives after the card (weather forecast) makes it taller: measure it complete
  // The thumbnail: theme background, rounded corners, card shrunk if needed to fit, name and tagline
  await page.evaluate(({ w, h, name, tagline }) => {
    const style = document.createElement('style');
    style.textContent = 'html,body{background:transparent!important}';
    document.head.append(style);
    const frame = document.getElementById('frame');
    const tileCfg = document.createElement('div');
    tileCfg.id = 'tile';
    tileCfg.style.cssText = `width:${w}px;height:${h}px;border-radius:26px;overflow:hidden;display:flex;flex-direction:column;box-sizing:border-box;
      background:radial-gradient(circle at 18% 12%,#2b3a63 0,transparent 55%),radial-gradient(circle at 88% 95%,#6b4a2b 0,transparent 50%),#0d1322;
      box-shadow:inset 0 0 0 1px rgba(255,255,255,.10);font-family:Manrope,'Segoe UI',system-ui,sans-serif;color:#e8ecf5`;
    const zone = document.createElement('div');
    zone.style.cssText = 'flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:18px 18px 0';
    const text = document.createElement('div');
    text.style.cssText = 'padding:12px 22px 18px';
    text.innerHTML = '<div style="font-size:17px;font-weight:700;letter-spacing:.2px"></div><div style="font-size:12.5px;opacity:.68;margin-top:3px;line-height:1.35"></div>';
    (text.children[0] as HTMLElement).textContent = name;
    (text.children[1] as HTMLElement).textContent = tagline;
    frame.parentElement.append(tileCfg);
    tileCfg.append(zone, text);
    zone.append(frame);
    frame.style.padding = '0';
    const slot = zone.getBoundingClientRect();
    const fitsWidth = (slot.width - 36) / frame.offsetWidth, fitsHeight = (slot.height - 18) / frame.offsetHeight;
    if (fitsHeight < 0.6) {
      // Very tall card (wizard): show its top, readable, fading out towards the bottom
      frame.style.zoom = String(Math.min(1, fitsWidth));
      zone.style.cssText += ';align-items:flex-start;overflow:hidden;-webkit-mask-image:linear-gradient(#000 65%,transparent);mask-image:linear-gradient(#000 65%,transparent)';
    } else frame.style.zoom = String(Math.min(1, fitsWidth, fitsHeight));
  }, { w: WIDTH, h: HEIGHT, name: tr(c.name), tagline: tr(i.tagline || c.description) });
  await page.waitForTimeout(1200); // entrance done: a loop starts on the settled card
  const tileCfg = page.locator('#tile');
  const name = slugDe(c.tag);
  const g = i.gesture;
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp, { recursive: true });
  let n = 0;
  const photo = async (times = 1) => {
    for (let k = 0; k < times; k += 1) {
      await tileCfg.screenshot({ path: new URL(`f${String(n).padStart(4, '0')}.png`, tmp).pathname, omitBackground: true });
      n += 1;
    }
  };
  const b = await page.locator('#frame > *').boundingBox();
  if (!g) {
    await photo(); // no gesture: a still thumbnail
  } else if (g.type === 'drag') {
    const y = b.y + b.height * (g.y ?? 0.6);
    const dragTo = async (de: number, a: number, steps: number, photograph: boolean) => {
      for (let k = 0; k <= steps; k += 1) { await page.mouse.move(b.x + b.width * (de + (a - de) * (k / steps)), y); if (photograph) await photo(); }
    };
    // Start value = end value (the finger ends where it started): the loop joins without a jump
    await page.mouse.move(b.x + b.width * 0.8, y);
    await page.mouse.down();
    await dragTo(0.8, 0.75, 2, false);
    await page.mouse.up();
    await page.waitForTimeout(600);
    await photo(6);
    await page.mouse.down();
    await dragTo(0.75, 0.15, 10, true);
    await dragTo(0.15, 0.75, 10, true);
    await page.mouse.up();
    await page.waitForTimeout(400);
    await photo(6);
  } else {
    const pt = [b.x + b.width * (g.x ?? 0.5), b.y + b.height * (g.y ?? 0.5)] as const;
    await photo(6);
    await page.mouse.click(...pt);
    await photo(14);
    await page.mouse.click(...pt); // back to the start state: the loop joins up
    await photo(10);
  }
  await context.close();
  const file = new URL(`${name}.webp`, dir).pathname;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '12', '-i', new URL('f%04d.png', tmp).pathname,
    ...(n > 1 ? ['-c:v', 'libwebp_anim', '-loop', '0'] : ['-c:v', 'libwebp', '-frames:v', '1']), '-quality', '82', '-compression_level', '6', file]);
  total += statSync(file).size;
}
rmSync(tmp, { recursive: true, force: true });
await browser.close();
console.log(`README thumbnails: ${readdirSync(output).filter((f) => f.endsWith('.webp')).length} cards in English and French, ${(total / 1e6).toFixed(1)} MB`);
