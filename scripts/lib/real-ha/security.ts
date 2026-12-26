// The security card on a real alarm and real locks: the demo integration has an alarm with the code 1234, a locked and an unlocked door.
// Then the same card in German and in Spanish. Each test returns [name, ok, detail]; a screenshot goes to the output folder.
import { realClockPage } from './clock.ts';
import { join } from 'node:path';
import type { RealHA } from './appliances.ts';

const ALARM = 'alarm_control_panel.security', LOCK = 'lock.kitchen_door';

export async function testSecurity({ page: main, ws, ha, output }: RealHA) {
  const results = [];
  const trial = async (name, fn) => { try { const [ok, detail] = await fn(); results.push([name, ok, detail]); } catch (e) { results.push([name, false, e.message.split('\n')[0]]); } };
  const url = 'glasshaus-security';
  const page = await realClockPage(main);
  await page.setViewportSize({ width: 412, height: 860 });
  const state = async (id) => (await ws({ type: 'get_states' })).find((s) => s.entity_id === id)?.state;
  const until = async (id, wanted) => { let s = await state(id); for (let i = 0; i < 80 && !wanted.includes(s); i++) { await page.waitForTimeout(250); s = await state(id); } return s; };
  await ws({ type: 'call_service', domain: 'lock', service: 'unlock', service_data: { entity_id: LOCK } }).catch(() => {});
  await ws({ type: 'lovelace/dashboards/create', url_path: url, title: 'Security', show_in_sidebar: false, require_admin: false, mode: 'storage' });
  await ws({ type: 'lovelace/config/save', url_path: url, config: { views: [{ title: 'Home', path: 'home', cards: [{ type: 'custom:glasshaus-security-card', alarm: ALARM, entities: ['lock.front_door', LOCK] }] }] } });
  await page.goto(`${ha}/${url}/home`);
  const card = page.locator('glasshaus-security-card');
  const code = async () => { for (const n of '1234') await card.locator('.key', { hasText: n }).click(); await card.locator('.key').last().click(); };
  await trial('Security: an unlocked door is locked from the card', async () => {
    await card.locator('.row .act').first().click({ timeout: 20000 });
    const s = await until(LOCK, ['locked']);
    return [s === 'locked', `${LOCK}: ${s}`];
  });
  await trial('Security: the alarm is turned on, then off with its code', async () => {
    await card.locator('.mode[data-mode=away]').click();
    await page.waitForTimeout(400);
    if (await card.locator('.key').count()) await code();
    const on = await until(ALARM, ['arming', 'armed_away']);
    await page.waitForTimeout(500);
    await card.locator('.mode[data-mode=disarm]').click();
    await card.locator('.key').first().waitFor({ timeout: 5000 });
    await page.waitForTimeout(600);
    await page.screenshot({ path: join(output, 'security.jpg'), type: 'jpeg', quality: 85 });
    await code();
    const off = await until(ALARM, ['disarmed']);
    return [/^arm/.test(on) && off === 'disarmed', `${on}, then ${off}`];
  });
  // Opening asks first: a tile that unlocks, an action with Home Assistant's `confirmation` option, the house's setting
  const LAMP = 'light.kitchen_lights';
  await ws({ type: 'lovelace/config/save', url_path: url, config: { views: [{ title: 'Home', path: 'home', cards: [{ type: 'custom:glasshaus-security-card', alarm: ALARM, entities: ['lock.front_door', LOCK] }] },
    { title: 'Tiles', path: 'tiles', cards: [{ type: 'custom:glasshaus-tile-card', entity: LOCK }, { type: 'custom:glasshaus-tile-card', entity: LAMP, tap_action: { action: 'toggle', confirmation: { text: 'Really?' } } }] }] } });
  const tile = (n) => page.locator('glasshaus-tile-card').nth(n).locator('.card'), box = page.locator('glasshaus-confirm .box');
  const answer = async (label) => { await box.waitFor({ timeout: 5000 }); await page.waitForTimeout(500); await box.locator('button', { hasText: label }).click(); await box.waitFor({ state: 'detached', timeout: 5000 }); };
  await trial('Sensitive actions: unlocking asks first, "Cancel" changes nothing', async () => {
    await page.goto(`${ha}/${url}/tiles`);
    await tile(0).click({ timeout: 20000 });
    await box.waitFor({ timeout: 5000 }); await page.waitForTimeout(500);
    await page.screenshot({ path: join(output, 'confirm.jpg'), type: 'jpeg', quality: 85 });
    await answer('Cancel'); await page.waitForTimeout(1500);
    const kept = await state(LOCK);
    await tile(0).click(); await answer('Unlock');
    const s = await until(LOCK, ['unlocked']);
    await tile(0).click();
    const back = await until(LOCK, ['locked']);
    return [kept === 'locked' && s === 'unlocked' && back === 'locked', `cancelled: ${kept}; confirmed: ${s}; locked again without a question: ${back}`];
  });
  await trial('Sensitive actions: the "confirmation" option of an action', async () => {
    const before = await state(LAMP);
    await tile(1).click(); await box.waitFor({ timeout: 5000 });
    const text = await box.innerText();
    await answer('Cancel'); await page.waitForTimeout(1000);
    const kept = await state(LAMP);
    await tile(1).click(); await answer('Turn');
    const s = await until(LAMP, [before === 'on' ? 'off' : 'on']);
    return [/Really\?/.test(text) && kept === before && s !== before, `${before}, cancelled: ${kept}, confirmed: ${s}`];
  });
  await trial('Sensitive actions: turned off for the house, a tap unlocks at once', async () => {
    const saved = (await ws({ type: 'frontend/get_system_data', key: 'glasshaus' }))?.value ?? null;
    await ws({ type: 'frontend/set_system_data', key: 'glasshaus', value: { ...saved, confirm: false } });
    await page.waitForTimeout(1000);
    await tile(0).click();
    const s = await until(LOCK, ['unlocked']);
    await ws({ type: 'frontend/set_system_data', key: 'glasshaus', value: saved || {} });
    await ws({ type: 'call_service', domain: 'lock', service: 'lock', service_data: { entity_id: LOCK } });
    return [s === 'unlocked', s];
  });
  await page.goto(`${ha}/${url}/home`);
  for (const [lang, title] of [['de', 'Sicherheit'], ['es', 'Seguridad']]) {
    await trial(`Security: in the language of Home Assistant (${lang})`, async () => {
      await page.evaluate((l) => localStorage.setItem('selectedLanguage', JSON.stringify(l)), lang);
      await page.reload();
      await card.getByText(title, { exact: true }).waitFor({ timeout: 20000 });
      return [true, title];
    });
  }
  await page.evaluate(() => localStorage.removeItem('selectedLanguage')).catch(() => {});
  await page.context().close();
  await ws({ type: 'lovelace/dashboards/list' }).then((l) => l.find((d) => d.url_path === url)).then((d) => d && ws({ type: 'lovelace/dashboards/delete', dashboard_id: d.id }));
  return results;
}
