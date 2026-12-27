// The panel's dashboard settings, in a real Home Assistant: view tabs (icons, text or both), density,
// and the wall tablet mode (no header or sidebar, clock screen). Each test returns [name, ok, detail];
// screenshots go to the output folder (settings-*.jpg) for the PR.
import { join } from 'node:path';

const VIEWS = [['Home', 'mdi:home', 'home'], ['Living room', 'mdi:sofa-outline', 'living-room'], ['Lights', 'mdi:lightbulb-group', 'lights'], ['Rooms', 'mdi:floor-plan', 'rooms']];

export async function testSettings(page, ws, ha: string, output: string) {
  const results = [];
  const trial = async (name, fn) => {
    try { const [ok, detail] = await fn(); results.push([name, ok, detail]); } catch (e) { results.push([name, false, e.message.split('\n')[0]]); }
  };
  const house = (value) => ws({ type: 'frontend/set_system_data', key: 'glasshaus', value });
  const url = 'glasshaus-tabs';
  await ws({ type: 'lovelace/dashboards/create', url_path: url, title: 'Tabs', icon: 'mdi:tab', show_in_sidebar: false, require_admin: false, mode: 'storage' });
  const cards = [
    { type: 'custom:glasshaus-tile-card', entity: 'light.ceiling_lights' }, { type: 'custom:glasshaus-tile-card', entity: 'light.kitchen_lights' },
    { type: 'custom:glasshaus-room-card', name: 'Living room', icon: 'mdi:sofa-outline', buttons: ['light.living_room_rgbww_lights', 'media_player.living_room'] },
    { type: 'custom:glasshaus-tile-card', entity: 'climate.hvac' }, { type: 'custom:glasshaus-tile-card', entity: 'cover.living_room_window' },
  ];
  await ws({ type: 'lovelace/config/save', url_path: url, config: { views: VIEWS.map(([title, icon, path]) => ({ title, icon, path, type: 'sections', max_columns: 3,
    sections: [{ type: 'grid', cards }] })) } });
  await page.goto(`${ha}/${url}/home`);
  await page.waitForFunction(() => window.Glasshaus?.shell, null, { timeout: 30000 });
  await page.waitForTimeout(2500);

  // What each tab shows: its icon drawn, and the text Glasshaus adds after it (or Home Assistant's own text)
  const tabs = () => page.evaluate(() => {
    window.Glasshaus.shell.refresh();
    const find = (r) => { for (const el of r.querySelectorAll('*')) { if (el.localName === 'hui-root') return el; if (el.shadowRoot) { const x = find(el.shadowRoot); if (x) return x; } } return null; };
    return [...find(document).shadowRoot.querySelectorAll('ha-tab-group-tab')].map((tab) => {
      const icon = tab.querySelector('ha-icon');
      const svg = icon?.shadowRoot?.querySelector('ha-svg-icon');
      const after = icon ? getComputedStyle(icon, '::after').content : 'none';
      const own = [...tab.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('');
      const text = after && after !== 'none' && after !== 'normal' ? after.replace(/^"|"$/g, '') : parseFloat(getComputedStyle(tab).fontSize) ? own : '';
      return { icon: !!svg && svg.getBoundingClientRect().width > 0 && getComputedStyle(icon).display !== 'none', text };
    });
  });
  const shoot = async (name) => page.screenshot({ path: join(output, `settings-${name}.jpg`), type: 'jpeg', quality: 85, clip: { x: 0, y: 0, width: page.viewportSize().width, height: 240 } });
  const expected = { auto: [true, false], icons: [true, false], text: [false, true], both: [true, true] };
  for (const mode of Object.keys(expected)) {
    await trial(`View tabs: "${mode}"`, async () => {
      await house({ tabs: mode });
      await page.waitForTimeout(700);
      const list = await tabs();
      const [icon, text] = expected[mode];
      const ok = list.length === VIEWS.length && list.every((t, i) => t.icon === icon && (text ? t.text === VIEWS[i][0] : !t.text));
      for (const [format, size] of [['mobile', { width: 412, height: 860 }], ['pc', { width: 1440, height: 900 }]] as const) {
        const before = page.viewportSize(); await page.setViewportSize(size); await page.waitForTimeout(500); await shoot(`tabs-${mode}-${format}`); await page.setViewportSize(before);
      }
      return [ok, list.map((t) => `${t.icon ? 'icon' : ''}${t.icon && t.text ? '+' : ''}${t.text ? `"${t.text}"` : ''}`).join(', ')];
    });
  }
  // The person's own choice wins over the house's
  await trial('View tabs: a person\'s choice wins over the house\'s', async () => {
    await house({ tabs: 'icons' });
    await ws({ type: 'frontend/set_user_data', key: 'glasshaus', value: { tabs: 'text' } });
    await page.waitForTimeout(700);
    const list = await tabs();
    await ws({ type: 'frontend/set_user_data', key: 'glasshaus', value: null });
    return [list.every((t) => !t.icon && t.text), list.map((t) => t.text || 'icon').join(', ')];
  });

  // A page without tabs (a room's sub-view), opened first and kept a while, must not turn the choice off for the next ones
  await trial('View tabs: "text" still applies after a while on a page without tabs', async () => {
    await house({ tabs: 'text' });
    const config = await ws({ type: 'lovelace/config', url_path: url });
    await ws({ type: 'lovelace/config/save', url_path: url, config: { views: [...config.views, { title: 'Bathroom', path: 'bathroom', subview: true, cards: [] }] } });
    await page.goto(`${ha}/${url}/bathroom`);
    await page.waitForFunction(() => window.Glasshaus?.shell, null, { timeout: 30000 });
    await page.waitForTimeout(13000); // longer than the shell's patience (PATIENCE in shell.ts, one look a second)
    const without = (await tabs()).length;
    await page.evaluate((to) => { history.pushState(null, '', to); window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } })); }, `/${url}/home`);
    await page.waitForTimeout(1500);
    const list = (await tabs()).slice(0, VIEWS.length);
    await ws({ type: 'lovelace/config/save', url_path: url, config });
    return [!without && list.length === VIEWS.length && list.every((t, i) => !t.icon && t.text === VIEWS[i][0]), `${without} tabs on the sub-view, then ${list.map((t) => t.text || 'icon').join(', ')}`];
  });

  // Density: the gaps of Home Assistant's sections and the padding of the cards
  for (const [density, gap, pad] of [['compact', 6, 11.2], ['normal', 8, 14], ['airy', 14, 16.1]] as const) {
    await trial(`Density: "${density}"`, async () => {
      await house({ tabs: 'text', density });
      await page.waitForTimeout(800);
      const m = await page.evaluate(() => {
        const all = []; const f = (r) => r.querySelectorAll('*').forEach((el) => { all.push(el); if (el.shadowRoot) f(el.shadowRoot); }); f(document);
        const grid = all.find((el) => el.classList?.contains('container') && el.closest?.('hui-grid-section') === null && el.getRootNode()?.host?.localName === 'hui-grid-section');
        const tile = all.find((el) => el.localName === 'glasshaus-tile-card')?.shadowRoot?.querySelector('.card');
        return { gap: grid ? parseFloat(getComputedStyle(grid).rowGap) : -1, pad: tile ? parseFloat(getComputedStyle(tile).paddingTop) : -1 };
      });
      await page.setViewportSize({ width: 412, height: 860 }); await page.waitForTimeout(500);
      await page.screenshot({ path: join(output, `settings-density-${density}.jpg`), type: 'jpeg', quality: 85 });
      return [m.gap === gap && Math.abs(m.pad - pad) < 0.2, `gap ${m.gap}px, card padding ${m.pad}px`];
    });
  }
  await house({ tabs: 'text' });

  // Wall tablet mode (this device only): no header and no sidebar on a dashboard, the clock screen, a touch wakes it up
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${ha}/${url}/living-room?glasshaus_tablet=on`);
  await page.waitForFunction(() => window.Glasshaus?.tablet, null, { timeout: 30000 });
  await page.waitForTimeout(2500);
  const chrome = () => page.evaluate(() => {
    window.Glasshaus.shell.refresh();
    const main = document.querySelector('home-assistant').shadowRoot.querySelector('home-assistant-main');
    const shell = main.shadowRoot.querySelector('ha-drawer')?.shadowRoot?.querySelector('.sidebar-shell');
    const find = (r) => { for (const el of r.querySelectorAll('*')) { if (el.localName === 'hui-root') return el; if (el.shadowRoot) { const x = find(el.shadowRoot); if (x) return x; } } return null; };
    const header = find(document)?.shadowRoot?.querySelector('.header');
    return { sidebar: !!shell && shell.getBoundingClientRect().width > 0, header: !!header && header.getBoundingClientRect().height > 0 };
  });
  await trial('Wall tablet: dashboard without header and sidebar', async () => {
    const c = await chrome();
    await page.screenshot({ path: join(output, 'settings-tablet-pc.jpg'), type: 'jpeg', quality: 85 });
    return [!c.sidebar && !c.header, `sidebar ${c.sidebar ? 'shown' : 'hidden'}, header ${c.header ? 'shown' : 'hidden'}`];
  });
  await trial('Wall tablet: the settings keep the header and sidebar', async () => {
    await page.goto(`${ha}/config/dashboard`); await page.waitForTimeout(2500);
    const sidebar = await page.evaluate(() => { window.Glasshaus.shell.refresh(); const s = document.querySelector('home-assistant').shadowRoot.querySelector('home-assistant-main').shadowRoot.querySelector('ha-drawer')?.shadowRoot?.querySelector('.sidebar-shell'); return !!s && s.getBoundingClientRect().width > 0; });
    return [sidebar, `sidebar ${sidebar ? 'shown' : 'hidden'}`];
  });
  await trial('Wall tablet: clock screen, a touch brings the dashboard back and does nothing else', async () => {
    await page.goto(`${ha}/${url}/home`); await page.waitForTimeout(2500);
    const before = await page.evaluate(() => document.querySelector('home-assistant').hass.states['light.ceiling_lights'].state);
    await page.evaluate(() => window.Glasshaus.tablet.sleep());
    await page.waitForTimeout(900);
    const shown = await page.evaluate(() => { const s = document.getElementById('glasshaus-saver'); return s ? s.querySelector('.time').textContent : ''; });
    await page.screenshot({ path: join(output, 'settings-tablet-clock.jpg'), type: 'jpeg', quality: 85 });
    const tile = page.locator('glasshaus-tile-card').first().locator('.card');
    const b = await tile.boundingBox();
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    await page.waitForTimeout(1200);
    const after = await page.evaluate(() => [document.querySelector('home-assistant').hass.states['light.ceiling_lights'].state, !!document.getElementById('glasshaus-saver')]);
    return [!!shown && !after[1] && after[0] === before, `clock "${shown}", ${after[1] ? 'still shown' : 'gone'} after a touch, light ${before} → ${after[0]}`];
  });
  await page.goto(`${ha}/${url}/home?glasshaus_tablet=off`); await page.waitForTimeout(2500);
  await trial('Wall tablet: ?glasshaus_tablet=off brings everything back', async () => {
    const c = await chrome();
    return [c.sidebar && c.header, `sidebar ${c.sidebar ? 'shown' : 'hidden'}, header ${c.header ? 'shown' : 'hidden'}`];
  });
  // "Report a problem" in the panel: the versions and the theme Home Assistant really gives
  await trial('Report a problem: the form gets the real versions', async () => {
    await page.goto(`${ha}/glasshaus?tab=about`);
    const link = page.locator('glasshaus-panel .report a');
    await link.waitFor({ timeout: 30000 });
    await page.waitForTimeout(1500);
    await link.scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(output, 'settings-report.jpg'), type: 'jpeg', quality: 85 });
    const sent = new URL(await link.getAttribute('href')).searchParams;
    const wanted = await page.evaluate(() => document.querySelector('home-assistant').hass.config.version);
    return [!!wanted && sent.get('ha-version') === wanted && !!sent.get('version') && !!sent.get('device') && /\((dark|light)\)$/.test(sent.get('theme') || ''), [...sent.values()].join(' · ')];
  });
  await house(null);
  await ws({ type: 'lovelace/dashboards/list' }).then((l) => l.find((d) => d.url_path === url)).then((d) => d && ws({ type: 'lovelace/dashboards/delete', dashboard_id: d.id }));
  return results;
}
