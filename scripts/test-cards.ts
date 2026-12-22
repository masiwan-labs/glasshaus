// Tests each card on its own, in the demo, in the 3 themes:
// - every registered card renders with its default configuration (getStubConfig);
// - the cases of src/cards/<name>/test.ts render (or are rejected) as expected.
// Options: CHROME_PATH (browser), SCREENSHOTS (screenshot folder for the cases), REPORT (Markdown summary, appended),
// CARDS_TO_TEST=glasshaus-x-card,glasshaus-y-card (only test these cards).
import { appendFileSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import catalog from '../src/catalog.ts';

const root = new URL('../', import.meta.url);
const demo = new URL('demo/glasshaus-demo.html', root).href;
const filterFn = process.env.CARDS_TO_TEST ? process.env.CARDS_TO_TEST.split(',') : null;
const screenshots = process.env.SCREENSHOTS;
if (screenshots) mkdirSync(screenshots, { recursive: true });

/* Test cases: src/cards/<name>/test.ts, next to the card */
const cases = {};
for (const c of catalog) if (c.test) cases[c.tag] = (await import(new URL(c.test, root).href)).default;

const THEMES = ['Glasshaus Midnight', 'Glasshaus Frost', 'Glasshaus Pastel', 'Glasshaus Aurora', 'Glasshaus Dune', 'Glasshaus Graphite', 'Glasshaus Sage',
  // The two series, light then dark
  ...['Glasshaus Blossom', 'Glasshaus Sky', 'Glasshaus Mint', 'Glasshaus Coral', 'Glasshaus Electric', 'Glasshaus Citrus'].flatMap((n) => [n, `${n} (dark)`])];
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage({ viewport: { width: 430, height: 900 } });
const jsErrors = [];
page.on('pageerror', (e) => jsErrors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') jsErrors.push(m.text()); });
await page.goto(`${demo}?lang=en`); // cards in English (the smoke test covers French)
await page.waitForTimeout(300);

/* Renders a single card in place of the view; returns its text, or the configuration error */
const show = (config) => page.evaluate(async (cfg) => {
  const view = document.querySelector('.view');
  const find = (r) => [...r.querySelectorAll('*')].map((el) => (el.hass ? el.hass : el.shadowRoot && find(el.shadowRoot))).find(Boolean);
  const hass = view.__hass || (view.__hass = find(view));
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
  return { text: el.shadowRoot ? el.shadowRoot.textContent.replace(/\s+/g, ' ') : '', empty: !html };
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
  await page.click(`button[data-theme="${theme.replace(' (dark)', '')}"]`);
  if (await page.isVisible('#looks')) await page.click(`button[data-look="${theme.endsWith('(dark)') ? 'dark' : 'light'}"]`);
  const short = theme.replace('Glasshaus ', '').replace(/[ ()]+/g, '-').replace(/-$/, '').toLowerCase();
  for (const type of cards) {
    const trials = [{ name: 'default configuration', fallback: true }, ...(cases[type] || [])];
    for (const t of trials) {
      const errorsBefore = jsErrors.length;
      const r = await show({ type, config: t.fallback ? undefined : t.config });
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
      jsErrors.splice(errorsBefore).forEach((e) => errors.push(`${where}: ${e}`));
      if (screenshots && !t.fallback) {
        await page.waitForTimeout(700);
        const fileName = t.name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
        await page.locator('.view > *').screenshot({ path: `${screenshots}/card-${type.replace(/^glasshaus-|-card$/g, '')}-${fileName}-${short}.png` });
      }
    }
  }
}
await browser.close();

if (process.env.REPORT) {
  appendFileSync(process.env.REPORT, [
    `### ${errors.length ? '❌' : '✅'} Each card on its own`,
    '',
    `- ${cards.length} cards with their default configuration, plus ${caseCount} cases from \`src/cards/*/test.ts\`, in ${THEMES.length} themes = **${renders} renders**`,
    `- Errors: **${errors.length}**`,
    ...errors.map((e) => `  - ${e}`),
    '',
  ].join('\n'));
}
if (errors.length) { errors.forEach((e) => console.error(`✗ ${e}`)); process.exit(1); }
console.log(`✓ Each card on its own: ${cards.length} cards, ${caseCount} cases, ${renders} renders without error`);
