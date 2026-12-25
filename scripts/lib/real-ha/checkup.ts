// The house check-up in a real Home Assistant: the panel's Check-up tab on a low battery, a silent device and a device
// without a room, then the Alerts card that opens it. Each test returns [name, ok, detail]; screenshots go to the output folder.
import { join } from 'node:path';
import { realClockPage } from './clock.ts';
import type { RealHA } from './appliances.ts';

export async function testCheckup({ page: main, ws, ha, output, setState }: RealHA) {
  const results = [];
  const trial = async (name, fn) => { try { const [ok, detail] = await fn(); results.push([name, ok, detail]); } catch (e) { results.push([name, false, e.message.split('\n')[0]]); } };
  const url = 'glasshaus-checkup';
  const page = await realClockPage(main);
  /* Two hours ahead: what goes silent now has been so for long enough */
  await page.clock.install({ time: new Date(Date.now() + 2 * 3600e3) });
  const registry = await ws({ type: 'config/entity_registry/list' });
  const deviceOf = (id: string) => registry.find((e) => e.entity_id === id)?.device_id;
  const lamp = 'light.kitchen_lights', shutter = 'cover.hall_window';
  const areaOf = async (id: string) => (await ws({ type: 'config/device_registry/list' })).find((d) => d.id === deviceOf(id))?.area_id ?? null;
  const [before, kitchen] = [await areaOf(lamp), (await ws({ type: 'config/area_registry/list' })).find((a) => a.name === 'Kitchen')?.area_id
    || (await ws({ type: 'config/area_registry/create', name: 'Kitchen' })).area_id];
  await ws({ type: 'config/device_registry/update', device_id: deviceOf(lamp), area_id: null });
  const states = await ws({ type: 'get_states' });
  const mute = registry.filter((e) => e.device_id === deviceOf(shutter)).map((e) => states.find((s) => s.entity_id === e.entity_id)).filter(Boolean);
  await Promise.all([setState('sensor.shed_battery', 7, { friendly_name: 'Shed door', device_class: 'battery', unit_of_measurement: '%' }), ...mute.map((s) => setState(s.entity_id, 'unavailable', s.attributes))]);
  await ws({ type: 'lovelace/dashboards/create', url_path: url, title: 'Check-up', show_in_sidebar: false, require_admin: false, mode: 'storage' });
  await ws({ type: 'lovelace/config/save', url_path: url, config: { views: [{ title: 'Home', path: 'home', cards: [{ type: 'custom:glasshaus-alerts-card', max: 10 }] }] } });
  const box = (key: string) => page.locator(`glasshaus-checkup [data-list=${key}]`);
  const row = (key: string, text: string) => box(key).locator('.row', { hasText: text });
  const more = async (key: string) => { const b = box(key).locator('.foot .bt', { hasText: /^\+/ }); if (await b.count()) await b.click(); };
  const until = async (test: () => Promise<boolean>) => { for (let i = 0; i < 60; i++) { if (await test().catch(() => false)) return true; await page.waitForTimeout(250); } return false; };

  await trial('House check-up: the Alerts card tells it and opens the tab', async () => {
    await page.goto(`${ha}/${url}/home`);
    const alert = page.locator('glasshaus-alerts-card .al', { hasText: 'no longer answers' });
    await alert.waitFor({ timeout: 30000 });
    const said = (await alert.innerText()).replace(/\s+/g, ' ');
    await page.waitForTimeout(1500); // Home Assistant's loading screen fades
    await page.screenshot({ path: join(output, 'checkup-alerts.jpg'), type: 'jpeg', quality: 85 });
    await alert.click();
    await box('low').waitFor({ timeout: 30000 });
    return [/tab=checkup/.test(page.url()), `${said} → ${new URL(page.url()).pathname}${new URL(page.url()).search}`];
  });
  await trial('House check-up: a low battery, a silent device, a device without a room', async () => {
    await more('homeless');
    const found = [await row('low', 'Shed door').count(), await row('silent', 'Hall Window').count(), await row('homeless', 'Kitchen Lights').count()];
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: join(output, 'checkup-mobile.jpg'), type: 'jpeg', quality: 85 });
    await page.setViewportSize({ width: 1440, height: 1000 }); await page.waitForTimeout(500);
    await page.screenshot({ path: join(output, 'checkup-pc.jpg'), type: 'jpeg', quality: 85 });
    await page.setViewportSize({ width: 412, height: 860 });
    return [found.every((n) => n === 1), `battery ${found[0]}, silent ${found[1]}, no room ${found[2]}`];
  });
  await trial('House check-up: one tap gives the room, Undo takes it back', async () => {
    await row('homeless', 'Kitchen Lights').locator('.bt.main', { hasText: 'Kitchen' }).click();
    const given = await until(async () => await areaOf(lamp) === kitchen);
    await box('homeless').locator('.row.done .bt').click();
    const back = await until(async () => await areaOf(lamp) === null && await row('homeless', 'Kitchen Lights').locator('.bt.main').count() === 1);
    return [given && back, `room ${given ? 'given' : 'not given'}, ${back ? 'taken back' : 'not taken back'}`];
  });
  await trial('House check-up: a silent device ignored, then watched again', async () => {
    const saved = async () => (await ws({ type: 'frontend/get_system_data', key: 'glasshaus' })).value?.ignored || [];
    await row('silent', 'Hall Window').locator('.bt').click();
    const gone = await until(async () => await row('silent', 'Hall Window').count() === 0 && (await saved()).includes(deviceOf(shutter)));
    await page.locator('glasshaus-checkup .ignored .foot .bt').click();
    await page.locator('glasshaus-checkup .ignored .row .bt').click();
    const back = await until(async () => await row('silent', 'Hall Window').count() === 1 && !(await saved()).length);
    return [gone && back, `${gone ? 'ignored' : 'still there'}, ${back ? 'watched again' : 'not back'}`];
  });
  // Everything as it was, for the other checks
  await Promise.all([setState('sensor.shed_battery', 90, { friendly_name: 'Shed door', device_class: 'battery', unit_of_measurement: '%' }), ...mute.map((s) => setState(s.entity_id, s.state, s.attributes))]);
  await ws({ type: 'config/device_registry/update', device_id: deviceOf(lamp), area_id: before });
  await ws({ type: 'frontend/set_system_data', key: 'glasshaus', value: null });
  await page.context().close();
  await ws({ type: 'lovelace/dashboards/list' }).then((l) => l.find((d) => d.url_path === url)).then((d) => d && ws({ type: 'lovelace/dashboards/delete', dashboard_id: d.id }));
  return results;
}
