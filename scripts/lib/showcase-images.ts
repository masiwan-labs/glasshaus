// The showcase images of the READMEs and the website, from the dashboards of showcase.ts:
//   docs/images/preview-themes.png            every screen: a computer, a wall tablet and a phone, each in its theme
//   docs/images/showcase/day-night.webp       animation: the same dashboard from morning to evening, and back
//   docs/images/showcase/day.webp, night.webp (and -phone): the two sides of the website's slider
//   docs/images/showcase/home.webp            the whole house on one screen
//   docs/images/showcase/wall.webp            the tablet on a wall
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import type { Browser } from 'playwright';
import { HOUR, openDemo } from './page-demo.ts';
import { manropeStyle } from './font.ts';
import showcase, { type Screen } from './showcase.ts';

const png = (buf: Buffer) => `data:image/png;base64,${buf.toString('base64')}`;
const PHONE = { width: 390, height: 844 };

/* One dashboard, at its size or on a phone. The columns end together on a large screen:
   the last card of each moves down by up to 8 px for that, beyond it an error says which columns don't. */
async function capture(browser: Browser, name: string, screen: Screen, phone = false): Promise<Buffer> {
  const time = new Date(HOUR);
  const [h, m] = screen.time.split(':').map(Number);
  time.setHours(h, m);
  const { page, context } = await openDemo(browser, phone ? PHONE : screen.size, { format: phone ? 'mobile' : 'desktop', theme: screen.theme, look: screen.look, time });
  try {
    /* Airy density of the Glasshaus panel (src/core/settings.ts), on the demo's own grid */
    if (screen.airy && !phone) await page.addStyleTag({ content: ':root{--ghs-pad:1.15}.sv{gap:28px!important;padding:24px 28px!important}.sec{gap:14px!important}' });
    await page.addStyleTag({ content: 'body[data-layout] .view{max-width:none}.pied{padding-top:0}' });
    const states: Screen['states'] = Object.fromEntries(Object.entries(screen.states).map(([id, [state, attributes]]) =>
      [id, [state, { ...attributes, ...(attributes?.media_position ? { media_position_updated_at: time.toISOString() } : {}) }]]));
    await page.evaluate(([view, s]) => window.__glasshausDemo.show(view, s), [screen.view, states] as const);
    await page.waitForTimeout(1000);
    if (!phone) {
      const ends = await page.evaluate(() => {
        const last = [...document.querySelectorAll('.sec')].slice(1).map((s) => s.lastElementChild as HTMLElement);
        const found = last.map((c) => Math.round(c.getBoundingClientRect().bottom));
        const end = Math.max(...last.map((c) => c.getBoundingClientRect().bottom));
        for (const c of last) c.style.transform = `translateY(${end - c.getBoundingClientRect().bottom}px)`;
        return found;
      });
      if (Math.max(...ends) - Math.min(...ends) > 8) throw new Error(`Showcase "${name}": the columns end at ${ends.join(', ')} px, adjust the heights in scripts/lib/showcase.ts`);
    }
    return await page.screenshot();
  } finally { await context.close(); }
}

const STYLE = `${manropeStyle()}<style>
  *{box-sizing:border-box}html,body{height:100%}body{margin:0;overflow:hidden;position:relative;font-family:Manrope,'Segoe UI',system-ui,sans-serif}img{display:block}
  .glow{position:absolute;border-radius:50%;filter:blur(110px)}
  .screen{position:absolute;padding:11px;border-radius:26px;background:linear-gradient(160deg,#2b303b,#0a0c11 30%);
    box-shadow:0 50px 90px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.14),inset 0 1px 0 rgba(255,255,255,.25)}
  .screen img{width:100%;border-radius:16px}
  .phone{position:absolute;padding:8px;border-radius:44px;background:#07090e;box-shadow:0 44px 80px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.2)}.phone img{width:100%;border-radius:36px}
  .tag{position:absolute;transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:9px 18px 9px 10px;border-radius:999px;background:rgba(12,18,32,.72);border:1px solid rgba(255,255,255,.16);
    backdrop-filter:blur(22px) saturate(140%);box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 18px 40px rgba(0,0,0,.35);color:#f4f6fb;font-weight:700;font-size:15px}
  .tag i{width:18px;height:18px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(255,255,255,.35)}.tag small{font-weight:600;font-size:12px;color:rgba(236,240,250,.65)}
</style>`;
const GLOWS = `<div class="glow" style="width:900px;height:900px;left:-250px;top:-450px;background:#2c4f86;opacity:.6"></div>
  <div class="glow" style="width:900px;height:900px;right:-350px;top:100px;background:#8a5130;opacity:.42"></div>
  <div class="glow" style="width:900px;height:700px;left:200px;bottom:-560px;background:#1d6a62;opacity:.55"></div>`;

/* A small scene drawn to scale, about 28 px per cm: an 11-inch tablet (27 cm), a 31 cm bedside lamp, a coffee cup, two books */
const wallScene = (img: string) => `<body style="background:#5d5e50">
  <div style="position:absolute;inset:0;background:radial-gradient(760px 720px at 1290px 400px,rgba(255,208,145,.95),rgba(255,190,115,.4) 50%,transparent 78%),radial-gradient(900px 700px at 150px 0,rgba(210,215,190,.25),transparent),linear-gradient(#62634f,#4b4b3e)"></div>
  <div class="screen" style="left:130px;top:84px;width:760px;padding:16px;border-radius:30px;box-shadow:-10px 26px 34px rgba(20,18,10,.5),-2px 5px 8px rgba(20,18,10,.45),0 0 0 1px rgba(255,255,255,.14)"><img src="${img}"></div>
  <svg viewBox="0 0 1600 1000" style="position:absolute;inset:0"><defs>
    <linearGradient id="wood" x2="0" y2="1"><stop stop-color="#b07b4c"/><stop offset="1" stop-color="#744928"/></linearGradient>
    <linearGradient id="shade" x2="0" y2="1"><stop stop-color="#fff2d8"/><stop offset=".6" stop-color="#fbd6a0"/><stop offset="1" stop-color="#f3b76e"/></linearGradient>
    <linearGradient id="brass" x2="1"><stop stop-color="#8d6632"/><stop offset=".4" stop-color="#e2bb7c"/><stop offset="1" stop-color="#8d6632"/></linearGradient>
    <linearGradient id="clay" x2="1"><stop stop-color="#b3a88f"/><stop offset=".6" stop-color="#ece2cc"/><stop offset="1" stop-color="#fff0d4"/></linearGradient>
    <filter id="soft"><feGaussianBlur stdDeviation="9"/></filter></defs>
    <path d="M0 888h1600v112H0z" fill="url(#wood)"/><path d="M0 888h1600v9H0z" fill="#e0ad77"/><path d="M0 948h1600" stroke="#4d2f19" stroke-width="5" opacity=".55"/>
    <g fill="#2c180b" opacity=".5" filter="url(#soft)"><ellipse cx="1290" cy="893" rx="190" ry="9"/><ellipse cx="420" cy="893" rx="330" ry="9"/></g>
    <path d="M1279 520h22v320h-22z" fill="url(#brass)"/><path d="M1150 888c0-46 60-62 140-62s140 16 140 62z" fill="url(#clay)"/>
    <path d="M1138 120h304l108 420h-520z" fill="url(#shade)"/><path d="M1138 120h304l3 10h-310zM1033 529h514l3 11h-520z" fill="#d99c55" opacity=".55"/>
    <rect x="130" y="832" width="600" height="56" rx="5" fill="#8a4b38"/><rect x="722" y="838" width="8" height="44" fill="#f0e4cc"/><rect x="176" y="832" width="10" height="56" fill="#e3b98a" opacity=".7"/>
    <rect x="160" y="786" width="540" height="46" rx="5" fill="#3f5a55"/><rect x="692" y="791" width="8" height="36" fill="#f0e4cc"/><rect x="206" y="786" width="8" height="46" fill="#d8c79c" opacity=".7"/>
    <g transform="translate(20 786) scale(.7) translate(0 -786)"><path d="M590 610c70-14 92 20 84 62-8 40-46 62-92 62" fill="none" stroke="#d9cfba" stroke-width="24"/>
      <path d="M352 560h244v150c0 50-30 76-76 76h-92c-46 0-76-26-76-76z" fill="url(#clay)"/><ellipse cx="474" cy="560" rx="122" ry="13" fill="#8f836b"/><ellipse cx="474" cy="563" rx="108" ry="9" fill="#4a2c18"/></g>
  </svg></body>`;

export async function showcaseImages(browser: Browser, output: URL): Promise<void> {
  const dir = new URL('showcase/', output);
  const tmp = new URL('.showcase/', output);
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  mkdirSync(tmp, { recursive: true });
  const webp = (name: string, buf: Buffer, width: number) => {
    const source = new URL(`${name}.png`, tmp);
    writeFileSync(source, buf);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', source.pathname, '-vf', `scale=${width}:-2:flags=lanczos`, '-c:v', 'libwebp', '-frames:v', '1', '-quality', '86', '-compression_level', '6', new URL(`${name}.webp`, dir).pathname]);
  };
  /* A composition: HTML drawn at a given size */
  const compose = async (html: string, width: number, height: number, scale: number) => {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
    await page.setContent(`<!doctype html><html><head>${STYLE}</head>${html}</html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    return page;
  };
  const still = async (html: string, width: number, height: number, scale: number) => {
    const page = await compose(html, width, height, scale);
    const buf = await page.screenshot();
    await page.close();
    return buf;
  };

  const home = await capture(browser, 'home', showcase.home);
  const day = await capture(browser, 'day', showcase.day);
  const night = await capture(browser, 'night', showcase.night);
  const wall = await capture(browser, 'wall', showcase.wall);
  const dayPhone = await capture(browser, 'day', showcase.day, true);
  const nightPhone = await capture(browser, 'night', showcase.night, true);

  webp('home', home, 2000);
  webp('day', day, 2000);
  webp('night', night, 2000);
  webp('day-phone', dayPhone, 780);
  webp('night-phone', nightPhone, 780);
  webp('wall', await still(wallScene(png(wall)), 1600, 1000, 1), 1600);

  const tag = (x: number, y: number, name: string, look: string, swatch: string) => `<div class="tag" style="left:${x}px;top:${y}px"><i style="background:${swatch}"></i>${name}<small>${look}</small></div>`;
  writeFileSync(new URL('preview-themes.png', output), await still(`<body style="background:#0a101c">${GLOWS}
    <div class="screen" style="left:250px;top:40px;width:1040px"><img src="${png(home)}"></div>
    <div class="screen" style="left:50px;top:390px;width:570px;border-radius:24px"><img src="${png(wall)}"></div>
    <div class="phone" style="right:90px;top:200px;width:270px"><img src="${png(dayPhone)}"></div>
    ${tag(845, 706, 'Midnight', 'dark', 'linear-gradient(135deg,#4d7fd0,#0b111e)')}${tag(335, 736, 'Sage', 'dark', 'linear-gradient(135deg,#8fb07f,#2a3b25)')}
    ${tag(1240, 756, 'Dune', 'light', 'linear-gradient(135deg,#fff3dd,#dcb27c)')}</body>`, 1500, 820, 1.28));

  /* From morning to evening: a slanted line sweeps the screen, waits, then comes back */
  {
    const page = await compose(`<body><div style="position:absolute;inset:0;overflow:hidden;border-radius:22px"><img src="${png(night)}" style="position:absolute;inset:0;width:100%"><img id="day" src="${png(day)}" style="position:absolute;inset:0;width:100%">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(0 0 5px rgba(255,240,215,.8))"><path id="line" stroke="#fff6e6" stroke-width="3" vector-effect="non-scaling-stroke"/></svg></div></body>`, 1200, 756, 1);
    const SLANT = 6, FPS = 16, MOVE = 36, WAIT = 26;
    let n = 0;
    /* `at`: 1 all day, 0 all night */
    const frame = async (at: number, times = 1) => {
      await page.evaluate(([x, s]) => {
        document.getElementById('day')!.style.clipPath = `polygon(0 0,${x + s}% 0,${x - s}% 100%,0 100%)`;
        document.getElementById('line')!.setAttribute('d', `M${x + s} 0 ${x - s} 100`);
      }, [at * (100 + 2 * SLANT + 2) - SLANT - 1, SLANT] as const);
      const buf = await page.screenshot({ omitBackground: true }); // rounded corners, on GitHub's light or dark page
      for (let i = 0; i < times; i += 1) writeFileSync(new URL(`f${String(n++).padStart(4, '0')}.png`, tmp), buf);
    };
    const ease = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;
    await frame(1, WAIT);
    for (let i = 1; i < MOVE; i += 1) await frame(1 - ease(i / MOVE));
    await frame(0, WAIT);
    for (let i = 1; i < MOVE; i += 1) await frame(ease(i / MOVE));
    await page.close();
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', new URL('f%04d.png', tmp).pathname, '-c:v', 'libwebp_anim', '-pix_fmt', 'yuva420p', '-lossless', '0', '-quality', '80',
      '-compression_level', '6', '-loop', '0', new URL('day-night.webp', dir).pathname]);
  }
  rmSync(tmp, { recursive: true, force: true });
}
