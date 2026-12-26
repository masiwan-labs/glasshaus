// The floor plan card on real areas and floors: the plan by itself, a room's controls, its lights by a long press and their undo,
// then a wall moved in Home Assistant's own card editor and saved. Each test returns [name, ok, detail]; screenshots go to the output folder.
import { realClockPage } from './clock.ts';
import { join } from 'node:path';
import type { RealHA } from './appliances.ts';

const LAMP = 'light.kitchen_lights';
const SEARCH = `const search = (r, name) => { for (const e of r.querySelectorAll('*')) { if (e.localName === name) return e; if (e.shadowRoot) { const t = search(e.shadowRoot, name); if (t) return t; } } return null; };`;

export async function testFloorPlan({ page: main, ws, ha, output }: RealHA) {
  const results = [];
  const trial = async (name, fn) => { try { const [ok, detail] = await fn(); results.push([name, ok, detail]); } catch (e) { results.push([name, false, e.message.split('\n')[0]]); } };
  const url = 'glasshaus-floor-plan';
  const page = await realClockPage(main);
  await page.setViewportSize({ width: 1280, height: 900 });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const shoot = (name: string) => page.screenshot({ path: join(output, `${name}.jpg`), type: 'jpeg', quality: 85 });
  const state = async (id) => (await ws({ type: 'get_states' })).find((s) => s.entity_id === id);
  const until = async (id, wanted) => { let s = await state(id); for (let i = 0; i < 80 && s?.state !== wanted; i++) { await page.waitForTimeout(250); s = await state(id); } return s?.state; };
  /* Three rooms with their devices (another test may have emptied them) on two floors, taken back at the end */
  const ROOMS = { living: ['Living room', 'light.living_room_rgbww_lights', 'media_player.living_room', 'climate.hvac'], kitchen: ['Kitchen', LAMP, 'cover.kitchen_window', 'media_player.kitchen'], bedroom: ['Bedroom', 'light.bed_light', 'cover.bedroom_curtains'] };
  const areas: { area_id: string; name: string }[] = [], known = await ws({ type: 'config/area_registry/list' }), registry = await ws({ type: 'config/entity_registry/list' });
  for (const [name, ...ids] of Object.values(ROOMS)) {
    const area = known.find((a) => a.name.toLowerCase() === name.toLowerCase()) || await ws({ type: 'config/area_registry/create', name });
    areas.push(area);
    /* An entity that bears its device's name takes its device's area */
    for (const id of ids) {
      const entry = registry.find((e) => e.entity_id === id), device_id = entry?.device_id;
      if (entry) await ws(device_id ? { type: 'config/device_registry/update', device_id, area_id: area.area_id } : { type: 'config/entity_registry/update', entity_id: id, area_id: area.area_id });
    }
  }
  const [living, kitchen, bedroom] = areas;
  const ground = await ws({ type: 'config/floor_registry/create', name: 'Ground floor', level: 0 }), upstairs = await ws({ type: 'config/floor_registry/create', name: 'Upstairs', level: 1 });
  for (const a of areas) await ws({ type: 'config/area_registry/update', area_id: a.area_id, floor_id: a === bedroom ? upstairs.floor_id : ground.floor_id });
  await ws({ type: 'call_service', domain: 'light', service: 'turn_on', service_data: { entity_id: LAMP, brightness: 200 } });
  await ws({ type: 'lovelace/dashboards/create', url_path: url, title: 'Plan', show_in_sidebar: false, require_admin: false, mode: 'storage' });
  await ws({ type: 'lovelace/config/save', url_path: url, config: { views: [{ title: 'Home', path: 'home', type: 'sections', sections: [{ type: 'grid', cards: [{ type: 'custom:glasshaus-floor-plan-card', title: 'My home' }] }] }] } });
  await page.goto(`${ha}/${url}/home`);
  const card = page.locator('glasshaus-floor-plan-card').first();
  /* Where a room (or a point of it, from 0 to 1) is on the screen */
  const spot = (tag: string, name: string, u = 0.5, v = 0.5): Promise<{ x: number; y: number }> => page.evaluate(`(() => { ${SEARCH} const el = search(document, '${tag}'), s = el._stage, r = el._plan.rooms.find((q) => q.name === '${name}');
    const [x, y] = s.views[0].at(r.x + r.w * ${u}, r.y + r.h * ${v}), b = s.svg.getBoundingClientRect(); return { x: b.x + x * b.width / s.width, y: b.y + y * b.height / s.height }; })()`);

  await trial('Floor plan: the areas and floors make the plan by themselves', async () => {
    await card.locator('svg.plan text').first().waitFor({ timeout: 30000 });
    await page.waitForTimeout(1000);
    const text = (await card.locator('.keys button').allTextContents()).join(' | '), floors = await card.locator('.floors button').allTextContents();
    await shoot('floor-plan');
    return [text.includes(living.name) && /kitchen[^|]*lights? on/i.test(text) && !text.includes(bedroom.name) && floors.includes('Upstairs'), `${text}; floors: ${floors.join(', ')}`];
  });
  await trial('Floor plan: a tap opens the room\'s controls, a long press turns its lights off, "Undo" gives them back', async () => {
    const at = await spot('glasshaus-floor-plan-card', kitchen.name);
    await page.mouse.click(at.x, at.y);
    await card.locator('.pane glasshaus-tile-card').first().waitFor({ timeout: 5000 });
    const tiles = await card.locator('.pane glasshaus-tile-card').count();
    await page.waitForTimeout(600);
    await shoot('floor-plan-room');
    const now = await spot('glasshaus-floor-plan-card', kitchen.name);
    await page.mouse.move(now.x, now.y); await page.mouse.down(); await page.waitForTimeout(700); await page.mouse.up();
    const off = await until(LAMP, 'off');
    await card.locator('.say button').click();
    const on = await until(LAMP, 'on'), brightness = (await state(LAMP))?.attributes.brightness;
    return [tiles >= 2 && off === 'off' && on === 'on' && brightness === 200, `${tiles} controls; held: ${off}; undone: ${on}, brightness ${brightness}`];
  });
  await trial('Floor plan: a wall moved in Home Assistant\'s card editor is saved', async () => {
    await page.goto(`${ha}/${url}/home?edit=1`);
    await page.locator('hui-card-edit-mode').first().waitFor({ timeout: 20000 });
    await page.waitForTimeout(1500);
    await page.locator('hui-card-edit-mode .control-overlay').first().dispatchEvent('click');
    const editor = page.locator('hui-dialog-edit-card glasshaus-floor-plan-editor');
    await editor.locator('svg.plan text').first().waitFor({ timeout: 15000 });
    await page.waitForTimeout(1500);
    const middle = await spot('glasshaus-floor-plan-editor', living.name, 0.5, 0.8);
    await page.mouse.click(middle.x, middle.y);
    await editor.locator('ha-form').first().waitFor({ timeout: 5000 });
    await page.waitForTimeout(500);
    const depth = () => page.evaluate(`(() => { ${SEARCH} return search(document, 'glasshaus-floor-plan-editor')._plan.rooms.find((r) => r.name === '${living.name}').h; })()`);
    const before = await depth();
    const from = await spot('glasshaus-floor-plan-editor', living.name, 0.5, 1), to = await spot('glasshaus-floor-plan-editor', living.name, 0.5, 1.3);
    await page.mouse.move(from.x, from.y); await page.mouse.down(); await page.mouse.move(to.x, (from.y + to.y) / 2, { steps: 4 }); await page.mouse.move(to.x, to.y, { steps: 4 }); await page.mouse.up();
    await page.waitForTimeout(800);
    await shoot('floor-plan-editor');
    const after = await depth();
    await page.locator('hui-dialog-edit-card ha-button').filter({ hasText: /^\s*Save\s*$/ }).last().click();
    let saved: any;
    for (let i = 0; i < 40 && !saved?.rooms; i++) { await page.waitForTimeout(250); [saved] = (await ws({ type: 'lovelace/config', url_path: url })).views[0].sections[0].cards; }
    const room = saved?.rooms?.find((r) => r.area === living.area_id);
    return [Number(after) > Number(before) && room?.h === after, `wall: ${before} → ${after}; saved: ${JSON.stringify(saved?.rooms)?.slice(0, 200)}`];
  });
  if (errors.length) results.push(['Floor plan: no page error', false, errors[0]]);
  for (const a of areas) await ws({ type: 'config/area_registry/update', area_id: a.area_id, floor_id: null });
  for (const f of [ground, upstairs]) await ws({ type: 'config/floor_registry/delete', floor_id: f.floor_id });
  await page.close();
  await ws({ type: 'lovelace/dashboards/list' }).then((l) => l.find((d) => d.url_path === url)).then((d) => d && ws({ type: 'lovelace/dashboards/delete', dashboard_id: d.id }));
  return results;
}
