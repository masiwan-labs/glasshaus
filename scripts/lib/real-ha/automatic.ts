// The automatic dashboard in a real Home Assistant: created from the panel, its pages, a new device that appears by
// itself, its editor's options. Each test returns [name, ok, detail]; screenshots go to the output folder (automatic-*.jpg).
import { join } from 'node:path';
import { mushroomDashboard } from '../mushroom-dashboard.ts';
import { standardDashboard } from '../standard-dashboard.ts';

const find = `const all = (r, out = []) => { for (const el of r.querySelectorAll('*')) { out.push(el); if (el.shadowRoot) all(el.shadowRoot, out); } return out; };`;

export async function testAutomatic({ page: main, ws, ha, output }: { page: any; ws: (m: Record<string, any>) => Promise<any>; ha: string; output: string }) {
  const results = [];
  const trial = async (name, fn) => { try { const [ok, detail] = await fn(); results.push([name, ok, detail]); } catch (e) { results.push([name, false, e.message.split('\n')[0]]); } };
  const page = await main.context().newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`${e.message} ${String(e.stack).split('\n')[1] || ''}`));
  await page.setViewportSize({ width: 1440, height: 900 });
  // Two rooms, whatever the other checks left
  const area = async (name) => (await ws({ type: 'config/area_registry/list' })).find((a) => a.name.toLowerCase() === name.toLowerCase())?.area_id || (await ws({ type: 'config/area_registry/create', name })).area_id;
  const kitchen = await area('Kitchen'), living = await area('Living room');
  // The room goes on the device: Home Assistant refuses one on an entity that has no name of its own
  const registry = await ws({ type: 'config/entity_registry/list' });
  const put = (id, area_id) => ws({ type: 'config/device_registry/update', device_id: registry.find((e) => e.entity_id === id).device_id, area_id });
  await put('light.kitchen_lights', kitchen); await put('light.ceiling_lights', living); await put('climate.hvac', living);
  const late = 'light.office_rgbw_lights';
  await put(late, null);
  const seen = async () => { await page.waitForTimeout(1200); return page.evaluate(`(() => { ${find}
    const els = all(document); const root = els.find((e) => e.localName === 'hui-root');
    const cards = els.filter((e) => /^glasshaus-.*-card$/.test(e.localName));
    return { tabs: [...(root?.shadowRoot.querySelectorAll('ha-tab-group-tab') || [])].filter((t) => getComputedStyle(t).display !== 'none' && !t.classList.contains('hide-tab')).length,
      tiles: cards.filter((c) => c.localName === 'glasshaus-tile-card').map((c) => c._config?.entity), rooms: cards.filter((c) => c.localName === 'glasshaus-room-card').map((c) => c._config?.name),
      graphs: cards.filter((c) => c.localName === 'glasshaus-graph-card').length, nav: cards.filter((c) => c.localName === 'glasshaus-nav-card').flatMap((c) => c._config.items.map((i) => i.name)), broken: els.filter((e) => e.localName === 'hui-error-card').length }; })()`); };
  const shoot = (name) => page.screenshot({ path: join(output, `automatic-${name}.jpg`), type: 'jpeg', quality: 85 });
  let url = '';
  await trial('Automatic dashboard: created from the panel in one tap', async () => {
    await page.goto(`${ha}/glasshaus?tab=dashboards`);
    await page.locator('glasshaus-panel .btn.main', { hasText: 'Create it' }).click({ timeout: 30000 });
    await page.waitForURL(/automatic-home/, { timeout: 15000 });
    url = new URL(page.url()).pathname.split('/')[1];
    const config = await ws({ type: 'lovelace/config', url_path: url });
    const s = await seen();
    await shoot('home');
    return [config.strategy?.type === 'custom:glasshaus' && !config.views && s.rooms.length >= 2 && !s.broken, `${JSON.stringify(config)}; rooms: ${s.rooms.join(', ')}; pages: ${s.nav.join(', ')}`];
  });
  await trial('Automatic dashboard: Rooms, Lights, Climate, Energy and a room', async () => {
    const out = [];
    let ok = true;
    for (const p of ['rooms', 'lights', 'climate', 'energy', 'kitchen']) {
      await page.goto(`${ha}/${url}/${p}`);
      await page.waitForFunction(`(() => { ${find} return all(document).some((e) => e.localName === 'glasshaus-header-card'); })()`, null, { timeout: 20000 });
      const s = await seen();
      await shoot(p);
      ok &&= !s.broken && (p === 'rooms' ? s.rooms.length >= 2 : p === 'energy' ? s.graphs > 0 : s.tiles.length > 0) && s.nav.length === 5;
      out.push(`${p}: ${s.rooms.length} rooms, ${s.tiles.length} tiles, ${s.graphs} graphs${s.broken ? `, ${s.broken} broken` : ''}`);
    }
    return [ok, out.join('; ')];
  });
  await trial('Automatic dashboard: a device given a room appears by itself, page left open', async () => {
    await page.goto(`${ha}/${url}/kitchen`);
    await page.waitForTimeout(2500);
    const before = (await seen()).tiles;
    await put(late, kitchen);
    let after = before;
    for (let i = 0; i < 12 && !after.includes(late); i++) after = (await seen()).tiles;
    return [!before.includes(late) && after.includes(late), `${late}: ${before.includes(late) ? 'already there' : 'not there'}, then ${after.includes(late) ? 'there' : 'missing'}`];
  });
  await trial('Automatic dashboard: pages, rooms and entities can be left out', async () => {
    await ws({ type: 'lovelace/config/save', url_path: url, config: { strategy: { type: 'custom:glasshaus', title: 'Our flat', pages: ['rooms', 'lights'], hidden_areas: [kitchen], hidden_entities: ['light.ceiling_lights'] } } });
    await page.goto(`${ha}/${url}/lights`);
    await page.waitForTimeout(2500);
    const s = await seen();
    return [s.nav.length === 3 && !s.tiles.includes('light.kitchen_lights') && !s.tiles.includes('light.ceiling_lights') && s.tiles.length > 0, `pages: ${s.nav.join(', ')}; ${s.tiles.length} lights`];
  });
  await trial('Rearrange: a scattered dashboard sorted by theme and lined up in one tap, then undone', async () => {
    const tile = (entity) => ({ type: 'custom:glasshaus-tile-card', entity });
    const before = { views: [{ title: 'Home', path: 'home', type: 'sections', max_columns: 4, sections: [
      { type: 'grid', column_span: 4, cards: [{ type: 'custom:glasshaus-header-card', title: 'Scattered' }] },
      { type: 'grid', column_span: 2, cards: [{ type: 'custom:glasshaus-weather-card', entity: 'weather.demo_weather_south' }] },
      { type: 'grid', column_span: 2, cards: [{ type: 'custom:glasshaus-calendar-card' }] },
      { type: 'grid', cards: [{ type: 'heading', heading: 'Lights' }, tile('light.kitchen_lights'), tile('light.ceiling_lights'), tile('light.bed_light')] }] }] };
    await ws({ type: 'lovelace/config/save', url_path: url, config: before });
    const kinds = (c) => JSON.stringify(c.views[0].sections.flatMap((s) => s.cards.filter((x) => x.type !== 'heading').map((x) => [x.type, x.entity])).sort());
    /* The space between two cards that should sit side by side (negative: one is under the other) */
    const width = async () => { await page.goto(`${ha}/${url}/home`); await page.waitForTimeout(2500); return page.evaluate(`(() => { ${find}
      const b = (n) => all(document).find((e) => e.localName === n)?.getBoundingClientRect(); const h = b('glasshaus-header-card'), w = b('glasshaus-weather-card'), c = b('glasshaus-calendar-card');
      return { header: Math.round(h.width), gap: Math.round(Math.max(c.left - w.right, w.left - c.right)) }; })()`); };
    const wide = await width();
    const press = async (what) => { await page.goto(`${ha}/glasshaus?tab=dashboards`); await page.locator(`glasshaus-panel [data-${what}="${url}"]`).click({ timeout: 30000 }); await page.waitForTimeout(1500); return ws({ type: 'lovelace/config', url_path: url }); };
    const after = await press('rearrange');
    const tidy = await width();
    /* Three lights: compact, on one row */
    const lights = after.views[0].sections.flatMap((s) => s.cards).filter((c) => c.type === 'custom:glasshaus-tile-card');
    const row = lights.length === 3 && lights.every((c) => c.height === 100 && c.grid_options?.columns === 4);
    await shoot('rearranged');
    const back = await press('undo');
    return [kinds(after) === kinds(before) && row && (wide.gap < 0 || wide.gap > 60) && tidy.gap >= 0 && tidy.gap <= 60 && tidy.header > wide.header * 2 && JSON.stringify(back) === JSON.stringify(before),
      `gap between two cards: ${wide.gap} px, then ${tidy.gap} px; header: ${wide.header} px, then ${tidy.header} px; three compact lights on a row: ${row}; undone: ${JSON.stringify(back) === JSON.stringify(before)}`];
  });
  for (const [kind, dashboard, rooms, tiles] of [['mushroom', mushroomDashboard, 2, 4], ['standard', standardDashboard, 0, 9]] as const) await trial(`${kind === 'mushroom' ? 'Mushroom dashboard' : 'Dashboard with Home Assistant\'s own cards'}: a Glasshaus copy in one tap, the original untouched`, async () => {
    const made = [];
    const create = async (path, title) => { made.push(path); await ws({ type: 'lovelace/dashboards/create', url_path: path, title, mode: 'storage', require_admin: false, show_in_sidebar: true }); };
    try {
      await create('my-house', 'My house');
      const before = dashboard('my-house');
      await ws({ type: 'lovelace/config/save', url_path: 'my-house', config: before });
      await page.goto(`${ha}/glasshaus?tab=dashboards`);
      await page.locator('glasshaus-panel [data-convert="my-house"]').click({ timeout: 30000 });
      await page.locator('glasshaus-panel [data-converted]').waitFor({ timeout: 15000 });
      made.push('my-house-glasshaus');
      await shoot(`${kind}-panel`);
      await page.locator('glasshaus-panel [data-open-converted]').click();
      await page.waitForURL(/my-house-glasshaus/, { timeout: 15000 });
      const s = await seen();
      await shoot(`${kind}-converted`);
      const same = JSON.stringify(await ws({ type: 'lovelace/config', url_path: 'my-house' })) === JSON.stringify(before);
      return [same && !s.broken && s.rooms.length === rooms && s.tiles.length >= tiles, `original untouched: ${same}; ${s.rooms.length} rooms, ${s.tiles.length} tiles, ${s.broken} broken cards on the first page`];
    } finally {
      const list = await ws({ type: 'lovelace/dashboards/list' });
      for (const d of list.filter((x) => made.includes(x.url_path))) await ws({ type: 'lovelace/dashboards/delete', dashboard_id: d.id });
    }
  });
  await trial('Automatic dashboard: its options in Home Assistant\'s editor', async () => {
    await ws({ type: 'lovelace/config/save', url_path: url, config: { strategy: { type: 'custom:glasshaus' } } });
    await page.goto(`${ha}/${url}/home?edit=1`);
    await page.waitForTimeout(2500);
    const has = await page.evaluate(`(async () => { const c = customElements.get('ll-strategy-dashboard-glasshaus'); const el = await c.getConfigElement(); el.hass = document.querySelector('home-assistant').hass;
      el.setConfig({ type: 'custom:glasshaus' }); document.querySelector('home-assistant').shadowRoot.append(el); await new Promise((r) => setTimeout(r, 1500)); ${find}
      const n = all(el).filter((e) => /^ha-selector-(text|select|area|entity)$/.test(e.localName)).length; el.remove(); return n; })()`);
    return [has >= 4, `${has} fields drawn`];
  });
  if (errors.length) results.push(['Automatic dashboard: no page error', false, errors[0]]);
  await page.close();
  if (url) await ws({ type: 'lovelace/dashboards/list' }).then((l) => l.find((d) => d.url_path === url)).then((d) => d && ws({ type: 'lovelace/dashboards/delete', dashboard_id: d.id }));
  return results;
}
