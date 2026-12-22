// The Robot vacuum card in a real Home Assistant, with the robot of its "demo" integration: its rooms linked to areas in
// its settings show up by themselves, and a tap cleans one. A second robot, made of template helpers on one device, has the rest:
// map, progress, care, suction. Each test returns [name, ok, detail].
import { realClockPage } from './clock.ts';
import { join } from 'node:path';
import type { RealHA } from './appliances.ts';

export async function testVacuum({ page: main, ws, ha, output }: RealHA) {
  const results = [];
  const trial = async (name, fn) => { try { const [ok, detail] = await fn(); results.push([name, ok, detail]); } catch (e) { results.push([name, false, e.message.split('\n')[0]]); } };
  const url = 'glasshaus-vacuum';
  const robot = (await ws({ type: 'config/entity_registry/list' })).find((e) => e.platform === 'demo' && e.unique_id === 'vacuum_1')?.entity_id;
  if (!robot) return [['Robot vacuum of the demo integration', false, 'not found']];
  const page = await realClockPage(main);
  // The areas of this check, on top of those of the house
  const areas: { area_id: string; name: string }[] = [];
  for (const name of ['Vacuum lounge', 'Vacuum kitchen']) areas.push(await ws({ type: 'config/area_registry/create', name }));
  const link = (area_mapping) => ws({ type: 'config/entity_registry/update', entity_id: robot, options_domain: 'vacuum', options: { area_mapping } });
  await ws({ type: 'lovelace/dashboards/create', url_path: url, title: 'Vacuum', show_in_sidebar: false, require_admin: false, mode: 'storage' });
  await ws({ type: 'lovelace/config/save', url_path: url, config: { views: [{ title: 'Home', path: 'home', cards: [{ type: 'custom:glasshaus-vacuum-card', entity: robot }] }] } });
  await page.goto(`${ha}/${url}/home`);
  const card = page.locator('glasshaus-vacuum-card');
  const until = async (test: (s: string) => boolean) => { let s = ''; for (let i = 0; i < 40; i++) { s = await card.locator('.card').innerText().then((x) => x.replace(/\s+/g, ' '), () => ''); if (test(s)) return s; await page.waitForTimeout(250); } return s; };
  const state = async () => (await ws({ type: 'get_states' })).find((s) => s.entity_id === robot).state;
  await trial('Robot vacuum: the way to link its rooms is shown while none is', async () => { const s = await until((x) => /link the robot/.test(x)); return [/Docked/.test(s) && /link the robot/.test(s), s]; });
  await trial('Robot vacuum: rooms linked in its settings show up by themselves', async () => {
    await link({ [areas[0].area_id]: ['living_room'], [areas[1].area_id]: ['kitchen'] });
    const s = await until((x) => /Vacuum kitchen/.test(x));
    return [/Vacuum lounge/.test(s) && /Vacuum kitchen/.test(s) && !/link the robot/.test(s), s];
  });
  await trial('Robot vacuum: a tap on a room cleans it', async () => {
    await card.locator('.rm', { hasText: 'Vacuum kitchen' }).click();
    const s = await until((x) => /Cleaning · Vacuum kitchen/.test(x));
    await page.waitForTimeout(500);
    await page.screenshot({ path: join(output, 'vacuum.jpg'), type: 'jpeg', quality: 85 });
    return [/Cleaning · Vacuum kitchen/.test(s) && await card.locator('.rm.on').count() === 1 && await state() === 'cleaning', s];
  });
  await trial('Robot vacuum: back to its dock', async () => {
    await card.locator('.rb[aria-label="Return to dock"]').click();
    const s = await until((x) => /Returning to dock/.test(x));
    return [/Returning to dock/.test(s) && await card.locator('.rm.on').count() === 0, s];
  });
  await trial('Robot vacuum: several rooms cleaned together', async () => {
    await card.locator('.link').click();
    for (const name of ['Vacuum lounge', 'Vacuum kitchen']) await card.locator('.rm', { hasText: name }).click();
    await card.locator('.go', { hasText: 'Clean 2 rooms' }).click();
    const s = await until((x) => /Cleaning · Vacuum lounge, Vacuum kitchen/.test(x));
    return [/Cleaning · Vacuum lounge, Vacuum kitchen/.test(s) && await card.locator('.rm.on').count() === 2, s];
  });
  await testExtras({ page, ws, ha, output, url, trial });
  await page.context().close();
  await ws({ type: 'call_service', domain: 'vacuum', service: 'return_to_base', target: { entity_id: robot } }).catch(() => {});
  await link({});
  for (const a of areas) await ws({ type: 'config/area_registry/delete', area_id: a.area_id });
  await ws({ type: 'lovelace/dashboards/list' }).then((l) => l.find((d) => d.url_path === url)).then((d) => d && ws({ type: 'lovelace/dashboards/delete', dashboard_id: d.id }));
  return results;
}

/* Map, run, care and settings: the demo robot has none, so a robot is made with template helpers, all on one device */
async function testExtras({ page, ws, ha, output, url, trial }) {
  const token = await page.evaluate(() => JSON.parse(localStorage.getItem('hassTokens')!).access_token);
  const rest = async (method: string, path: string, body?: unknown) => {
    const r = await fetch(`${ha}/api/config/config_entries/${path}`, { method, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const answer = await r.json();
    if (!r.ok || answer.errors && Object.keys(answer.errors).length) throw new Error(`${path}: ${JSON.stringify(answer).slice(0, 300)}`);
    return answer;
  };
  const made: string[] = [];
  const device_id = (await ws({ type: 'config/device_registry/list' }))[0]?.id;
  const helper = async (kind: string, data: Record<string, unknown>) => {
    const { flow_id } = await rest('POST', 'flow', { handler: 'template' });
    await rest('POST', `flow/${flow_id}`, { next_step_id: kind });
    const { result } = await rest('POST', `flow/${flow_id}`, { ...data, device_id, additional_options: {} });
    made.push(result.entry_id);
  };
  const nothing = [{ delay: 0 }];
  await trial('Robot vacuum: a second robot, with its sensors on one device', async () => {
    await helper('vacuum', { name: 'Dusty', state: 'cleaning', start: nothing, pause: nothing, fan_speed: 'quiet', fan_speeds: ['quiet', 'turbo'], set_fan_speed: nothing });
    await helper('sensor', { name: 'Dusty cleaning area', state: '18.4', unit_of_measurement: 'm²' });
    await helper('sensor', { name: 'Dusty cleaning time', state: '24', device_class: 'duration', unit_of_measurement: 'min' });
    await helper('sensor', { name: 'Dusty cleaning progress', state: '62', unit_of_measurement: '%' });
    await helper('sensor', { name: 'Dusty filter time left', state: '-2', device_class: 'duration', unit_of_measurement: 'h' });
    await helper('sensor', { name: 'Dusty main brush time left', state: '120', device_class: 'duration', unit_of_measurement: 'h' });
    await helper('binary_sensor', { name: 'Dusty dirty box full', state: '{{ true }}' });
    await helper('image', { name: 'Dusty map', url: 'http://127.0.0.1:8123/static/icons/favicon-192x192.png', verify_ssl: false });
    return [!!device_id, `${made.length} helpers`];
  });
  /* Home Assistant puts the device's name in front of the ids */
  const robot = (await ws({ type: 'config/entity_registry/list' })).find((e) => e.config_entry_id === made[0])?.entity_id;
  await ws({ type: 'lovelace/config/save', url_path: url, config: { views: [{ title: 'Home', path: 'home', cards: [{ type: 'custom:glasshaus-vacuum-card', entity: robot }] }] } });
  await page.goto(`${ha}/${url}/home`);
  const card = page.locator('glasshaus-vacuum-card');
  const until = async (where, test: (s: string) => boolean) => { let s = ''; for (let i = 0; i < 40; i++) { s = await where.innerText().then((x) => x.replace(/\s+/g, ' '), () => ''); if (test(s)) return s; await page.waitForTimeout(250); } return s; };
  await trial('Robot vacuum: surface, time and progress of the run, care due', async () => {
    const s = await until(card.locator('.card'), (x) => /18 m² · 24 min/.test(x) && /Filter to replace/.test(x));
    return [/18 m² · 24 min/.test(s) && /Dirty water tank full/.test(s) && /Filter to replace/.test(s) && !/brush/.test(s) && await card.locator('.bar').getAttribute('aria-valuenow') === '62', s];
  });
  await trial('Robot vacuum: its map unfolds in the card', async () => {
    const before = await card.locator('.map').count();
    await card.locator('[aria-expanded="false"]').click();
    const img = card.locator('.map img');
    await img.waitFor({ timeout: 10e3 });
    let width = 0;
    for (let i = 0; i < 40 && !width; i++) { width = await img.evaluate((x: HTMLImageElement) => x.naturalWidth); await page.waitForTimeout(250); }
    await page.screenshot({ path: join(output, 'vacuum-map.jpg'), type: 'jpeg', quality: 85 });
    return [before === 0 && width === 192, `${width} px`];
  });
  await trial('Robot vacuum: suction and wear in its details panel', async () => {
    await card.locator('.who').click();
    const s = await until(page.locator('glasshaus-popup .sheet'), (x) => /Suction/.test(x));
    await page.waitForTimeout(500);
    await page.screenshot({ path: join(output, 'vacuum-details.jpg'), type: 'jpeg', quality: 85 });
    return [/Suction Quiet Turbo/i.test(s) && /Filter Due/.test(s) && /Main brush 120 h left/.test(s), s];
  });
  for (const id of made) await rest('DELETE', `entry/${id}`).catch(() => {});
}
