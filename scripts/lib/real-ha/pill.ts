// The live pill in a real Home Assistant: in the header when there is room, below it with room kept above the cards when
// there isn't, its buttons, the tick when a timer ends, a leak told in one place at a time. Each test returns [name, ok, detail].
import { realClockPage } from './clock.ts';
import { join } from 'node:path';
import type { RealHA } from './appliances.ts';

export async function testPill({ page: main, ws, ha, output, setState }: RealHA) {
  const results = [];
  const trial = async (name, fn) => { try { const [ok, detail] = await fn(); results.push([name, ok, detail]); } catch (e) { results.push([name, false, e.message.split('\n')[0]]); } };
  const url = 'glasshaus-pill';
  // Its own page, on the real clock (the other checks run on a frozen one)
  const page = await realClockPage(main);
  const house = (value) => ws({ type: 'frontend/set_system_data', key: 'glasshaus', value });
  await house({ pill: { media: false, appliances: false } }); // the demo integration's players and other checks' machines stay out
  const timer = await ws({ type: 'timer/create', name: 'Pasta', duration: '00:05:00' });
  const id = `timer.${timer.id}`;
  await ws({ type: 'lovelace/dashboards/create', url_path: url, title: 'Pill', show_in_sidebar: false, require_admin: false, mode: 'storage' });
  const cards = [{ type: 'custom:glasshaus-tile-card', entity: 'light.ceiling_lights' }, { type: 'custom:glasshaus-tile-card', entity: 'light.kitchen_lights' }];
  const view = (title) => ({ title, path: title.toLowerCase(), type: 'sections', sections: [{ type: 'grid', cards }] });
  await ws({ type: 'lovelace/config/save', url_path: url, config: { views: [view('Home'), view('Lights'), { ...view('Banner'), sections: [{ type: 'grid', cards: [{ type: 'custom:glasshaus-alerts-card' }, ...cards] }] }] } });
  const service = (name, data = {}) => page.evaluate(([s, d]) => (document.querySelector('home-assistant') as any).hass.callService('timer', s, d), [name, { entity_id: id, ...data }]);
  const pill = page.locator('glasshaus-pill .pill.show');
  const text = async () => (await pill.count()) ? (await pill.innerText()).replace(/\s+/g, ' ') : '';
  const until = async (test: (s: string) => boolean, tries = 40) => { let s = ''; for (let i = 0; i < tries; i++) { s = await text().catch(() => ''); if (test(s)) return s; await page.waitForTimeout(250); } return s; };
  const box = async () => { await page.waitForTimeout(1500); return page.evaluate(() => {
    const find = (r, name) => { for (const el of r.querySelectorAll('*')) { if (el.localName === name) return el; if (el.shadowRoot) { const x = find(el.shadowRoot, name); if (x) return x; } } return null; };
    const root = find(document, 'hui-root').shadowRoot;
    const rect = (el) => { const r = el?.getBoundingClientRect(); return r ? { top: r.top, bottom: r.bottom, left: r.left, right: r.right } : null; };
    const tabs = [...root.querySelectorAll('ha-tab-group-tab')].pop();
    return { pill: rect(find(document, 'glasshaus-pill')?.shadowRoot.querySelector('.pill')), bar: rect(root.querySelector('.toolbar')), card: rect(find(root, 'glasshaus-tile-card')), tabs: rect(tabs), actions: rect(root.querySelector('.action-items')) };
  }); };
  const shoot = (name) => page.screenshot({ path: join(output, `pill-${name}.jpg`), type: 'jpeg', quality: 85 });

  await page.setViewportSize({ width: 1440, height: 800 });
  await page.goto(`${ha}/${url}/home`);
  await page.waitForFunction(() => window.Glasshaus?.shell, null, { timeout: 30000 });
  await page.waitForTimeout(2000);
  await trial('Live pill: not there when nothing is going on', async () => { const s = await text(); return [s === '', s || 'no pill']; });
  await trial('Live pill: in the header when there is room', async () => {
    const before = (await box()).card.top;
    await service('start');
    const s = await until((x) => /Pasta/.test(x));
    const b = await box();
    await shoot('pc');
    const ok = /Pasta [45]:\d\d/.test(s) && b.pill.left > b.tabs.right && b.pill.right < b.actions.left && b.pill.top >= b.bar.top && b.pill.bottom <= b.bar.bottom + 1 && Math.abs(b.card.top - before) < 1;
    return [ok, `${s}, pill ${Math.round(b.pill.top)}-${Math.round(b.pill.bottom)} in header ${Math.round(b.bar.top)}-${Math.round(b.bar.bottom)}, cards moved ${Math.round(b.card.top - before)} px`];
  });
  await trial('Live pill: below the header on a phone, nothing covered', async () => {
    await page.setViewportSize({ width: 412, height: 860 });
    const b = await box();
    await shoot('phone');
    return [b.pill.top >= b.bar.bottom && b.card.top >= b.pill.bottom, `header ends at ${Math.round(b.bar.bottom)}, pill ${Math.round(b.pill.top)}-${Math.round(b.pill.bottom)}, cards from ${Math.round(b.card.top)}`];
  });
  await trial('Live pill: never over the header while a page opens', async () => {
    let over = 0, looks = 0;
    await page.reload({ waitUntil: 'commit' });
    for (let i = 0; i < 60; i++) {
      const r = await page.evaluate(() => {
        const find = (x, name) => { for (const el of x.querySelectorAll('*')) { if (el.localName === name) return el; if (el.shadowRoot) { const y = find(el.shadowRoot, name); if (y) return y; } } return null; };
        const p = find(document, 'glasshaus-pill'), q = p && !p.hidden && p.shadowRoot.querySelector('.pill.show')?.getBoundingClientRect();
        const bar = find(document, 'hui-root')?.shadowRoot?.querySelector('.toolbar')?.getBoundingClientRect();
        return q && bar?.height ? q.top < bar.bottom : null;
      }).catch(() => null);
      if (r !== null) { looks++; if (r) over++; if (looks > 15) break; }
      await page.waitForTimeout(100);
    }
    return [looks > 0 && !over, `${over} of ${looks} looks over the header`];
  });
  await trial('Live pill: a tap opens it, +1 min and Pause act', async () => {
    await pill.locator('.row').click();
    await page.waitForTimeout(600);
    await shoot('open');
    await pill.locator('.btns button', { hasText: '+1 min' }).click();
    const more = await until((x) => /Pasta [56]:\d\d/.test(x));
    await pill.locator('.btns button', { hasText: 'Pause' }).click();
    const paused = await until((x) => /Paused/.test(x));
    await page.keyboard.press('Escape');
    return [/Pasta [56]:/.test(more) && /Paused/.test(paused), `${more.slice(0, 11)}, then ${paused.slice(0, 20)}`];
  });
  await trial('Live pill: a green tick when a timer ends, then gone', async () => {
    await service('start', { duration: 2 });
    const done = await until((x) => /Time's up/.test(x));
    const ok = await page.locator('glasshaus-pill .pill.ok').count();
    await shoot('done');
    const after = await until((x) => x === '', 50);
    return [ok === 1 && after === '', `${done}, then ${after || 'gone'}`];
  });
  await trial('Live pill: a leak after its notification, "Remind me in 10 min" puts it aside', async () => {
    await service('start', { duration: 300 });
    await setState('binary_sensor.sink_leak', 'on', { friendly_name: 'Under the sink', device_class: 'moisture' });
    const toast = page.locator('glasshaus-toasts .toast.critical:not(.leaving)');
    await toast.waitFor({ timeout: 8000 });
    await page.waitForTimeout(1500);
    const during = await text(); // the notification says it: the pill keeps to the timer
    await shoot('leak');
    await toast.locator('.x').click();
    const s = await until((x) => /leak/i.test(x));
    const warm = await page.locator('glasshaus-pill .pill.warm').count();
    await pill.locator('.row').click();
    await pill.locator('.btns button', { hasText: 'Remind me in 10 min' }).click();
    const then = await until((x) => /Pasta/.test(x));
    return [/Pasta/.test(during) && !/leak|\+\d/i.test(during) && /leak/i.test(s) && /\+\d/.test(s) && warm === 1 && /Pasta/.test(then), `with the notification: ${during}; closed: ${s}; then ${then}`];
  });
  await trial('Live pill: no alert on a page with an Alerts card, back on the others', async () => {
    await page.evaluate(() => localStorage.removeItem('glasshaus:pill'));
    const go = (path) => page.evaluate((p) => { history.pushState(null, '', p); window.dispatchEvent(new CustomEvent('location-changed')); }, `/${url}/${path}`);
    await go('banner');
    await page.locator('glasshaus-alerts-card .al.critical').waitFor({ timeout: 10000 });
    await page.waitForTimeout(1500);
    const banner = await text();
    await shoot('banner');
    await go('lights');
    const other = await until((x) => /leak/i.test(x));
    return [/Pasta/.test(banner) && !/leak|\+\d/i.test(banner) && /leak/i.test(other), `with the card: ${banner}; without: ${other}`];
  });
  await trial('Live pill: turned off in the panel\'s settings', async () => {
    await house({ pill: { media: false, appliances: false, timers: false, alerts: false } });
    const s = await until((x) => x === '');
    return [s === '', s || 'no pill'];
  });
  await page.context().close();
  await setState('binary_sensor.sink_leak', 'off', { friendly_name: 'Under the sink', device_class: 'moisture' });
  await ws({ type: 'timer/delete', timer_id: timer.id });
  await ws({ type: 'lovelace/dashboards/list' }).then((l) => l.find((d) => d.url_path === url)).then((d) => d && ws({ type: 'lovelace/dashboards/delete', dashboard_id: d.id }));
  await house(null);
  return results;
}
