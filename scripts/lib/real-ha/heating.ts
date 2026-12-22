// The heating card on real thermostats: the demo integration has one with presets (ecobee), one without (heat pump) and
// an air conditioner that is cooling. Each test returns [name, ok, detail]; a screenshot goes to the output folder.
import { realClockPage } from './clock.ts';
import { join } from 'node:path';
import type { RealHA } from './appliances.ts';

const IDS = ['climate.ecobee', 'climate.heatpump', 'climate.hvac'];

export async function testHeating({ page: main, ws, ha, output }: RealHA) {
  const results = [];
  const trial = async (name, fn) => { try { const [ok, detail] = await fn(); results.push([name, ok, detail]); } catch (e) { results.push([name, false, e.message.split('\n')[0]]); } };
  const url = 'glasshaus-heating';
  const page = await realClockPage(main);
  await page.setViewportSize({ width: 412, height: 860 });
  const read = async () => { const all = await ws({ type: 'get_states' }); return Object.fromEntries(IDS.map((id) => [id, all.find((s) => s.entity_id === id)])); };
  const call = (service, entity_id, data = {}) => ws({ type: 'call_service', domain: 'climate', service, service_data: { entity_id, ...data } });
  const until = async (test) => { let s = await read(); for (let i = 0; i < 40 && !test(s); i++) { await page.waitForTimeout(250); s = await read(); } return s; };
  const say = (s) => IDS.map((id) => `${id.slice(8)} ${s[id].state} ${s[id].attributes.temperature ?? `${s[id].attributes.target_temp_low}–${s[id].attributes.target_temp_high}`}${s[id].attributes.preset_mode ? ` ${s[id].attributes.preset_mode}` : ''}`).join(', ');
  const before = await read();
  await ws({ type: 'lovelace/dashboards/create', url_path: url, title: 'Heating', show_in_sidebar: false, require_admin: false, mode: 'storage' });
  await ws({ type: 'lovelace/config/save', url_path: url, config: { views: [{ title: 'Home', path: 'home', cards: [{ type: 'custom:glasshaus-heating-card', thermostats: IDS, eco: 19 }] }] } });
  await page.goto(`${ha}/${url}/home`);
  const card = page.locator('glasshaus-heating-card');
  await trial('Heating: Eco for every thermostat, by preset or by temperature', async () => {
    await card.locator('.mode[data-mode=eco]').click({ timeout: 20000 });
    const s = await until((x) => x['climate.ecobee'].attributes.preset_mode === 'eco' && x['climate.heatpump'].attributes.temperature === 19);
    await page.waitForTimeout(500);
    await page.screenshot({ path: join(output, 'heating.jpg'), type: 'jpeg', quality: 85 });
    const cooling = s['climate.hvac'].state === before['climate.hvac'].state && s['climate.hvac'].attributes.temperature === before['climate.hvac'].attributes.temperature;
    return [s['climate.ecobee'].attributes.preset_mode === 'eco' && s['climate.heatpump'].attributes.temperature === 19 && cooling, say(s)];
  });
  await trial('Heating: two quick taps on + for one room', async () => {
    const step = before['climate.heatpump'].attributes.target_temp_step || 0.5;
    const plus = card.locator('.row').nth(1).locator('.rb').last();
    await plus.click(); await plus.click();
    const s = await until((x) => x['climate.heatpump'].attributes.temperature === 19 + 2 * step);
    return [s['climate.heatpump'].attributes.temperature === 19 + 2 * step, say(s)];
  });
  await trial('Heating: everything off, then back on as it was', async () => {
    await card.locator('.all').click();
    const off = await until((x) => IDS.every((id) => x[id].state === 'off'));
    await page.waitForTimeout(500);
    await card.locator('.all').click();
    const on = await until((x) => IDS.every((id) => x[id].state === before[id].state));
    return [IDS.every((id) => off[id].state === 'off' && on[id].state === before[id].state), `${say(off)}; then ${say(on)}`];
  });
  // Everything as it was, for the other checks
  for (const id of IDS) {
    const a = before[id].attributes;
    if (a.preset_mode) await call('set_preset_mode', id, { preset_mode: a.preset_mode }).catch(() => {});
    await call('set_temperature', id, a.temperature != null ? { temperature: a.temperature } : { target_temp_low: a.target_temp_low, target_temp_high: a.target_temp_high }).catch(() => {});
  }
  await page.context().close();
  await ws({ type: 'lovelace/dashboards/list' }).then((l) => l.find((d) => d.url_path === url)).then((d) => d && ws({ type: 'lovelace/dashboards/delete', dashboard_id: d.id }));
  return results;
}
