// The Air quality card and its alerts in a real Home Assistant: a study with a CO₂ sensor, a particle sensor, a window
// contact and a purifier. Each test returns [name, ok, detail]; a screenshot goes to the output folder.
import { join } from 'node:path';
import { realClockPage } from './clock.ts';
import type { RealHA } from './appliances.ts';

export async function testAir({ page: main, ws, ha, output, setState }: RealHA) {
  const results = [];
  const trial = async (name, fn) => { try { const [ok, detail] = await fn(); results.push([name, ok, detail]); } catch (e) { results.push([name, false, e.message.split('\n')[0]]); } };
  const url = 'glasshaus-air';
  const co2 = (v) => setState('sensor.study_co2', v, { friendly_name: 'Study CO2', device_class: 'carbon_dioxide', unit_of_measurement: 'ppm' });
  const pm = (v) => setState('sensor.study_pm25', v, { friendly_name: 'Study PM2.5', device_class: 'pm25', unit_of_measurement: 'µg/m³' });
  const opened = (v) => setState('binary_sensor.study_window', v, { friendly_name: 'Study window', device_class: 'window' });
  await Promise.all([co2(650), pm(5), opened('off')]);
  // The purifier can really be turned on: a switch of the house
  await ws({ type: 'input_boolean/create', name: 'Study purifier' });
  const purifier = 'input_boolean.study_purifier';
  await ws({ type: 'lovelace/dashboards/create', url_path: url, title: 'Air', show_in_sidebar: false, require_admin: false, mode: 'storage' });
  await ws({ type: 'lovelace/config/save', url_path: url, config: { views: [{ title: 'Home', path: 'home', cards: [{ type: 'custom:glasshaus-air-quality-card',
    rooms: [{ name: 'Study', sensors: ['sensor.study_co2', 'sensor.study_pm25'], windows: ['binary_sensor.study_window'], purifier }] }] }] } });
  const page = await realClockPage(main);
  // A second page, without the card: the notification shows there
  const other = await page.context().newPage();
  await other.setViewportSize({ width: 412, height: 860 });
  await Promise.all([page.goto(`${ha}/${url}/home`), other.goto(`${ha}/config/dashboard`)]);
  const card = page.locator('glasshaus-air-quality-card');
  const until = async (read: () => Promise<string>, test: (s: string) => boolean) => { let s = ''; for (let i = 0; i < 60; i++) { s = (await read().catch(() => '')).replace(/\s+/g, ' ').trim(); if (test(s)) return s; await page.waitForTimeout(250); } return s; };
  const text = () => card.locator('.card').innerText();
  const toasts = async () => (await other.locator('glasshaus-toasts .toast:not(.leaving)').allInnerTexts()).join(' | ');
  await trial('Air quality: good air asks for nothing', async () => { const s = await until(text, (x) => /650 ppm/.test(x)); return [/650 ppm/.test(s) && await card.locator('.todo').count() === 0, s]; });
  await other.waitForFunction(() => window.Glasshaus?.shell && (document.querySelector('home-assistant') as any)?.hass, null, { timeout: 30000 });
  await other.waitForTimeout(2500);
  await trial('Air quality: stale air, open the window', async () => {
    await co2(1320);
    const s = await until(text, (x) => /Open the window/.test(x));
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(output, 'air-quality.jpg'), type: 'jpeg', quality: 85 });
    return [/Open the window/.test(s) && /1,320 ppm/.test(s), s];
  });
  await trial('Air quality: the notification, only where the card is not', async () => {
    const s = await until(toasts, (x) => /open the window/.test(x));
    return [/Study CO2: open the window/.test(s) && await page.locator('glasshaus-toasts .toast').count() === 0, s];
  });
  await trial('Air quality: window open, the advice follows', async () => { await opened('on'); const s = await until(text, (x) => /air is clearing/.test(x)); return [/air is clearing/.test(s), s]; });
  await trial('Air quality: particles, the button turns the purifier on', async () => {
    await Promise.all([co2(650), opened('off'), pm(60)]);
    await until(text, (x) => /Turn on the air purifier/.test(x));
    await card.locator('.act').click();
    const s = await until(text, (x) => /purifier is cleaning/.test(x));
    return [/purifier is cleaning/.test(s) && (await ws({ type: 'get_states' })).find((x) => x.entity_id === purifier)?.state === 'on', s];
  });
  // Everything as it was, for the other checks
  await Promise.all([co2(650), pm(5)]);
  await page.context().close();
  await ws({ type: 'input_boolean/delete', input_boolean_id: 'study_purifier' }).catch(() => {});
  await ws({ type: 'lovelace/dashboards/list' }).then((l) => l.find((d) => d.url_path === url)).then((d) => d && ws({ type: 'lovelace/dashboards/delete', dashboard_id: d.id }));
  return results;
}
