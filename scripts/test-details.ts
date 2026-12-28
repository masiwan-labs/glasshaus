// Tests the details panel of each kind of device in the demo (src/details/popup.ts): what it shows, what its buttons and sliders
// ask of Home Assistant, and its texts in another language. Then what a slider, in the panel or on a tile, shows after Home
// Assistant refuses an action: the real value, not the one asked for.
// Options: CHROME_PATH (browser).
import { chromium, type Page } from 'playwright';
import { DICTIONARIES } from '../src/core/i18n.ts';

const demo = new URL('../demo/glasshaus-demo.html?test', import.meta.url).href;
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
let failed = 0, count = 0;
const is = (what: string, got: unknown, wanted: unknown) => { count += 1; if (JSON.stringify(got) !== JSON.stringify(wanted)) { failed += 1; console.error(`✗ ${what}: ${JSON.stringify(got)}, expected ${JSON.stringify(wanted)}`); } };

type Call = [domain: string, service: string, data?: Record<string, unknown>];
interface Case {
  id: string;
  /** State and attributes that replace the demo's */
  state?: string; attributes?: Record<string, unknown>;
  /** Texts shown */
  shows: string[];
  /** What a tap on each element asks (the entity goes without saying; '*': any value) */
  taps?: Record<string, Call>;
  /** What each slider asks when it is dragged to a quarter of its length */
  slides?: Record<string, Call>;
}
const CASES: Case[] = [
  { id: 'light.hallway', shows: ['Hallway', '70%', 'White temperature'], taps: { '[data-act=toggle]': ['homeassistant', 'toggle'] },
    slides: { brightness: ['light', 'turn_on', { brightness_pct: 25 }], kelvin: ['light', 'turn_on', { color_temp_kelvin: 3125 }] }, attributes: { min_color_temp_kelvin: 2000, max_color_temp_kelvin: 6500 } },
  { id: 'light.living_room_lamp', shows: ['Colour'], taps: { '[data-sw="0"]': ['light', 'turn_on', { rgb_color: '*' }] } },
  { id: 'cover.patio_door', shows: ['Patio door', '100%'], slides: { position: ['cover', 'set_cover_position', { position: 25 }] },
    taps: { '[data-svc=open_cover]': ['cover', 'open_cover'], '[data-svc=stop_cover]': ['cover', 'stop_cover'], '[data-svc=close_cover]': ['cover', 'close_cover'] } },
  { id: 'fan.living_room', state: 'on', shows: ['Speed', '40%', 'Oscillation', 'Mode'], slides: { percentage: ['fan', 'set_percentage', { percentage: 25 }] },
    taps: { '[data-act=toggle]': ['homeassistant', 'toggle'], '[data-osc]': ['fan', 'oscillate', { oscillating: true }], '[data-fpreset=nature]': ['fan', 'set_preset_mode', { preset_mode: 'nature' }] } },
  { id: 'media_player.living_room_speaker', shows: ['Lo-fi Beats', 'Chill Station', '40%', 'Source', 'Turn off', 'Mute'], slides: { volume: ['media_player', 'volume_set', { volume_level: 0.25 }] },
    taps: { '[data-svc=media_previous_track]': ['media_player', 'media_previous_track'], '[data-svc=media_play_pause]': ['media_player', 'media_play_pause'], '[data-svc=media_next_track]': ['media_player', 'media_next_track'],
      '[data-src=Radio]': ['media_player', 'select_source', { source: 'Radio' }], '[data-svc=turn_off]': ['media_player', 'turn_off'], '[data-mute]': ['media_player', 'volume_mute', { is_volume_muted: true }] } },
  { id: 'media_player.living_room_tv', state: 'off', shows: ['Turn on'], taps: { '[data-svc=turn_on]': ['media_player', 'turn_on'] } },
  { id: 'lock.garage', state: 'unlocked', shows: ['Unlocked', 'Tap to lock'], taps: { '[data-act=toggle]': ['lock', 'lock'] } },
  { id: 'climate.living_room', shows: ['21°', 'Mode', 'Preset', 'Min', 'Average', 'Max'],
    taps: { '.bigrow .rb:last-child': ['climate', 'set_temperature', { temperature: 21.5 }], '[data-hvac=off]': ['climate', 'set_hvac_mode', { hvac_mode: 'off' }], '[data-preset=eco]': ['climate', 'set_preset_mode', { preset_mode: 'eco' }] } },
  { id: 'vacuum.robot', shows: ['battery 86%', 'Suction', 'Care'], taps: { '[data-svc=start]': ['vacuum', 'start'], '[data-svc=pause]': ['vacuum', 'pause'], '[data-svc=return_to_base]': ['vacuum', 'return_to_base'] } },
  { id: 'switch.coffee_maker', shows: ['Coffee maker', 'On'], taps: { '[data-act=toggle]': ['homeassistant', 'toggle'] } },
  { id: 'scene.morning', shows: ['Tap to run'], taps: { '[data-act=toggle]': ['scene', 'turn_on'] } },
  { id: 'script.gentle_wakeup', shows: ['Tap to run'], taps: { '[data-act=toggle]': ['script', 'turn_on'] } },
  { id: 'sensor.living_room_temperature', shows: ['21.4°', 'History', '24 h', 'Min', 'Average', 'Max'] },
  { id: 'binary_sensor.living_room_motion', shows: ['Motion', 'Last 24 h', 'triggers'] },
  { id: 'weather.home', shows: ['humidity 71%', 'Next hours', 'Next days', 'Today'] },
  { id: 'person.alex', shows: ['Alex', 'Home'] },
  { id: 'timer.pasta', shows: ['active'] },
  { id: 'lock.entrance', state: 'unavailable', shows: ['Unavailable'] },
  { id: 'light.missing', shows: ['Entity not found'] },
];

const errors: string[] = [];
const open = async (lang: string) => {
  const page = await browser.newPage({ viewport: { width: 430, height: 900 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(() => { window.setInterval = (() => 0) as any; }); // the demo's own changes, every 15 s, would replace the house prepared here
  await page.goto(`${demo}&lang=${lang}`);
  await page.waitForTimeout(300);
  return page;
};
/** The demo's house with this device changed; its actions are only written down in `calls`, and refused if asked */
const prepare = (page: Page, { id, state, attributes }: Pick<Case, 'id' | 'state' | 'attributes'>, refuse = false) => page.evaluate((x) => {
  const w = window as any;
  w.house ||= [...document.querySelectorAll('.view *')].map((el: any) => el._hass).find(Boolean);
  const st = w.house.states[x.id];
  w.calls = [];
  w.hass = { ...w.house, states: { ...w.house.states, ...(st ? { [x.id]: { ...st, state: x.state ?? st.state, attributes: { ...st.attributes, ...x.attributes } } } : {}) },
    callService: (...c: unknown[]) => { w.calls.push(c); return x.refuse ? Promise.reject(new Error('refused')) : Promise.resolve(); } };
}, { id, state, attributes, refuse });
const panel = async (page: Page, c: Case, refuse = false) => {
  await prepare(page, c, refuse);
  await page.evaluate((id) => window.Glasshaus.openPopup((window as any).hass, id, document.body), c.id);
  await page.waitForTimeout(420); // entered, and past the net that ignores the opening tap
};
const shut = async (page: Page) => { await page.keyboard.press('Escape'); await page.waitForTimeout(320); };
const sent = (page: Page): Promise<Call[]> => page.evaluate(() => (window as any).calls.splice(0));
const drag = async (page: Page, sel: string, from: [number, number], to: [number, number]) => {
  const el = page.locator(sel).first();
  await el.scrollIntoViewIfNeeded();
  const b = (await el.boundingBox())!;
  const at = ([x, y]: [number, number]) => [b.x + b.width * x, b.y + b.height * y] as const;
  await page.mouse.move(...at(from)); await page.mouse.down(); await page.mouse.move(...at(to), { steps: 6 }); await page.mouse.up();
  await page.waitForTimeout(60);
};
/** To a quarter: from the bottom for the vertical sliders, from the left for the others */
const quarter = (page: Page, key: string) => (['brightness', 'position'].includes(key)
  ? drag(page, `glasshaus-popup [data-k=${key}]`, [0.5, 0.5], [0.5, 0.75]) : drag(page, `glasshaus-popup [data-k=${key}]`, [0.5, 0.5], [0.25, 0.5]));
/** The calls, without their entity; a drag lands within a point of the target */
const simple = (id: string, calls: Call[], wanted: Call) => calls.map(([d, s, { entity_id, ...data } = {}]) => {
  const asked = wanted[2] || {}, off = entity_id === id ? [] : [`on ${entity_id}`];
  const near = Object.fromEntries(Object.entries(data).map(([k, v]) => {
    const w = asked[k], slack = k === 'color_temp_kelvin' ? 60 : k === 'volume_level' ? 0.011 : 1;
    return [k, w === '*' || (typeof w === 'number' && k !== 'temperature' && Math.abs(Number(v) - w) <= slack) ? w : v];
  }));
  return [d, s, ...(Object.keys(near).length ? [near] : []), ...off];
});

const panels = async () => {
  const page = await open('en');
  for (const c of CASES) {
    await panel(page, c);
    const text = (await page.locator('glasshaus-popup .sheet').innerText()).replace(/\s+/g, ' ').toLowerCase();
    is(`${c.id}: missing texts`, c.shows.filter((s) => !text.includes(s.toLowerCase())), []);
    for (const [sel, call] of Object.entries(c.taps || {})) {
      await page.locator(`glasshaus-popup ${sel}`).first().click({ timeout: 3000 }).catch((e) => { errors.push(`${c.id}, ${sel}: ${e.message.slice(0, 900)}`); });
      is(`${c.id}: a tap on ${sel}`, simple(c.id, await sent(page), call), [call]);
    }
    for (const [key, call] of Object.entries(c.slides || {})) {
      await quarter(page, key);
      is(`${c.id}: the ${key} slider`, simple(c.id, await sent(page), call), [call]);
      /* Refused: back to where it was, by the finger and by the keyboard */
      await shut(page);
      await panel(page, c, true);
      const slider = page.locator(`glasshaus-popup [data-k=${key}]`);
      const look = () => slider.evaluate((el) => `${Math.round(parseFloat(el.style.getPropertyValue('--v')))}, ${(el as HTMLElement).innerText.trim().replace(/\s+/g, ' ')}`);
      const before = await look();
      await quarter(page, key);
      is(`${c.id}: the ${key} slider, refused`, [(await sent(page)).length, await look()], [1, before]);
      await slider.press('ArrowDown');
      await page.waitForTimeout(60);
      is(`${c.id}: the ${key} slider by the keyboard, refused`, [(await sent(page)).length, await look()], [1, before]);
      await shut(page);
      await panel(page, c);
    }
  }
  /* The question before unlocking, from the panel too */
  await panel(page, { id: 'lock.entrance', state: 'locked', shows: [] });
  await page.locator('glasshaus-popup [data-act=toggle]').click();
  await page.locator('glasshaus-confirm .box').waitFor({ timeout: 3000 }).catch(() => {});
  is('lock.entrance: unlocking asks first', [await page.locator('glasshaus-confirm .box').count(), (await sent(page)).length], [1, 0]);
  await page.waitForTimeout(450);
  await page.locator('glasshaus-confirm button', { hasText: 'Cancel' }).click();
  is('lock.entrance: "Cancel" sends nothing', (await sent(page)).length, 0);
  await page.close();
};

/* Tiles: a drag to the left, accepted then refused */
const TILES: [string, string, Record<string, unknown>, string, string][] = [
  ['light.hallway', 'on', {}, 'light', 'turn_on'], ['cover.patio_door', 'open', {}, 'cover', 'set_cover_position'],
  ['fan.living_room', 'on', { percentage: 80 }, 'fan', 'set_percentage'], ['media_player.living_room_speaker', 'playing', {}, 'media_player', 'volume_set'],
];
const tiles = async () => {
  const page = await open('en');
  for (const [id, state, attributes, domain, service] of TILES) {
    for (const refuse of [false, true]) {
      await prepare(page, { id, state, attributes }, refuse);
      await page.evaluate((entity) => {
        const view = document.querySelector('.view')!, tile = document.createElement('glasshaus-tile-card') as any;
        tile.setConfig({ type: 'custom:glasshaus-tile-card', entity });
        tile.style.cssText = 'display:block;width:390px;margin:120px 20px';
        view.replaceChildren(tile);
        tile.hass = (window as any).hass;
      }, id);
      await page.waitForTimeout(100);
      const look = () => page.locator('glasshaus-tile-card').evaluate((el) => `${el.shadowRoot!.querySelector('.big')!.textContent!.trim()}, ${Math.round(parseFloat((el.shadowRoot!.querySelector('.card > .fill') as HTMLElement)?.style.width))}`);
      const before = await look();
      await drag(page, 'glasshaus-tile-card .card', [0.5, 0.2], [0.2, 0.2]);
      await page.waitForTimeout(100);
      is(`tile ${id}: what the drag asks`, (await sent(page)).map((c) => c.slice(0, 2)), [[domain, service]]);
      if (refuse) is(`tile ${id}, refused: the real value again`, await look(), before);
    }
  }
  await page.close();
};

/* In German, no text stays in English or in French: every text the page shows whole is compared with the dictionaries */
const { de, fr } = DICTIONARIES as Record<string, Record<string, string>>;
const german = new Set(Object.values(de));
const bare = (key: string) => key.replace(/^[a-z]+\|/, '');
const foreign = new Set([...Object.keys(de).map(bare), ...Object.values(fr)].filter((x) => !german.has(x)));
const translated = async () => {
  const inGerman = await open('de');
  for (const c of CASES) {
    await panel(inGerman, c);
    const texts = await inGerman.evaluate(() => {
      const sheet = document.querySelector('glasshaus-popup')!.shadowRoot!.querySelector('.sheet')!, out: string[] = [];
      const walk = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) if (!walk.currentNode.parentElement!.closest('h2,style,[data-src]')) out.push(walk.currentNode.textContent!.trim());
      sheet.querySelectorAll('[aria-label]:not([role=dialog])').forEach((el) => out.push(el.getAttribute('aria-label')!));
      return out;
    });
    is(`${c.id} in German: texts left in another language`, [...new Set(texts.filter((x) => foreign.has(x)))], []);
  }
  await inGerman.close();
};

await Promise.all([panels(), tiles(), translated()]); // each on its own page
await browser.close();

is('JavaScript errors', [...new Set(errors)], []);
if (failed) { console.error(`✗ Details panel and refused actions: ${failed} of ${count} failed`); process.exit(1); }
console.log(`✓ Details panel and refused actions: ${CASES.length} kinds of device and ${TILES.length} tiles, ${count} checks`);
