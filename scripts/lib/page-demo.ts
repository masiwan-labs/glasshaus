// A demo page (demo/glasshaus-demo.html) ready for a screenshot: fixed time (identical images
// from one run to the next), daytime, toolbar removed, neutral first name. Used by build-images and build-thumbnails.
import type { Browser } from 'playwright';

const demo = new URL('../../demo/glasshaus-demo.html?test', import.meta.url).href;
export const HOUR = new Date('2026-06-20T10:30:00');
export const EVENING = new Date('2026-06-20T21:42:00'); // calm: the visitors' house, in the evening

export async function openDemo(browser: Browser, viewport: { width: number; height: number },
  { format = 'mobile', theme = 'Glasshaus Midnight', look = 'dark', animations = false, scale = 0, lang = 'en', weather = '', calm = false, names = false, time = calm ? EVENING : HOUR } = {}) {
  const context = await browser.newContext({
    viewport, deviceScaleFactor: scale || (animations ? 1 : 2), reducedMotion: animations ? 'no-preference' : 'reduce',
  });
  const page = await context.newPage();
  await page.clock.install({ time });
  await page.goto(`${demo}${calm ? '&calm' : ''}${lang === 'en' ? '' : `&lang=${lang}`}${names ? '&names' : ''}`);
  await page.click(`button[data-layout="${format}"]`);
  await page.click(`button[data-theme="${theme}"]`);
  await page.click(`button[data-look="${look}"]`);
  if (!calm && await page.isChecked('#night')) await page.click('#night');
  if (weather) await page.selectOption('#cond', weather);
  await page.mouse.move(0, 0); // off the cards: nothing looks hovered
  await page.evaluate(() => {
    document.querySelector('.bar')?.remove(); // demo toolbar
    document.getElementById('bar-toggle')?.remove(); // and its hide / show button
    // Neutral first name in the greeting of public images
    const find = (r) => [...r.querySelectorAll('*')].flatMap((el) => [el, ...(el.shadowRoot ? find(el.shadowRoot) : [])]);
    const hass = find(document).map((el) => el._hass).find(Boolean);
    if (hass) { hass.user = { ...hass.user, name: 'Alex' }; (window as any).__glasshausHass = hass; }
    (window as any).__glasshausDemo.navigate((window as any).__glasshausDemo.path);
  });
  await page.waitForTimeout(300);
  return { page, context };
}

/* Configuration captured for an info image: complete if it has a "type", otherwise added to the first
   card of that type in the "Home" dashboard */
export async function imageConfig(i: { config?: any; card: { tag: string } }) {
  const { default: dash } = await import(new URL('../../dashboard/dashboard.ts', import.meta.url).href);
  const allOnes = dash.views.flatMap((v) => v.cards[0].cards);
  const type = `custom:${i.card.tag}`;
  const cfg = i.config && i.config.type ? i.config : { ...allOnes.find((c) => c.type === type), ...(i.config || {}) };
  if (!cfg.type) throw new Error(`${i.card.tag}: no card of this type in the dashboard, give a complete "config" in its info`);
  return cfg;
}

/* Puts a single card in the page, in a frame of the given width */
export async function placeCard(page, cfg, width: number) {
  await page.evaluate(([c, w]) => {
    const hass = (window as any).__glasshausHass;
    const view = document.querySelector('.view');
    view.innerHTML = `<div id="frame" style="width:${w}px;padding:20px;box-sizing:content-box"></div>`;
    const el: any = document.createElement(c.type.replace('custom:', ''));
    el.setConfig({ ...c, span: undefined, mobile_span: undefined, row_span: undefined });
    document.getElementById('frame').appendChild(el);
    if ((window as any).__glasshausDemo.follow) (window as any).__glasshausDemo.follow(el); else el.hass = hass;
  }, [cfg, width]);
}
