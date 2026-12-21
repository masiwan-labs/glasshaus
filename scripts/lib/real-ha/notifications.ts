// Glass notifications in a real Home Assistant: the glasshaus.notify action on every open page and over the wall tablet's
// clock, the doorbell, a leak that stays until it is over. Each test returns [name, ok, detail].
import { join } from 'node:path';
import type { RealHA } from './appliances.ts';

export async function testNotifications({ page: main, ws, ha, output, setState }: RealHA) {
  const results = [];
  const trial = async (name, fn) => { try { const [ok, detail] = await fn(); results.push([name, ok, detail]); } catch (e) { results.push([name, false, e.message.split('\n')[0]]); } };
  const bell = { friendly_name: 'Front door', device_class: 'doorbell', event_type: 'ring', event_types: ['ring'] };
  const leak = { friendly_name: 'Under the sink', device_class: 'moisture' };
  await setState('event.front_door_bell', '2026-01-01T10:00:00.000+00:00', bell);
  await setState('binary_sensor.sink_leak', 'off', leak);
  // Two screens: a settings page, and the panel on a phone
  const pages = [await main.context().newPage(), await main.context().newPage()];
  await pages[0].setViewportSize({ width: 1280, height: 720 });
  await pages[1].setViewportSize({ width: 412, height: 860 });
  await Promise.all([pages[0].goto(`${ha}/config/dashboard`), pages[1].goto(`${ha}/glasshaus`)]);
  await Promise.all(pages.map((p) => p.waitForFunction(() => window.Glasshaus?.shell && (document.querySelector('home-assistant') as any)?.hass, null, { timeout: 30000 })));
  await pages[0].waitForTimeout(2500);
  const list = (p) => p.locator('glasshaus-toasts .toast:not(.leaving)');
  const text = async (p) => (await list(p).allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim()).join(' | ');
  const until = async (p, test: (s: string) => boolean, tries = 24) => { let s = ''; for (let i = 0; i < tries; i++) { s = await text(p); if (test(s)) return s; await p.waitForTimeout(250); } return s; };
  const call = (service, data) => main.evaluate(([s, d]) => (document.querySelector('home-assistant') as any).hass.callService('glasshaus', s, d), [service, data]);
  const shoot = (p, name) => p.screenshot({ path: join(output, `notification-${name}.jpg`), type: 'jpeg', quality: 85 });

  await trial('Notifications: glasshaus.notify on every open page', async () => {
    await call('notify', { title: 'Bins', message: 'They go out tonight', icon: 'mdi:trash-can-outline', tag: 'bins', duration: 0 });
    const seen = [];
    for (const p of pages) seen.push(await until(p, (s) => /Bins They go out tonight/.test(s)));
    await pages[0].waitForTimeout(600);
    await shoot(pages[0], 'pc'); await shoot(pages[1], 'phone');
    return [seen.every((s) => /Bins They go out tonight/.test(s)), seen.join(' / ')];
  });
  await trial('Notifications: same tag replaces, glasshaus.dismiss removes', async () => {
    await call('notify', { message: 'Bins are out', tag: 'bins', level: 'success' });
    const s = await until(pages[0], (x) => /Bins are out/.test(x));
    const one = await list(pages[0]).count();
    await call('dismiss', { tag: 'bins' });
    const gone = await until(pages[1], (x) => x === '');
    return [one === 1 && /Bins are out/.test(s) && gone === '', `${one} on screen (${s}), then ${gone || 'none'}`];
  });
  await trial('Notifications: refused without a message', async () => {
    const r = await main.evaluate(() => (document.querySelector('home-assistant') as any).hass.connection.sendMessagePromise({ type: 'call_service', domain: 'glasshaus', service: 'notify', service_data: {} }).then(() => 'accepted', (e) => e.code || 'refused'));
    return [r !== 'accepted', r];
  });
  await trial('Notifications: the doorbell, over the wall tablet\'s clock', async () => {
    await pages[1].evaluate(() => (window.Glasshaus as any).tablet.sleep());
    await setState('event.front_door_bell', new Date().toISOString(), bell);
    const s = await until(pages[1], (x) => /door/.test(x));
    await pages[1].waitForTimeout(900);
    await shoot(pages[1], 'clock');
    const top = await pages[1].evaluate(() => document.elementFromPoint(innerWidth / 2, 40)?.localName);
    await list(pages[1]).first().locator('.x').click();
    const clock = await pages[1].locator('#glasshaus-saver').count();
    await pages[1].evaluate(() => (window.Glasshaus as any).tablet.wake());
    return [/Someone is at the door Front door/.test(s) && top === 'glasshaus-toasts' && clock === 1, `${s}, on top: ${top}`];
  });
  await trial('Notifications: a leak stays until it is over', async () => {
    await call('dismiss', {});
    await setState('binary_sensor.sink_leak', 'on', leak);
    const s = await until(pages[0], (x) => /leak/i.test(x));
    const role = await list(pages[0]).first().getAttribute('role');
    await setState('binary_sensor.sink_leak', 'off', leak);
    const after = await until(pages[0], (x) => !/leak/i.test(x));
    return [/Water leak detected/.test(s) && role === 'alert' && after === '', `${s}, then ${after || 'gone'}`];
  });
  await trial('Notifications: off on one device only', async () => {
    await pages[1].evaluate(() => localStorage.setItem('glasshaus:device', JSON.stringify({ toasts: false })));
    await pages[1].reload();
    await pages[1].waitForFunction(() => window.Glasshaus?.shell && (document.querySelector('home-assistant') as any)?.hass, null, { timeout: 30000 });
    await pages[1].waitForTimeout(2000);
    await call('notify', { message: 'Hello' });
    const a = await until(pages[0], (x) => /Hello/.test(x)), b = await text(pages[1]);
    await pages[1].evaluate(() => localStorage.removeItem('glasshaus:device'));
    return [/Hello/.test(a) && b === '', `${a} / ${b || 'nothing'}`];
  });
  for (const p of pages) await p.close();
  return results;
}
