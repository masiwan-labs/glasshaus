// Appliances in a real Home Assistant: found by themselves, followed on a simple smart plug, and "Notify me when it's
// done" kept and sent by the integration. Each test returns [name, ok, detail]; a screenshot goes to the output folder.
import { realClockPage } from './clock.ts';
import { join } from 'node:path';

export interface RealHA { page: any; ws: (message: Record<string, any>) => Promise<any>; ha: string; output: string; setState: (id: string, state: string | number, attributes?: Record<string, any>) => Promise<unknown> }
const POWER = { friendly_name: 'Washing machine power', device_class: 'power', unit_of_measurement: 'W', state_class: 'measurement' };

export async function testAppliances({ page: main, ws, ha, output, setState }: RealHA) {
  const results = [];
  const trial = async (name, fn) => { try { const [ok, detail] = await fn(); results.push([name, ok, detail]); } catch (e) { results.push([name, false, e.message.split('\n')[0]]); } };
  const url = 'glasshaus-appliances';
  // Its own page, on the real clock (the other checks run on a frozen one)
  const page = await realClockPage(main);
  await page.setViewportSize({ width: 412, height: 860 });
  await setState('sensor.washing_machine_power', 1850, POWER);
  await setState('sensor.dishwasher_operation_state', 'run', { friendly_name: 'Dishwasher operation state', device_class: 'enum' });
  await setState('sensor.dishwasher_program_finish_time', new Date(Date.now() + 42 * 60e3).toISOString(), { friendly_name: 'Dishwasher finish time', device_class: 'timestamp' });
  await ws({ type: 'lovelace/dashboards/create', url_path: url, title: 'Appliances', show_in_sidebar: false, require_admin: false, mode: 'storage' });
  await ws({ type: 'lovelace/config/save', url_path: url, config: { views: [{ title: 'Home', path: 'home', cards: [{ type: 'custom:glasshaus-appliances-card' }] }] } });
  await page.goto(`${ha}/${url}/home`);
  const card = page.locator('glasshaus-appliances-card');
  const text = async () => (await card.locator('.card').innerText()).replace(/\s+/g, ' ');
  const until = async (test: (s: string) => boolean) => { let s = ''; for (let i = 0; i < 40; i++) { s = await text().catch(() => ''); if (test(s)) return s; await page.waitForTimeout(250); } return s; };
  await trial('Appliances found by themselves (plug and connected)', async () => {
    const s = await until((x) => /Washing machine/.test(x) && /4[12] min left/.test(x) && /2 running/.test(x));
    await page.waitForTimeout(500);
    await page.screenshot({ path: join(output, 'appliances.jpg'), type: 'jpeg', quality: 85 });
    return [/Washing machine Running/.test(s) && /Dishwasher 4[12] min left/.test(s) && /2 running/.test(s), s];
  });
  const notifications = () => page.evaluate(() => new Promise((ok) => {
    const c = (document.querySelector('home-assistant') as any).hass.connection;
    c.subscribeMessage((e) => ok(Object.values(e.notifications || {}).map((n: any) => `${n.title}: ${n.message}`)), { type: 'persistent_notification/subscribe' });
    setTimeout(() => ok([]), 4000);
  })) as Promise<string[]>;
  await trial('"Notify me when it\'s done": sent once when the appliance finishes', async () => {
    await card.locator('.row', { hasText: 'Dishwasher' }).locator('.bell').click();
    await page.waitForTimeout(800);
    const asked = await card.locator('.bell.on').count();
    await setState('sensor.dishwasher_operation_state', 'finished', { friendly_name: 'Dishwasher operation state', device_class: 'enum' });
    const s = await until((x) => /Dishwasher Done/.test(x));
    await page.waitForTimeout(500);
    const list = (await notifications()).filter((n) => /Dishwasher/.test(n));
    return [asked === 1 && /Dishwasher Done/.test(s) && list.length === 1, `bell ${asked ? 'on' : 'off'}, ${s.match(/Dishwasher Done[^W]*/)?.[0] || s}; notification: ${list.join(', ') || 'none'}`];
  });
  await trial('Smart plug: finished once its power stayed low', async () => {
    await page.evaluate(() => (document.querySelector('home-assistant') as any).hass.callWS({ type: 'glasshaus/reminders/set', entity_id: 'sensor.washing_machine_power', on: true, title: 'Washing machine', message: 'Washing machine: it\'s done.', threshold: 5, off_minutes: 0.02 }));
    await setState('sensor.washing_machine_power', 3, POWER);
    await page.waitForTimeout(2500);
    const list = (await notifications()).filter((n) => /Washing machine/.test(n));
    return [list.length === 1, list.join(', ') || 'no notification'];
  });
  await page.context().close();
  await ws({ type: 'lovelace/dashboards/list' }).then((l) => l.find((d) => d.url_path === url)).then((d) => d && ws({ type: 'lovelace/dashboards/delete', dashboard_id: d.id }));
  for (const id of ['sensor.washing_machine_power', 'sensor.dishwasher_operation_state', 'sensor.dishwasher_program_finish_time']) await setState(id, 'unavailable', { friendly_name: 'Removed' }).catch(() => {});
  return results;
}
