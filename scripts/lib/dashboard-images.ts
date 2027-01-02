// The images of the "Dashboards" section of the READMEs and of the website, in English and French (-fr):
//   docs/images/ha/wizard.webp         the setup wizard finds the rooms, then the home page it creates (READMEs)
//   docs/images/ha/wizard-film.webp    animation: the three steps of the wizard, then the dashboard (website), and
//                                      wizard-film-phone.webp, upright, for the website on a phone
//   docs/images/ha/automatic-film.webp animation: a new lamp takes its place in the automatic dashboard, on a phone (website)
//   docs/images/ha/rearrange.webp      animation: "Rearrange" lines up a dashboard full of holes (both)
// The dashboards are really built by the wizard (generator.ts), by the automatic dashboard (strategy.ts) and by
// "Rearrange" (rearrange.ts); only the house, the button or the message in the page and the way the cards glide are staged.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Browser } from 'playwright';
import { setLanguage } from '../../src/core/i18n.ts';
import { rearrange } from '../../src/cards/setup/rearrange.ts';
import type { Hass } from '../../src/types.ts';
import { manropeStyle } from './font.ts';
import { openDemo, placeCard } from './page-demo.ts';
import showcase, { type Screen } from './showcase.ts';

type Lang = 'en' | 'fr';
type Card = { type: string; entity?: string; area?: string; heading?: string; [key: string]: unknown };
type View = { title: string; path: string; type: 'sections'; max_columns: number; sections: { type: string; cards: Card[] }[]; footer?: unknown };
type Step = { img: string; width: number; height: number; x: number; y: number };
type Piece = { key: string; x: number; y: number; width: number; height: number; img: string };

const TEXT = {
  en: { rooms: 'Glasshaus finds your rooms', ready: 'Your dashboard is ready', button: 'Rearrange',
    steps: ['Pick your rooms', 'Name your dashboard', 'Tap Create'], lamp: 'New: Floor lamp' },
  fr: { rooms: 'Glasshaus trouve vos pièces', ready: 'Votre tableau de bord est prêt', button: 'Réarranger',
    steps: ['Choisissez vos pièces', 'Nommez le tableau de bord', 'Touchez Créer'], lamp: 'Nouveau : Lampadaire' },
};
const TIME = new Date('2026-06-20T20:42:00');
/* The evening of the showcase, with nothing to report */
const STATES: Screen['states'] = { ...showcase.home.states, 'light.tv_strip': ['off'], 'sensor.living_room_motion_battery': ['81'], 'sensor.office_co2': ['640'],
  'media_player.living_room_tv': ['paused', { media_title: 'Planet Blue', app_name: 'Movies' }] };

const png = (buf: Buffer) => `data:image/png;base64,${buf.toString('base64')}`;
const TRANSPARENT = 'body::before,body::after{display:none!important}html,body{background:transparent!important}';

/* A view of the demo house */
async function open(browser: Browser, lang: Lang, view: View, size: { width: number; height: number }, format = 'desktop') {
  const { page, context } = await openDemo(browser, size, { format, time: TIME, lang, names: true });
  await page.addStyleTag({ content: 'body[data-layout] .view{max-width:none}.pied{padding-top:0}' });
  await page.evaluate(([v, s]) => (window as any).__glasshausDemo.show(v, s), [view, STATES] as const);
  await page.waitForTimeout(1000);
  return { page, context };
}

/* The wizard, at the choice of the rooms, and the home page it would create */
async function wizard(browser: Browser, lang: Lang) {
  const { page, context } = await openDemo(browser, { width: 480, height: 1000 }, { format: 'desktop', time: TIME, scale: 3, lang, names: true });
  await page.evaluate((s) => (window as any).__glasshausDemo.show({ title: '', path: 'home', cards: [] }, s), STATES);
  await placeCard(page, { type: 'custom:glasshaus-setup-card' }, 440);
  await page.waitForTimeout(400);
  const home = await page.evaluate(() => {
    const card: any = document.querySelector('glasshaus-setup-card');
    const { footer: _, ...view } = card._config2().views[0];
    /* A tidy house: every device has a room */
    const none = card._detected.withoutRoom;
    card._detected.withoutRoom = Object.fromEntries(Object.entries(none).map(([k, v]) => [k, Array.isArray(v) ? [] : k === 'temperature' || k === 'humidityEntity' ? null : v]));
    card._step = 1; card.redraw();
    return view;
  }) as View;
  await page.addStyleTag({ content: TRANSPARENT });
  await page.waitForTimeout(700);
  const card = page.locator('glasshaus-setup-card');
  const box = (await card.boundingBox())!;
  const shot = await card.screenshot({ omitBackground: true });
  /* The three steps, each with the place of its main button, for the film */
  const steps: Step[] = [];
  for (const next of ['[data-go="2"]', '[data-go="3"]', '[data-create]']) {
    await page.mouse.move(0, 0);
    await page.waitForTimeout(700);
    const area = (await card.boundingBox())!, button = (await card.locator(next).boundingBox())!;
    steps.push({ img: png(await card.screenshot({ omitBackground: true })), width: area.width, height: area.height, x: button.x - area.x + button.width / 2, y: button.y - area.y + button.height / 2 });
    if (next !== '[data-create]') await card.locator(next).click();
  }
  await context.close();
  return { home, shot: png(shot), ratio: box.height / box.width, steps };
}

const STYLE = `${manropeStyle()}<style>*{box-sizing:border-box}body{margin:0;overflow:hidden;position:relative;font-family:Manrope,system-ui,sans-serif;color:#f4f6fb}img{display:block;position:absolute}
  .glow{position:absolute;border-radius:50%;filter:blur(110px)}
  .screen{position:absolute;padding:9px;border-radius:24px;background:linear-gradient(160deg,#2b303b,#0a0c11 30%);box-shadow:0 40px 80px rgba(0,0,0,.5),0 0 0 1px rgba(255,255,255,.14),inset 0 1px 0 rgba(255,255,255,.25)}
  .screen img{position:static;width:100%;border-radius:16px}
  .step{position:absolute;top:28px;font-weight:700;font-size:21px;display:flex;align-items:center;gap:11px}.step i{font-style:normal;width:32px;height:32px;border-radius:50%;background:#7cc4ff;color:#0a1626;display:grid;place-items:center;font-size:16px;font-weight:800}
  .arrow{position:absolute;width:58px;height:58px;border-radius:50%;background:#7cc4ff;display:grid;place-items:center;box-shadow:0 12px 34px rgba(90,170,255,.45),0 0 0 7px rgba(10,16,28,.8)}
  #button{position:absolute;left:50%;bottom:26px;transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:14px 26px;border-radius:99px;font-weight:700;font-size:20px;background:#7cc4ff;color:#0a1626;box-shadow:0 14px 40px rgba(0,0,0,.55),0 0 0 7px rgba(10,16,28,.55)}
  #finger{position:absolute;left:50%;bottom:26px;width:52px;height:52px;margin-left:-26px;border-radius:50%;background:rgba(255,255,255,.75);opacity:0}</style>`;

async function wizardImage(browser: Browser, lang: Lang, made: Awaited<ReturnType<typeof wizard>>, file: string, tmp: string) {
  const { page: dash, context } = await open(browser, lang, made.home, { width: 1240, height: 1050 });
  const shot = png(await dash.screenshot());
  await context.close();
  const width = 1320, height = 825, top = 84, w = 368, h = w * made.ratio, screen = Math.round((830 - 18) * 1050 / 1240) + 18, middle = top + screen / 2;
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1.5 });
  await page.setContent(`<!doctype html><html><head>${STYLE}</head><body style="height:${height}px;background:#0a101c">
    <div class="glow" style="width:800px;height:800px;left:-250px;top:-400px;background:#2c4f86;opacity:.6"></div>
    <div class="glow" style="width:800px;height:800px;right:-300px;top:100px;background:#8a5130;opacity:.42"></div>
    <div class="glow" style="width:800px;height:600px;left:200px;bottom:-480px;background:#1d6a62;opacity:.55"></div>
    <div class="step" style="left:34px"><i>1</i>${TEXT[lang].rooms}</div><div class="step" style="left:462px"><i>2</i>${TEXT[lang].ready}</div>
    <img src="${made.shot}" style="left:28px;top:${middle - h / 2}px;width:${w}px;filter:drop-shadow(0 30px 50px rgba(0,0,0,.4))">
    <div class="screen" style="left:462px;top:${top}px;width:830px;height:${screen}px"><img src="${shot}"></div>
    <div class="arrow" style="left:400px;top:${middle - 29}px"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#0a1626" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15M13 6l6 6-6 6"/></svg></div></body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  const still = join(tmp, `wizard-${lang}.png`);
  await page.screenshot({ path: still });
  await page.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', still, '-c:v', 'libwebp', '-frames:v', '1', '-quality', '88', '-compression_level', '6', file]);
}

/* A dashboard as they grow over time: a section per card, in no order */
function untidy(home: View): View {
  const cards = home.sections.flatMap((s) => s.cards).map(({ grid_options: _, ...c }) => c as Card);
  const card = (type: string, o = {}): Card => ({ type: `custom:glasshaus-${type}-card`, ...o });
  const room = (area: string) => cards.find((c) => c.area === area)!;
  const tile = (entity: string) => card('tile', { entity });
  const title = (heading: string): Card => ({ type: 'heading', heading });
  const section = (...list: Card[]) => ({ type: 'grid', cards: list });
  const fr = home.sections.some((s) => s.cards.some((c) => c.heading === 'Pièces'));
  return { title: '', path: 'home', type: 'sections', max_columns: 3, sections: [
    section(card('media', { entity: 'media_player.living_room_speaker' })), section(tile('lock.entrance')),
    section(title(fr ? 'Lumières' : 'Lights'), tile('light.living_room_lamp'), tile('light.kitchen_island'), tile('light.bedside')),
    section(room('kitchen')), section(card('heating')), section(tile('cover.patio_door')),
    section(card('appliances')), section(title(fr ? 'Pièces' : 'Rooms'), room('living_room'), room('bedroom')), section(cards.find((c) => c.type === 'custom:glasshaus-weather-card')!),
    section(tile('lock.garage')), section(tile('cover.bedroom_shutter')), section(room('bathroom')),
  ] };
}

async function rearrangeFilm(browser: Browser, lang: Lang, home: View, file: string, tmp: string) {
  const before = untidy(home);
  setLanguage({ language: lang } as Hass); // the headings it writes
  const after = rearrange({ views: [before] } as any, () => undefined).views![0] as unknown as View;
  setLanguage({ language: 'en' } as Hass);
  await glideFilm(browser, lang, { before, after, size: { width: 1240, height: 772 }, width: 1000, label: TEXT[lang].button,
    icon: 'M3 3h8v10H3zM13 3h8v6h-8zM13 11h8v10h-8zM3 15h8v6H3z' }, file, join(tmp, `rearrange-${lang}`));
}

/* The lights page of the automatic dashboard, without then with the floor lamp: the other lamps make room for it */
async function automaticFilm(browser: Browser, lang: Lang, file: string, tmp: string) {
  const { page, context } = await openDemo(browser, { width: 412, height: 456 }, { time: TIME, lang, names: true });
  const [before, after] = await page.evaluate(() => Promise.all([['light.living_room_lamp'], []].map(async (hidden_entities) => {
    const { views } = await (customElements.get('ll-strategy-dashboard-glasshaus') as any).generate({ hidden_entities }, (window as any).__glasshausHass);
    const { footer: _, ...view } = views.find((v: View) => v.path === 'lights');
    return { ...view, sections: view.sections.slice(1) };
  }))) as View[];
  await context.close();
  /* The living room first: that is where the lamp arrives */
  for (const v of [before, after]) v.sections.sort((a, b) => Number(b.cards.some((c) => c.entity === 'light.tv_strip')) - Number(a.cards.some((c) => c.entity === 'light.tv_strip')));
  await glideFilm(browser, lang, { before, after, size: { width: 412, height: 456 }, width: 618, mobile: true, label: TEXT[lang].lamp,
    icon: 'M12 2a7 7 0 0 0-4 12.7V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.3A7 7 0 0 0 12 2zM9 20h6v1a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1z' }, file, join(tmp, `automatic-${lang}`));
}

type Glide = { before: View; after: View; size: { width: number; height: number }; width: number; label: string; icon: string; mobile?: boolean };

/* From one dashboard to another, each card gliding to its new place. On a phone the label is a message, not a button: no finger */
async function glideFilm(browser: Browser, lang: Lang, { before, after, size, width, label, icon, mobile }: Glide, file: string, frames: string) {
  const height = Math.round(width * size.height / size.width);
  /* Each card alone, with its place */
  const cut = async (view: View): Promise<Piece[]> => {
    const { page, context } = await open(browser, lang, view, { ...size, height: 1500 }, mobile ? 'mobile' : 'desktop');
    await page.addStyleTag({ content: TRANSPARENT });
    const found = page.locator('.sec > *'), pieces: Piece[] = [];
    for (const [i, c] of view.sections.flatMap((s) => s.cards).entries()) {
      const el = found.nth(i), box = (await el.boundingBox())!;
      /* Its shadow would be cut square */
      await el.evaluate((e) => { const s = document.createElement('style'); s.textContent = ':host>*,.card,.tile{box-shadow:none!important}'; e.shadowRoot?.append(s); });
      pieces.push({ ...box, key: c.type === 'heading' ? 'heading' : `${c.type}|${c.entity || c.area || ''}`, img: png(await el.screenshot({ omitBackground: true })) });
    }
    await context.close();
    return pieces;
  };
  const empty = async () => {
    const { page, context } = await open(browser, lang, { ...before, sections: [] }, size, mobile ? 'mobile' : 'desktop');
    const shot = png(await page.screenshot());
    await context.close();
    return shot;
  };
  const [from, to, background] = await Promise.all([cut(before), cut(after), empty()]);
  const layer = (pieces: Piece[], name: string) => pieces.map((p) => `<img class="${name}" data-key="${p.key}" src="${p.img}" style="left:${p.x}px;top:${p.y}px;width:${p.width}px;height:${p.height}px">`).join('');
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(`<!doctype html><html><head>${STYLE}</head><body><div style="height:${height}px;border-radius:20px;overflow:hidden;position:relative">
    <div style="position:absolute;width:${size.width}px;height:${size.height}px;transform-origin:0 0;transform:scale(${width / size.width})"><img src="${background}" style="inset:0;width:100%;height:100%">${layer(from, 'from')}${layer(to, 'to')}</div></div>
    <div id="button"><svg width="22" height="22" viewBox="0 0 24 24" fill="#0a1626"><path d="${icon}"/></svg>${label}</div><div id="finger"></div></body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  mkdirSync(frames);
  let n = 0;
  /* `at`: 0 untidy, 1 lined up; `tap`: the finger on the button, from 0 to 1 */
  const frame = async (at: number, tap = 0, times = 1) => {
    await page.evaluate(([at, tap]) => {
      type Img = HTMLImageElement & { place?: number[] };
      const all = (name: string) => [...document.querySelectorAll<Img>(`img.${name}`)].map((el) => { el.place ||= [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight]; return el as Img & { place: number[] }; });
      const put = (el: Img, place: number[], opacity: number) => { ['left', 'top', 'width', 'height'].forEach((k, i) => el.style.setProperty(k, `${place[i]}px`)); el.style.opacity = String(opacity); };
      const ease = (x: number) => { const v = Math.min(1, Math.max(0, x)); return v < 0.5 ? 4 * v ** 3 : 1 - (2 - 2 * v) ** 3 / 2; };
      const from = all('from'), to = all('to');
      to.forEach((el, i) => {
        const old = from.find((x) => x.dataset.key === el.dataset.key), k = ease(at * 1.35 - (i / to.length) * 0.35); // one after the other
        if (!old || el.dataset.key === 'heading') { put(el, el.place, Math.max(0, k * 2 - 1)); return; }
        const place = el.place.map((v, j) => old.place[j] + (v - old.place[j]) * k);
        const same = Math.abs(el.place[2] - old.place[2]) < 2 && Math.abs(el.place[3] - old.place[3]) < 2; // the same size: nothing to fade
        put(el, place, same ? Number(at > 0) : k);
        put(old, place, same ? Number(at === 0) : 1 - k);
      });
      from.filter((x) => x.dataset.key === 'heading').forEach((x) => put(x, x.place, Math.max(0, 1 - at * 4)));
      const button = document.getElementById('button')!, finger = document.getElementById('finger')!, press = Math.sin(Math.PI * tap);
      button.style.opacity = String(Math.max(0, 1 - at * 3)); button.style.transform = `translateX(-50%) scale(${1 - 0.07 * press})`;
      finger.style.opacity = String(0.6 * press); finger.style.transform = `scale(${0.6 + tap * 0.6})`;
    }, [at, tap] as const);
    const buf = await page.screenshot({ omitBackground: true }); // rounded corners, on GitHub's light or dark page
    for (let i = 0; i < times; i += 1) writeFileSync(join(frames, `${String(n++).padStart(4, '0')}.png`), buf);
  };
  const TAP = 8, MOVE = 36;
  await frame(0, 0, 30);
  if (!mobile) for (let i = 1; i < TAP; i += 1) await frame(0, i / TAP);
  for (let i = 1; i < MOVE; i += 1) await frame(i / MOVE);
  await frame(1, 0, 54);
  await page.close();
  animate(frames, file);
}

function animate(frames: string, file: string) {
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '18', '-i', join(frames, '%04d.png'), '-c:v', 'libwebp_anim', '-pix_fmt', 'yuva420p', '-lossless', '0', '-quality', '80', '-compression_level', '6', '-loop', '0', file]);
}

/* The wizard's three steps, tapped one after the other beside their names, then the dashboard it creates */
async function wizardFilm(browser: Browser, lang: Lang, made: Awaited<ReturnType<typeof wizard>>, file: string, frames: string, phone = false) {
  const width = phone ? 560 : 900, height = phone ? 800 : 600, room = phone ? { left: 20, width: 520, top: 84 } : { left: 400, width: 470, top: 0 };
  const { page: dash, context } = await open(browser, lang, made.home, phone ? { width: 412, height: 589 } : { width: 1260, height: 840 }, phone ? 'mobile' : 'desktop');
  const shot = png(await dash.screenshot());
  await context.close();
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1.2 });
  const place = made.steps.map((s) => {
    const scale = Math.min(room.width / s.width, (height - room.top - 44) / s.height);
    return { scale, left: room.left + (room.width - s.width * scale) / 2, top: room.top + (height - room.top - s.height * scale) / 2 };
  });
  await page.setContent(`<!doctype html><html><head>${STYLE}<style>
    ol{position:absolute;left:44px;top:0;height:100%;width:330px;margin:0;padding:0;list-style:none;display:flex;flex-direction:column;justify-content:center;gap:34px}
    li{display:flex;align-items:center;gap:16px;font-weight:700;font-size:23px;line-height:1.2}li i{flex:none;font-style:normal;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font-size:20px;font-weight:800;background:rgb(255 255 255/.14)}
    .tap{position:absolute;width:52px;height:52px;margin:-26px;border-radius:50%;background:rgba(255,255,255,.8);opacity:0}
    #dash{inset:0;width:100%;height:100%;transform-origin:${phone ? 50 : 72}% 50%}
    ${phone ? 'ol{left:0;width:100%;height:96px;display:block}li{position:absolute;inset:0;justify-content:center}' : ''}</style></head><body><div style="height:${height}px;border-radius:20px;overflow:hidden;position:relative;background:#0a101c">
    <div class="glow" style="width:640px;height:640px;left:-220px;top:-320px;background:#2c4f86;opacity:.7"></div>
    <div class="glow" style="width:640px;height:640px;right:-240px;top:60px;background:#8a5130;opacity:.45"></div>
    <div class="glow" style="width:640px;height:460px;left:120px;bottom:-360px;background:#1d6a62;opacity:.6"></div>
    <ol>${TEXT[lang].steps.map((name, i) => `<li><i>${i + 1}</i>${name}</li>`).join('')}</ol>
    ${made.steps.map((s, i) => `<img class="card" src="${s.img}" style="left:${place[i].left}px;top:${place[i].top}px;width:${s.width * place[i].scale}px">`).join('')}
    ${made.steps.map((s, i) => `<div class="tap" style="left:${place[i].left + s.x * place[i].scale}px;top:${place[i].top + s.y * place[i].scale}px"></div>`).join('')}
    <img id="dash" src="${shot}"></div></body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  mkdirSync(frames);
  let n = 0;
  /* `step`: the one shown, 3 for the dashboard; `change`: on the way to the next one; `tap`: the finger on its button. Both from 0 to 1 */
  const frame = async (step: number, change = 0, tap = 0, times = 1) => {
    await page.evaluate(([step, change, tap, phone]) => {
      const k = change < 0.5 ? 4 * change ** 3 : 1 - (2 - 2 * change) ** 3 / 2, at = step + k;
      const shown = (i: number) => Math.max(0, 1 - Math.abs(at - i) * (i === 2 && at > 2 ? 1 : 2)); // one leaves, then the next arrives
      document.querySelectorAll<HTMLElement>('.card').forEach((el, i) => { el.style.opacity = String(shown(i)); el.style.transform = `translateX(${(i - at) * 60}px)`; });
      document.querySelectorAll<HTMLElement>('.tap').forEach((el, i) => { el.style.opacity = String(i === step ? 0.7 * Math.sin(Math.PI * tap) : 0); el.style.transform = `scale(${0.6 + tap * 0.6})`; });
      document.querySelectorAll<HTMLElement>('li').forEach((el, i) => { const on = Math.max(0, 1 - Math.abs(Math.min(at, 2) - i)); el.style.opacity = String(phone ? Math.max(0, on * 2 - 1) : 0.42 + 0.58 * on); const b = el.querySelector('i')!; b.style.background = `rgb(${255 - 131 * on} ${255 - 59 * on} 255/${0.14 + 0.86 * on})`; b.style.color = on > 0.5 ? '#0a1626' : '#f4f6fb'; });
      const dash = document.getElementById('dash')!, open = Math.max(0, at - 2); dash.style.opacity = String(Math.min(1, open * 2)); dash.style.transform = `scale(${0.55 + 0.45 * open})`; dash.style.borderRadius = `${40 * (1 - open)}px`;
    }, [step, change, tap, phone] as const);
    const buf = await page.screenshot({ omitBackground: true });
    for (let i = 0; i < times; i += 1) writeFileSync(join(frames, `${String(n++).padStart(4, '0')}.png`), buf);
  };
  const TAP = 8;
  for (const [step, hold, move] of [[0, 30, 12], [1, 20, 12], [2, 24, 18]]) {
    await frame(step, 0, 0, hold);
    for (let i = 1; i < TAP; i += 1) await frame(step, 0, i / TAP);
    for (let i = 1; i < move; i += 1) await frame(step, i / move);
  }
  await frame(3, 0, 0, 58);
  await page.close();
  animate(frames, file);
}

export async function dashboardImages(browser: Browser, output: URL): Promise<void> {
  const tmp = mkdtempSync(join(tmpdir(), 'glasshaus-'));
  try {
    await Promise.all((['en', 'fr'] as const).map(async (lang) => {
      const file = (name: string) => new URL(`ha/${name}${lang === 'fr' ? '-fr' : ''}.webp`, output).pathname;
      const made = await wizard(browser, lang);
      await wizardImage(browser, lang, made, file('wizard'), tmp);
      await rearrangeFilm(browser, lang, made.home, file('rearrange'), tmp);
      await automaticFilm(browser, lang, file('automatic-film'), tmp);
      await wizardFilm(browser, lang, made, file('wizard-film'), join(tmp, `wizard-film-${lang}`));
      await wizardFilm(browser, lang, made, file('wizard-film-phone'), join(tmp, `wizard-film-phone-${lang}`), true);
    }));
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}
