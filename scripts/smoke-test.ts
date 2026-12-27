// Demo test in a real browser: every view, on mobile and desktop, renders without error, and a details panel opens.
// Every theme is then checked quickly.
// Options: CHROME_PATH=/usr/bin/google-chrome (browser), SCREENSHOTS=screenshots (screenshot folder),
// REPORT=report.md (Markdown summary of the tests).
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { THEMES as THEME_LIST } from '../src/core/theme-list.ts';

const demo = new URL('../demo/glasshaus-demo.html?test', import.meta.url).href;
const screenshots = process.env.SCREENSHOTS;
if (screenshots) mkdirSync(screenshots, { recursive: true });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const errors = [];
// Themes only change colours: one look goes through every view. The others get a quick check, their variables and the
// home view on mobile (the "Real Home Assistant" test measures readability in every look).
const FULL = { name: 'Glasshaus Midnight', look: 'dark' };
const isFull = (t) => t.name === FULL.name && t.look === FULL.look;
const THEMES = [FULL, ...THEME_LIST.flatMap(([name]) => ['dark', 'light'].map((look) => ({ name, look }))).filter((t) => !isFull(t))];
const FORMATS: [string, { width: number; height: number }][] = [['mobile', { width: 390, height: 844 }], ['desktop', { width: 1440, height: 900 }]];
let viewsTested = 0;
let cardCount = 0;
let viewList = [];

for (const [format, viewport] of FORMATS) {
  const page = await browser.newPage({ viewport });
  page.on('pageerror', (e) => errors.push(`${format}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${format}: ${m.text()}`); });
  await page.goto(demo);
  await page.click(`button[data-layout="${format}"]`);
  await page.waitForTimeout(400);
  viewList = await page.evaluate(() => window.GLASSHAUS_DASHBOARD.views.map((v) => v.path));

  for (const theme of THEMES) {
    const full = isFull(theme);
    if (!full && format !== 'mobile') continue;
    await page.click(`button[data-theme="${theme.name}"]`);
    await page.click(`button[data-look="${theme.look}"]`);
    const wrong = await page.evaluate(({ name, look }) => {
      const root = document.documentElement.style, all = (window as any).GLASSHAUS_THEMES;
      return Object.keys(all['Glasshaus Midnight'].dark).filter((k) => !all[name][look][k] || root.getPropertyValue(`--${k}`).trim() !== String(all[name][look][k]).trim());
    }, theme);
    if (wrong.length) errors.push(`${theme.name} ${theme.look}: variables missing or not applied (${wrong.join(', ')})`);
    for (const view of full ? viewList : viewList.slice(0, 1)) {
      await page.evaluate((p) => window.__glasshausDemo.navigate(`/my-home/${p}`), view);
      await page.waitForTimeout(250);
      const stateObj = await page.evaluate(() => {
        const find = (root) => [...root.querySelectorAll('*')].flatMap((el) =>
          (/^glasshaus-.*-card$/.test(el.localName) ? [el] : []).concat(el.shadowRoot ? find(el.shadowRoot) : []));
        const allOnes = find(document.querySelector('.view'));
        return { total: allOnes.length, notRendered: allOnes.filter((c) => !c.shadowRoot || !c.shadowRoot.innerHTML.trim()).map((c) => c.localName) };
      });
      viewsTested += 1;
      if (theme === THEMES[0]) cardCount += stateObj.total;
      if (!stateObj.total) errors.push(`${format}, ${theme.name} ${theme.look}, view "${view}": empty`);
      if (stateObj.notRendered.length) errors.push(`${format}, ${theme.name} ${theme.look}, view "${view}": cards not rendered (${[...new Set(stateObj.notRendered)].join(', ')})`);
      if (screenshots && full) {
        await page.waitForTimeout(900); // end of the entrance animations
        await page.screenshot({ path: `${screenshots}/${format}-${`${theme.name.replace('Glasshaus ', '').toLowerCase()}-${theme.look}`}-${view}.png`, fullPage: true });
      }
    }
  }

  await page.click('button[data-theme="Glasshaus Midnight"]');
  await page.click('button[data-look="dark"]');

  // Glass notification: the doorbell shows one, a drag to the side removes it
  await page.click('#doorbell');
  const bell = page.locator('glasshaus-toasts .toast:not(.leaving)');
  await page.waitForTimeout(600);
  if (!/Front door/.test((await bell.allInnerTexts()).join())) errors.push(`${format}: the doorbell shows no notification`);
  else {
    const b = await bell.first().boundingBox();
    await page.mouse.move(b.x + 100, b.y + 30); await page.mouse.down(); await page.mouse.move(b.x + 220, b.y + 30, { steps: 5 }); await page.mouse.up();
    await page.waitForTimeout(400);
    if (await bell.count()) errors.push(`${format}: a swipe does not remove the notification`);
  }

  // Live pill: there with its timer, a swipe goes to the next thing, a tap opens it, Escape closes it
  const pill = page.locator('glasshaus-pill .pill.show');
  const row = pill.locator('.row');
  const first = (await pill.innerText()).split('\n')[0];
  if (!/Pasta/.test(first)) errors.push(`${format}: the live pill does not start with the timer (${first})`);
  const at = await row.boundingBox();
  await page.mouse.move(at.x + 150, at.y + 24); await page.mouse.down(); await page.mouse.move(at.x + 80, at.y + 24, { steps: 5 }); await page.mouse.up();
  await page.waitForTimeout(350);
  if ((await pill.innerText()).startsWith(first)) errors.push(`${format}: a swipe on the live pill does not go to the next thing`);
  if (await pill.locator('.btns').count()) errors.push(`${format}: a swipe opens the live pill`);
  await row.click();
  if (!(await pill.locator('.btns button').count())) errors.push(`${format}: the live pill does not open`);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  if (await pill.locator('.btns').count()) errors.push(`${format}: Escape does not close the live pill`);

  // Voice command: a touch listens, "Undo" turns the lights back on, a question offers its action, a written sentence it does not know says so
  const voice = page.locator('glasshaus-voice .open .bar'), says = async () => ((await voice.count()) ? (await voice.innerText()).replace(/\s+/g, ' ') : '');
  const lightsOn = () => page.evaluate(() => Object.values((document.querySelector('glasshaus-voice') as any).hass.states).filter((s: any) => /^light\./.test(s.entity_id) && s.state === 'on').length);
  const button = (name) => voice.locator('.btns button', { hasText: name });
  const wasOn = await lightsOn();
  await page.click('glasshaus-voice .mic');
  await page.waitForTimeout(300);
  if (!/listening/.test(await says())) errors.push(`${format}: the voice command does not listen (${await says()})`);
  await voice.locator('.wave').click(); // finished speaking
  await button('Undo').waitFor({ timeout: 4000 }).catch(() => errors.push(`${format}: the voice command has nothing to undo`));
  if (await lightsOn()) errors.push(`${format}: the voice command does not turn the lights off`);
  await button('Undo').click();
  await page.waitForTimeout(300);
  if (await lightsOn() !== wasOn || await says()) errors.push(`${format}: "Undo" does not put the lights back (${await lightsOn()} of ${wasOn})`);
  await page.click('glasshaus-voice .mic');
  await voice.locator('.wave').click();
  await button('Leave it').waitFor({ timeout: 4000 }).catch(() => errors.push(`${format}: the voice command does not answer a question`));
  await page.keyboard.press('Escape');
  await page.evaluate(() => (document.querySelector('glasshaus-voice') as any).write());
  await page.waitForTimeout(400);
  await page.keyboard.type('purple bicycle');
  await page.keyboard.press('Enter');
  await button('Try again').waitFor({ timeout: 4000 }).catch(() => errors.push(`${format}: the voice command does not say that it did not understand`));
  await page.keyboard.press('Escape');

  // Sensitive actions: unlocking asks first; "Cancel" and Escape change nothing, a double tap is not an answer, locking is immediate
  await page.evaluate(() => window.__glasshausDemo.navigate('/my-home/home'));
  await page.waitForTimeout(900); // end of the entrance animations
  const lockTile = page.locator('glasshaus-tile-card').filter({ has: page.locator('[aria-label="Front door"]') }).locator('.card').first();
  const lockState = () => page.evaluate(() => [...document.querySelectorAll('.view *')].map((el: any) => el._hass).find(Boolean).states['lock.entrance'].state);
  const question = page.locator('glasshaus-confirm .box');
  const expectLock = async (what: string, state: string, asking: boolean) => {
    await page.waitForTimeout(450);
    const now = await lockState(), shown = !!(await question.count());
    if (now !== state || shown !== asking) errors.push(`${format}: ${what}: the door is ${now}, ${shown ? 'a' : 'no'} question on screen`);
  };
  await lockTile.evaluate((el) => { el.style.scrollMarginTop = '380px'; el.scrollIntoView({ block: 'center' }); }); // below the demo's settings, above its navigation bar
  await page.waitForTimeout(300);
  await lockTile.dblclick({ timeout: 5000 });
  await expectLock('unlocking, then a double tap', 'locked', true);
  if (!/Unlock Front door\?/.test(await question.innerText())) errors.push(`${format}: the question does not name the door (${await question.innerText()})`);
  if (screenshots) await page.screenshot({ path: `${screenshots}/${format}-confirm.png` });
  await page.keyboard.press('Escape');
  await expectLock('Escape', 'locked', false);
  await lockTile.click();
  await page.waitForTimeout(450);
  await question.locator('button', { hasText: 'Cancel' }).click();
  await expectLock('Cancel', 'locked', false);
  await lockTile.click();
  await page.waitForTimeout(450);
  await question.locator('button.main').click();
  await expectLock('Unlock', 'unlocked', false);
  await lockTile.click();
  await expectLock('locking again', 'locked', false);

  await page.evaluate(() => {
    window.__glasshausDemo.navigate('/my-home/home');
    const hass = document.querySelector('.view > *').hass;
    window.Glasshaus.openPopup(hass, 'light.living_room_lamp', document.body);
  });
  await page.waitForTimeout(600);
  const popup = await page.evaluate(() => !!document.querySelector('glasshaus-popup')?.shadowRoot?.innerHTML.trim());
  if (!popup) errors.push(`${format}: the details panel does not open`);
  else if (screenshots) await page.screenshot({ path: `${screenshots}/${format}-midnight-panneau-lumiere.png` });

  // Swipe down on the handle: a short drag springs back, a long one closes the panel
  const handle = page.locator('glasshaus-popup .grab');
  const swipe = async (dy) => {
    const box = await handle.boundingBox();
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    await page.mouse.move(x, y); await page.mouse.down();
    for (let i = 1; i <= 10; i++) { await page.mouse.move(x, y + (dy * i) / 10); await page.waitForTimeout(30); }
    await page.mouse.up();
    await page.waitForTimeout(500);
    return page.evaluate(() => !!(document.querySelector('glasshaus-popup') as any)?.isOpen);
  };
  if (popup) {
    if (!(await swipe(25))) errors.push(`${format}: a short drag on the details handle closes the panel`);
    else if (await swipe(220)) errors.push(`${format}: swiping the details handle down does not close the panel`);
    // Thermostat: − and + stay in place when the number gets longer (21° then 21.5°)
    await page.evaluate(() => window.Glasshaus.openPopup([...document.querySelectorAll('.view *')].map((el: any) => el._hass).find(Boolean), 'climate.living_room', document.body));
    await page.waitForTimeout(600);
    const steps = page.locator('glasshaus-popup .bigrow .rb'), number = page.locator('glasshaus-popup .bigrow .big');
    const measure = async () => ({ text: await number.innerText(), at: (await Promise.all([steps.first().boundingBox(), steps.last().boundingBox()])).map((b) => Math.round(b.x)).join(' and ') });
    const short = await measure();
    await steps.last().click();
    await page.waitForTimeout(300);
    const long = await measure();
    if (long.text.length <= short.text.length) errors.push(`${format}: the thermostat's + button does not go from 21° to 21.5° (${short.text}, ${long.text})`);
    if (long.at !== short.at) errors.push(`${format}: the thermostat's − and + buttons move with the number (${short.text}: ${short.at}, ${long.text}: ${long.at})`);
    await steps.first().click();
    await page.evaluate(() => {
      const hass = document.querySelector('.view > *').hass;
      window.Glasshaus.openPopup(hass, 'light.living_room_lamp', document.body);
    });
    await page.waitForTimeout(600);
  }

  // Automatic dashboard: its views from the demo's house, every link leads to one of them, every card accepts its configuration
  const auto = await page.evaluate(async () => {
    const hass = [...document.querySelectorAll('.view *')].map((el: any) => el._hass).find(Boolean);
    const make = (options) => (customElements.get('ll-strategy-dashboard-glasshaus') as any).generate({ type: 'custom:glasshaus', ...options }, hass);
    const all = await make({}), few = await make({ pages: ['lights'], hidden_entities: ['light.living_room_lamp'] });
    const paths = all.views.map((v) => v.path), wrong = [];
    JSON.stringify(all, (k, v) => { if ((k === 'path' || k === 'navigation_path') && String(v).startsWith('/') && !paths.includes(v.split('/').pop())) wrong.push(v); return v; });
    for (const v of all.views) for (const s of v.sections as any[]) for (const c of s.cards) if (/^custom:/.test(c.type)) try { (document.createElement(c.type.slice(7)) as any).setConfig(c); } catch (e) { wrong.push(`${c.type}: ${e.message}`); }
    const narrow = all.views.flatMap((v) => v.sections.filter((s) => s.column_span > 1).flatMap((s) => s.cards.filter((c) => c.grid_options?.columns !== 'full').map((c) => `${v.path} ${c.type}`)));
    return { paths, narrow, sub: all.views.filter((v) => v.subview).length, wrong, few: few.views.filter((v) => !v.subview).map((v) => v.path), lamp: JSON.stringify(few).includes('light.living_room_lamp') };
  });
  /* No hole beside a card: in a section wider than one column, every card takes the full width */
  if (auto.narrow.length) errors.push(`${format}: automatic dashboard: narrow cards in a wide section: ${auto.narrow.join(', ')}`);
  if (auto.paths.slice(0, 5).join() !== 'home,rooms,lights,climate,energy' || auto.sub < 3) errors.push(`${format}: automatic dashboard: views ${auto.paths.join(', ')}`);
  if (auto.wrong.length) errors.push(`${format}: automatic dashboard: ${auto.wrong.join(', ')}`);
  if (auto.few.join() !== 'home,lights' || auto.lamp) errors.push(`${format}: automatic dashboard: options not followed (${auto.few.join(', ')}${auto.lamp ? ', a hidden light still shows' : ''})`);

  // Setup wizard: the three steps, the creation, then the generated dashboard shows
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  await page.click('#assistant');
  const step = (sel) => page.locator(`glasshaus-setup-card ${sel}`).click();
  try {
    await step('[data-go="1"]'); await step('[data-go="2"]');
    if (screenshots) await page.screenshot({ path: `${screenshots}/${format}-midnight-assistant-name.png`, fullPage: true });
    await step('[data-go="3"]'); await step('[data-create]');
    await page.locator('glasshaus-setup-card [data-open]').waitFor({ timeout: 5000 });
    await step('[data-open]');
    await page.waitForTimeout(400);
    const generated = await page.evaluate(() => ({ sections: document.querySelectorAll('.view .sv .sec').length, nav: document.querySelectorAll('.view .pied glasshaus-nav-card').length }));
    if (!generated.sections) errors.push(`${format}: the dashboard generated by the wizard does not render`);
    else if (!generated.nav) errors.push(`${format}: the navigation bar is not in the footer`);
    else if (screenshots) await page.screenshot({ path: `${screenshots}/${format}-assistant-tableau-genere.png`, fullPage: true });
    // Converting a dashboard made with the old Layout card
    await page.click('#assistant');
    await page.locator('glasshaus-setup-card [data-convert]').click({ timeout: 5000 });
    await page.locator('glasshaus-setup-card [data-open-conv]').click({ timeout: 5000 });
    await page.waitForTimeout(400);
    const converted = await page.evaluate(() => document.querySelectorAll('.view .sv .sec').length);
    if (!converted) errors.push(`${format}: the converted dashboard does not render`);
    else if (screenshots) await page.screenshot({ path: `${screenshots}/${format}-assistant-tableau-converti.png`, fullPage: true });
  } catch (e) {
    errors.push(`${format}: setup wizard stuck (${e.message.split('\n')[0]})`);
  }
  await page.close();
}

// Visual editor (simulation): each card opens its form without error, and picking a room fills in the Room card.
let editors = 0;
{
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on('pageerror', (e) => errors.push(`editor: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`editor: ${m.text()}`); });
  await page.goto(new URL('../demo/glasshaus-editor.html', import.meta.url).href);
  const types = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('#types button')].map((b) => b.dataset.type));
  for (const type of types) {
    await page.evaluate((t) => window.__glasshausOpenEditor(t), type);
    await page.waitForTimeout(250);
    const fields = await page.evaluate(() => document.querySelectorAll('#editor .f, #editor .obj, #editor details').length);
    if (!fields) errors.push(`editor ${type}: empty form`); else editors += 1;
    if (screenshots) await page.screenshot({ path: `${screenshots}/editeur-${type.replace(/^glasshaus-|-card$/g, '')}.png`, fullPage: true });
  }
  await page.evaluate(() => window.__glasshausOpenEditor('glasshaus-room-card'));
  await page.waitForTimeout(250);
  await page.selectOption('#editor select >> nth=0', 'living_room');
  await page.waitForTimeout(300);
  const yaml = await page.textContent('#yaml');
  if (!/temperature: sensor\.living_room_thermostat_temperature/.test(yaml) || !/light\.living_room_lamp/.test(yaml)) errors.push('Room editor: choosing the area does not fill in the sensors and buttons');
  await page.close();
}
// The Glasshaus panel on phones, in English and in French (longer texts): no choice, switch or button leaves its card, no menu leaves the screen
for (const lang of ['en', 'fr', 'de', 'es']) {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
  page.on('pageerror', (e) => errors.push(`panel ${lang}: ${e.message}`));
  await page.goto(`${demo}&lang=${lang}`);
  await page.waitForTimeout(400);
  for (const width of [320, 360, 412]) {
    await page.setViewportSize({ width, height: 800 });
    const out = await page.evaluate(async () => {
      const hass = [...document.querySelectorAll('.view *')].map((el: any) => el._hass).find(Boolean);
      const panel = document.createElement('glasshaus-panel') as any;
      panel.hass = { ...hass, user: { is_admin: true } };
      panel.style.cssText = 'position:absolute;inset:0 0 auto 0'; // over the demo, as wide as the screen
      document.body.append(panel);
      const found: string[] = [];
      let choices = 0;
      for (const tab of ['look', 'interface', 'personal', 'about']) {
        panel._tab = tab;
        panel._device = { ...panel._device, tablet: true, night: true }; // shows every setting of the wall tablet
        await panel.updateComplete;
        choices += panel.shadowRoot.querySelectorAll('glasshaus-choice').length;
        for (const card of panel.shadowRoot.querySelectorAll('.card')) {
          const right = card.getBoundingClientRect().right - parseFloat(getComputedStyle(card).paddingRight) + 0.5;
          for (const el of card.querySelectorAll('.row > *, .theme-opt, .btn')) if (el.getBoundingClientRect().right > right) found.push(`${tab}: "${el.getAttribute('aria-label') || el.textContent.trim()}"`);
        }
        for (const choice of panel.shadowRoot.querySelectorAll('glasshaus-choice')) {
          await choice.open();
          const r = choice.shadowRoot.querySelector('.menu')?.getBoundingClientRect();
          if (!r || r.left < 0 || r.right > innerWidth) found.push(`${tab}: menu "${choice.label}"`);
          choice.close();
        }
      }
      /* A choice made in the menu is taken, and the menu closes */
      panel._tab = 'personal';
      await panel.updateComplete;
      const language = panel.shadowRoot.querySelector('glasshaus-choice');
      await language.open();
      language.shadowRoot.querySelector('[data-value=es]').click();
      await language.updateComplete;
      if (panel._personal.language !== 'es' || language.shadowRoot.querySelector('.menu')) found.push('personal: choosing in a menu does nothing');
      panel.remove();
      return { found, choices };
    });
    if (!out.choices) errors.push(`panel ${lang}: no choice shown`);
    if (out.found.length) errors.push(`panel ${lang}, ${width}px wide: out of its card: ${out.found.join(', ')}`);
  }
  await page.close();
}
// What a visitor sees: from anywhere in the world, the sky, the greeting and the clock of the demo are those of Paris at that moment
await Promise.all([
  ['2026-12-27T13:30:00+01:00', 'America/New_York', 'Good afternoon', 'above_horizon', 'sunny', '15:00'],
  ['2026-12-27T20:30:00+01:00', 'America/New_York', 'Good evening', 'below_horizon', 'clear-night', '22:00'],
  ['2026-06-20T21:00:00+02:00', 'Asia/Tokyo', 'Good evening', 'above_horizon', 'sunny', '23:00'],
  ['2026-12-27T08:00:00+01:00', 'Europe/Paris', 'Good morning', 'below_horizon', 'clear-night', '10:00'],
].map(async ([time, timezoneId, greeting, sun, sky, next]) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, timezoneId });
  page.on('pageerror', (e) => errors.push(`visitor: ${e.message}`));
  await page.clock.install({ time: new Date(time) });
  await page.goto(demo.replace('?test', ''));
  await page.clock.runFor(1000);
  const states = await page.evaluate(() => [...document.querySelectorAll('.view *')].map((el: any) => el._hass).find(Boolean).states);
  const hello = await page.locator('glasshaus-header-card .card').first().innerText();
  const weather = await page.locator('glasshaus-weather-card .card').first().innerText();
  const seen = `${hello.split('\n')[0]}, ${states['sun.sun'].state}, ${states['weather.home'].state}`;
  if (!hello.includes(greeting) || states['sun.sun'].state !== sun || states['weather.home'].state !== sky || !weather.includes(next)) errors.push(`visitor in ${timezoneId}, ${time}: ${seen}, instead of ${greeting}, ${sun}, ${sky}, next hour ${next}`);
  await page.close();
}));
await browser.close();

if (process.env.REPORT) {
  const ok = !errors.length;
  writeFileSync(process.env.REPORT, [
    `### ${ok ? '✅' : '❌'} Demo test in a browser`,
    '',
    `- ${viewList.length} views × ${FORMATS.length} formats (mobile, desktop) in Midnight dark, plus a quick check of the ${THEMES.length - 1} other looks = **${viewsTested} renders** (${cardCount} cards in total)`,
    `- Details panel of a light: ${errors.some((e) => e.includes('details panel')) ? 'does not open' : 'opens'} on mobile and desktop`,
    `- Setup wizard (rooms, style, creation, generated dashboard): ${errors.some((e) => e.includes('wizard')) ? 'failing' : 'OK'} on mobile and desktop`,
    `- Visual editor: **${editors} forms** opened, Room card auto-fill checked`,
    `- JavaScript errors or empty cards: **${errors.length}**`,
    ...errors.map((e) => `  - ${e}`),
    '',
  ].join('\n'));
}
if (errors.length) { errors.forEach((e) => console.error(`✗ ${e}`)); process.exit(1); }
console.log(`✓ Demo: ${viewsTested} renders (every view in Midnight dark, ${THEMES.length - 1} other looks checked quickly) without error, details panel and wizard OK, ${editors} visual editors OK`);
