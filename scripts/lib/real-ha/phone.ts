// The alerts on the phone in a real Home Assistant: a made-up phone is registered as the Companion app does, with its own
// push server; the panel turns the alerts on, then a leak is sent with no page open. The timed rules (phone_times.py) run
// in Home Assistant's image, on short delays. Each test returns [name, ok, detail].
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { realClockPage } from './clock.ts';
import type { RealHA } from './appliances.ts';

const ROOT = new URL('../../../', import.meta.url).pathname;
/** Starts at once, beside the other checks: it has its own Home Assistant */
export const phoneTimes = (image: string): Promise<[string, boolean, string][]> => new Promise((ok) => {
  const run = spawn('docker', ['run', '--rm', '-v', `${ROOT}:/repo:ro`, '--entrypoint', 'python3', image, '/repo/scripts/lib/real-ha/phone_times.py', '/repo']);
  let out = '', err = '';
  run.stdout.on('data', (d) => { out += d; }); run.stderr.on('data', (d) => { err += d; });
  run.on('error', (e) => ok([['Phone: timed rules', false, e.message]]));
  run.on('close', (code) => {
    const lines = out.split('\n').filter((l) => l.startsWith('["Phone')).map((l) => JSON.parse(l));
    ok([...lines, ...(code || !lines.length ? [['Phone: timed rules', false, err.trim().split('\n').pop() || `exit ${code}`] as [string, boolean, string]] : [])]);
  });
});

export async function testPhone({ page: main, ws, ha, output, setState, headers }: RealHA & { headers: Record<string, string> }) {
  const results = [];
  const trial = async (name, fn) => { try { const [ok, detail] = await fn(); results.push([name, ok, detail]); } catch (e) { results.push([name, false, e.message.split('\n')[0]]); } };
  const got: any[] = [];
  const push = createServer((req, res) => {
    let body = ''; req.on('data', (d) => { body += d; });
    req.on('end', () => { got.push(JSON.parse(body)); res.writeHead(201, { 'content-type': 'application/json' }).end('{}'); });
  });
  await new Promise<void>((ok) => { push.listen(0, '127.0.0.1', ok); });
  const until = async (test: () => boolean) => { for (let i = 0; i < 40 && !test(); i++) await main.waitForTimeout(250); return test(); };
  const page = await realClockPage(main);
  await page.setViewportSize({ width: 412, height: 860 });
  const card = page.locator('glasshaus-panel .phone');
  const text = async () => (await card.innerText()).replace(/\s+/g, ' ');
  const leak = { friendly_name: 'Under the sink', device_class: 'moisture' };
  await setState('binary_sensor.sink_leak', 'off', leak);

  await trial('Alerts on the phone: without a phone, the panel says how to add one', async () => {
    await page.goto(`${ha}/glasshaus?tab=personal`);
    await card.waitFor({ timeout: 30000 });
    const s = await text();
    return [/No phone found/.test(s) && await card.getByRole('switch').isDisabled(), s];
  });
  const r = await fetch(`${ha}/api/mobile_app/registrations`, { method: 'POST', headers, body: JSON.stringify({ app_id: 'test', app_name: 'Test', app_version: '1', device_id: 'glasshaus-test', device_name: 'My phone',
    manufacturer: 'Test', model: 'Test', os_name: 'Android', os_version: '16', supports_encryption: false, app_data: { push_token: 'x', push_url: `http://127.0.0.1:${(push.address() as any).port}/` } }) });
  await main.waitForTimeout(1500);
  await trial('Alerts on the phone: turned on in the panel, a test arrives', async () => {
    await page.reload();
    await card.waitFor({ timeout: 30000 });
    await card.getByRole('switch').first().click();
    await card.getByRole('switch').nth(5).waitFor({ timeout: 5000 });
    await card.getByRole('button', { name: 'Send a test' }).click();
    const arrived = await until(() => got.length > 0);
    await card.scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(output, 'phone-alerts.jpg'), type: 'jpeg', quality: 85 });
    const on = await card.locator('[role=switch][aria-checked=true]').count();
    return [r.status === 201 && arrived && got[0].title === 'It works' && on === 5, `phone registered: ${r.status}; ${on} switches on; received: ${got.map((x) => x.title).join(', ') || 'nothing'}`];
  });
  await trial('Alerts on the phone: told of every machine, the bell leaves its card', async () => {
    const all = (parts) => ws({ type: 'glasshaus/phone/set', parts });
    const offered = () => page.evaluate(() => new Promise((ok) => { (document.querySelector('home-assistant') as any).hass.connection.subscribeMessage((m) => ok(!m.all), { type: 'glasshaus/reminders/subscribe' }); }));
    const on = await offered(); await all({ appliances: false }); const off = await offered(); await all({ appliances: true });
    return [on === false && off === true, `offered: ${on} with the machines on, ${off} without`];
  });
  await trial('Alerts on the phone: a leak, with no page of this person needed', async () => {
    await page.goto('about:blank');
    got.length = 0;
    await setState('binary_sensor.sink_leak', 'on', leak);
    await until(() => got.length > 0);
    await main.waitForTimeout(1000);
    const x = got[0] || {};
    return [got.length === 1 && x.title === 'Water leak detected' && x.message === 'Under the sink' && x.data?.channel === 'alarm_stream' && x.data?.push?.['interruption-level'] === 'critical', JSON.stringify(got)];
  });
  await ws({ type: 'glasshaus/phone/set', parts: null });
  await setState('binary_sensor.sink_leak', 'off', leak);
  for (const e of await ws({ type: 'config_entries/get', domain: 'mobile_app' })) await fetch(`${ha}/api/config/config_entries/entry/${e.entry_id}`, { method: 'DELETE', headers });
  await page.context().close();
  push.close();
  return results;
}
