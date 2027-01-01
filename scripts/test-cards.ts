// Tests each card on its own, in the demo, in one theme:
// - every registered card renders with its default configuration (getStubConfig);
// - the cases of src/cards/<name>/test.ts render (or are rejected) as expected.
// Options: CHROME_PATH (browser), SCREENSHOTS (screenshot folder for the cases), REPORT (Markdown summary, appended),
// CARDS_TO_TEST=glasshaus-x-card,glasshaus-y-card (only test these cards).
import { appendFileSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import catalog from '../src/catalog.ts';

const root = new URL('../', import.meta.url);
const demo = new URL('demo/glasshaus-demo.html?test', root).href;
const filterFn = process.env.CARDS_TO_TEST ? process.env.CARDS_TO_TEST.split(',') : null;
const screenshots = process.env.SCREENSHOTS;
if (screenshots) mkdirSync(screenshots, { recursive: true });

/* Test cases: src/cards/<name>/test.ts, next to the card */
const cases = {};
for (const c of catalog) if (c.test) cases[c.tag] = (await import(new URL(c.test, root).href)).default;

// Themes only change colours: one look is enough here (every look goes through smoke-test.ts and real-ha.ts)
const THEMES = [{ name: 'Glasshaus Midnight', look: 'dark' }];
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage({ viewport: { width: 430, height: 900 } });
const jsErrors = [];
page.on('pageerror', (e) => jsErrors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') jsErrors.push(m.text()); });
await page.goto(`${demo}&lang=en`); // cards in English (the smoke test covers French)
await page.waitForTimeout(300);

/* Renders a single card in place of the view; returns its text, or the configuration error */
const show = (config) => page.evaluate(async (cfg) => {
  const view = document.querySelector('.view');
  const find = (r) => [...r.querySelectorAll('*')].map((el) => (el.hass ? el.hass : el.shadowRoot && find(el.shadowRoot))).find(Boolean);
  const demoHass = view.__hass || (view.__hass = find(view));
  const added = cfg.states || [];
  const hass = !added.length ? demoHass : { ...demoHass,
    states: { ...demoHass.states, ...Object.fromEntries(added.map(([id, state, attributes]) => [id, { entity_id: id, state, attributes }])) },
    entities: { ...demoHass.entities, ...Object.fromEntries(added.map(([id, , , device]) => [id, { entity_id: id, device_id: device }])) } };
  view.innerHTML = '';
  const tag = cfg.type;
  const el = document.createElement(tag);
  if (!cfg.config) cfg.config = (customElements.get(tag) as any).getStubConfig(hass);
  try { el.setConfig({ type: `custom:${tag}`, ...cfg.config }); } catch (e) { return { refusal: String(e.message || e) }; }
  el.style.cssText = 'width:390px;margin:20px';
  view.appendChild(el);
  el.hass = hass;
  await new Promise((r) => setTimeout(r, 50));
  const html = el.shadowRoot ? el.shadowRoot.innerHTML.replace(/<style>[\s\S]*?<\/style>/, '').trim() : '';
  return { text: el.shadowRoot ? el.shadowRoot.textContent.replace(/\s+/g, ' ') : '', empty: !html, drawn: (cfg.selectors || []).filter((s) => el.shadowRoot?.querySelector(s)) };
}, config);

const cards = (await page.evaluate(() => window.customCards.map((c) => c.type)
  .filter((t) => customElements.get(t) && (customElements.get(t) as any).getStubConfig)))
  .filter((t) => !filterFn || filterFn.includes(t));
const errors = [];
/* A card that has test cases must also have its visual editor */
for (const type of cards.filter((t) => cases[t])) {
  if (!await page.evaluate((t) => !!(customElements.get(t) as any).getConfigElement, type)) errors.push(`${type}: no visual editor`);
}
let renders = 0;
let caseCount = 0;

for (const theme of THEMES) {
  await page.click(`button[data-theme="${theme.name}"]`);
  await page.click(`button[data-look="${theme.look}"]`);
  const short = `${theme.name.replace('Glasshaus ', '').toLowerCase()}-${theme.look}`;
  for (const type of cards) {
    const trials = [{ name: 'default configuration', fallback: true }, ...(cases[type] || [])];
    for (const t of trials) {
      const errorsBefore = jsErrors.length;
      const r = await show({ type, config: t.fallback ? undefined : t.config, states: t.states, selectors: [...(t.draws || []), ...(t.hides || [])] });
      renders += 1;
      if (theme === THEMES[0] && !t.fallback) caseCount += 1;
      const where = `${type}, ${short}, "${t.name}"`;
      if (t.error) {
        if (!r.refusal) errors.push(`${where}: the configuration should have been rejected`);
        else if (!r.refusal.toLowerCase().includes(t.error.toLowerCase())) errors.push(`${where}: rejected with "${r.refusal}", expected "${t.error}"`);
        continue;
      }
      if (r.refusal) { errors.push(`${where}: configuration rejected (${r.refusal})`); continue; }
      if (r.empty) errors.push(`${where}: empty render`);
      for (const txt of t.contains || []) if (!r.text.includes(txt)) errors.push(`${where}: text "${txt}" missing`);
      for (const txt of t.excludes || []) if (r.text.includes(txt)) errors.push(`${where}: text "${txt}" should not appear`);
      for (const s of t.draws || []) if (!r.drawn.includes(s)) errors.push(`${where}: "${s}" is not drawn`);
      for (const s of t.hides || []) if (r.drawn.includes(s)) errors.push(`${where}: "${s}" should not be drawn`);
      jsErrors.splice(errorsBefore).forEach((e) => errors.push(`${where}: ${e}`));
      if (screenshots && !t.fallback) {
        await page.waitForTimeout(700);
        const fileName = t.name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
        await page.locator('.view > *').screenshot({ path: `${screenshots}/card-${type.replace(/^glasshaus-|-card$/g, '')}-${fileName}-${short}.png` });
      }
    }
  }
}
/* The Header card with its neighbours: it leaves the weather to a Weather card, and folds several alerts on a phone only */
if (cards.includes('glasshaus-header-card')) {
  const own = ['Water under the sink', 'Freezer open'].map((name) => ({ entity: 'sun.sun', not_state: 'nothing', name }));
  const alone = { summary: true, show_alerts: true, chips_icons: true, alerts: own };
  await page.setViewportSize({ width: 1000, height: 900 });
  const seen = await page.evaluate(async (config) => {
    const view = document.querySelector('.view'), hass = (view as any).__hass;
    const add = (tag, cfg, width) => { const el = document.createElement(tag) as any; el.setConfig({ type: `custom:${tag}`, ...cfg }); el.style.cssText = `width:${width}px`; view.appendChild(el); el.hass = hass; return el; };
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const look = (el) => { const al = el.shadowRoot.querySelector('glasshaus-alerts-card').shadowRoot; return { weather: el.shadowRoot.textContent.includes('outside'), folded: !!al.querySelector('.sum'), rows: al.querySelectorAll('.al:not(.sum)').length, inside: al.querySelectorAll('.pack .al:not(.sum)').length }; };
    view.innerHTML = ''; await wait(500);
    const header = add('glasshaus-header-card', config, 390); await wait(200);
    const phone = look(header);
    header.shadowRoot.querySelector('glasshaus-alerts-card').shadowRoot.querySelector('.sum')?.click(); await wait(100);
    const opened = look(header);
    header.shadowRoot.querySelector('glasshaus-alerts-card').shadowRoot.querySelector('.sum')?.click();
    header.style.width = '900px'; await wait(200);
    const computer = look(header);
    const weather = add('glasshaus-weather-card', { entity: 'weather.home' }, 390); await wait(300);
    const beside = look(header);
    weather.remove(); await wait(700);
    return { phone, opened, computer, beside, after: look(header) };
  }, alone);
  const expect = (ok, what) => { if (!ok) errors.push(`glasshaus-header-card with its neighbours: ${what} (${JSON.stringify(seen)})`); };
  expect(seen.phone.folded && !seen.phone.rows, 'several alerts should share one line on a phone');
  expect(seen.opened.inside >= 2, 'a tap should unfold the alerts inside their panel');
  expect(!seen.computer.folded && !seen.computer.inside && seen.computer.rows >= 2, 'the alerts should all show on a computer');
  expect(seen.phone.weather && !seen.beside.weather && seen.after.weather, 'the weather outside should show only without a Weather card');
}
await browser.close();

if (process.env.REPORT) {
  appendFileSync(process.env.REPORT, [
    `### ${errors.length ? '❌' : '✅'} Each card on its own`,
    '',
    `- ${cards.length} cards with their default configuration, plus ${caseCount} cases from \`src/cards/*/test.ts\`, in Midnight dark = **${renders} renders**`,
    `- Errors: **${errors.length}**`,
    ...errors.map((e) => `  - ${e}`),
    '',
  ].join('\n'));
}
if (errors.length) { errors.forEach((e) => console.error(`✗ ${e}`)); process.exit(1); }
console.log(`✓ Each card on its own: ${cards.length} cards, ${caseCount} cases, ${renders} renders without error`);
