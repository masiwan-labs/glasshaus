// The Calendar and tasks card in a real Home Assistant: a local calendar and a local to-do list, read, ticked and
// added to for real. Each test returns [name, ok, detail]; a screenshot goes to the output folder.
import { realClockPage } from './clock.ts';
import { join } from 'node:path';

export async function testCalendar({ page: main, ws, ha, output }) {
  const results = [];
  const trial = async (name, fn) => { try { const [ok, detail] = await fn(); results.push([name, ok, detail]); } catch (e) { results.push([name, false, e.message.split('\n')[0]]); } };
  const url = 'glasshaus-calendar';
  // A local calendar and a local list, created like from Settings › Devices & services
  const create = (handler: string, data: Record<string, unknown>) => main.evaluate(async ([h, d]) => {
    const hass = (document.querySelector('home-assistant') as any).hass;
    const flow = await hass.callApi('POST', 'config/config_entries/flow', { handler: h });
    let r = await hass.callApi('POST', `config/config_entries/flow/${flow.flow_id}`, d);
    if (r.type === 'form') r = await hass.callApi('POST', `config/config_entries/flow/${r.flow_id}`, d);
    return r.type;
  }, [handler, data]);
  await create('local_calendar', { calendar_name: 'Household', import: 'create_empty' });
  await create('local_todo', { todo_list_name: 'Groceries' });
  await main.waitForFunction(() => { const s = (document.querySelector('home-assistant') as any).hass.states; return s['calendar.household'] && s['todo.groceries']; }, null, { timeout: 15000 });
  const call = (domain: string, service: string, data: Record<string, unknown>, target: string) => main.evaluate(([d, s, x, t]) => (document.querySelector('home-assistant') as any).hass.callService(d, s, x, { entity_id: t }), [domain, service, data, target]);
  const date = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  await call('calendar', 'create_event', { summary: 'Recycling', start_date: date(1), end_date: date(2) }, 'calendar.household');
  await call('calendar', 'create_event', { summary: 'Dentist', location: 'Dr Martin', start_date_time: `${date(2)} 09:15:00`, end_date_time: `${date(2)} 09:45:00` }, 'calendar.household');
  await call('todo', 'add_item', { item: 'Milk' }, 'todo.groceries');
  await call('todo', 'add_item', { item: 'Bread' }, 'todo.groceries');
  await ws({ type: 'lovelace/dashboards/create', url_path: url, title: 'Calendar', show_in_sidebar: false, require_admin: false, mode: 'storage' });
  await ws({ type: 'lovelace/config/save', url_path: url, config: { views: [{ title: 'Home', path: 'home', cards: [{ type: 'custom:glasshaus-calendar-card', calendars: ['calendar.household'], lists: ['todo.groceries'] }] }] } });
  // Its own page, on the real clock (the other checks run on a frozen one)
  const page = await realClockPage(main);
  await page.setViewportSize({ width: 412, height: 860 });
  await page.goto(`${ha}/${url}/home`);
  const card = page.locator('glasshaus-calendar-card .card');
  const until = async (test: (s: string) => boolean) => { let s = ''; for (let i = 0; i < 40; i++) { s = (await card.innerText().catch(() => '')).replace(/\s+/g, ' '); if (test(s)) return s; await page.waitForTimeout(250); } return s; };
  await trial('Calendar card: events, bin day and list', async () => {
    const s = await until((x) => /Dentist/.test(x) && /Milk/.test(x));
    await page.waitForTimeout(600);
    await page.screenshot({ path: join(output, 'calendar.jpg'), type: 'jpeg', quality: 85 });
    return [/Bin(s out tonight| day today): Recycling/.test(s) && /:15 – \d\d:45 · Dr Martin/.test(s) && /Milk/.test(s) && /Bread/.test(s), s];
  });
  const items = async () => (await main.evaluate(() => (document.querySelector('home-assistant') as any).hass.callWS({ type: 'todo/item/list', entity_id: 'todo.groceries' }))).items.map((x) => `${x.summary} ${x.status}`);
  await trial('To-do list: tick an item, add another', async () => {
    await page.getByRole('checkbox', { name: 'Milk' }).click();
    await page.getByPlaceholder('Add an item').fill('Coffee');
    await page.keyboard.press('Enter');
    const s = await until((x) => /Coffee/.test(x) && !/Milk/.test(x) && /1 ticked item/.test(x));
    const list = await items();
    return [list.includes('Milk completed') && list.includes('Coffee needs_action') && !/Milk/.test(s) && /Coffee/.test(s), `${list.join(', ')}; card: ${s.slice(s.indexOf('Groceries'))}`];
  });
  /* The summary of the day, under the greeting, at seven in the evening: it reads the calendars and the lists for real */
  await trial('Summary of the day: bins and task of the day, opened with +, one sentence opens the list', async () => {
    await call('todo', 'add_item', { item: 'Water the plants', due_date: date(0) }, 'todo.groceries');
    await ws({ type: 'lovelace/config/save', url_path: url, config: { views: [{ title: 'Home', path: 'home', cards: [{ type: 'custom:glasshaus-header-card', title: 'My home', summary: true, summary_lines: 1, summary_topics: ['calendar'], summary_calendars: ['calendar.household'] }] }] } });
    const evening = await realClockPage(main), at = new Date(); at.setHours(19, 0, 0, 0);
    await evening.clock.install({ time: at });
    await evening.goto(`${ha}/${url}/home`);
    const line = (rule: string) => evening.locator(`glasshaus-header-card [data-rule=${rule}]`);
    await line('bins').waitFor({ timeout: 30000 });
    const plus = evening.locator('glasshaus-header-card .plus');
    await plus.click();
    await line('tasks').waitFor({ timeout: 8000 });
    await evening.waitForTimeout(1500); // Home Assistant's loading screen fades
    const said = (await evening.locator('glasshaus-header-card .sum').innerText()).replace(/\s+/g, ' ');
    await evening.screenshot({ path: join(output, 'summary.jpg'), type: 'jpeg', quality: 85 });
    await line('tasks').click();
    const opened = await evening.locator('glasshaus-popup').first().waitFor({ state: 'attached', timeout: 8000 }).then(() => true, () => false);
    await evening.context().close();
    return [/Bins to take out tonight/.test(said) && /To do today: water the plants/.test(said) && opened, `${said}; ${opened ? 'opened' : 'not opened'}`];
  });
  await trial('Summary and Alerts card: rain with a window open is told once, by the alert', async () => {
    const window = 'binary_sensor.trial_window';
    const set = (id: string, state: string, attributes: Record<string, unknown>) => main.evaluate(([i, s, a]) => (document.querySelector('home-assistant') as any).hass.callApi('POST', `states/${i}`, { state: s, attributes: a }), [id, state, attributes] as const);
    await set(window, 'on', { device_class: 'window', friendly_name: 'Trial window' });
    const weather = (await ws({ type: 'get_states' })).filter((s) => s.entity_id.startsWith('weather.'));
    for (const w of weather) await set(w.entity_id, 'rainy', w.attributes);
    await ws({ type: 'lovelace/config/save', url_path: url, config: { views: [{ title: 'Home', path: 'home', cards: [{ type: 'custom:glasshaus-header-card', title: 'My home', summary: true, summary_lines: 6 }, { type: 'custom:glasshaus-alerts-card', open_minutes: 0, max: 20 }] }] } });
    const both = await realClockPage(main);
    await both.goto(`${ha}/${url}/home`);
    const alert = both.locator('glasshaus-alerts-card .al', { hasText: 'Trial window' });
    await alert.filter({ hasText: 'It is raining' }).waitFor({ timeout: 30000 });
    await both.waitForTimeout(1500);
    const row = (await alert.innerText()).replace(/\s+/g, ' '), said = (await both.locator('glasshaus-header-card .card').first().innerText()).replace(/\s+/g, ' ');
    await both.screenshot({ path: join(output, 'summary-alerts.jpg'), type: 'jpeg', quality: 85 });
    await both.context().close();
    await main.evaluate((id) => (document.querySelector('home-assistant') as any).hass.callApi('DELETE', `states/${id}`), window);
    for (const w of weather) await set(w.entity_id, w.state, w.attributes);
    return [/My home/.test(said) && !/Trial window|raining|All is quiet/.test(said), `alert: ${row}; header: ${said}`];
  });
  await trial('One card at the top: the alerts unfold, with their reason, an icon unfolds its list, a line opens the device', async () => {
    const set = (id: string, state: string, attributes: Record<string, unknown>) => main.evaluate(([i, s, a]) => (document.querySelector('home-assistant') as any).hass.callApi('POST', `states/${i}`, { state: s, attributes: a }), [id, state, attributes] as const);
    const window = 'binary_sensor.trial_window', lamp = 'light.trial_lamp';
    await set(window, 'on', { device_class: 'window', friendly_name: 'Trial window' });
    await set(lamp, 'on', { friendly_name: 'Trial lamp', supported_color_modes: ['onoff'], color_mode: 'onoff' });
    const weather = (await ws({ type: 'get_states' })).filter((s) => s.entity_id.startsWith('weather.'));
    for (const w of weather) await set(w.entity_id, 'rainy', w.attributes);
    await ws({ type: 'lovelace/config/save', url_path: url, config: { views: [{ title: 'Home', path: 'home', cards: [{ type: 'custom:glasshaus-header-card', title: 'My home', summary: true, show_alerts: true, open_minutes: 0, chips_icons: true, chips: [{ domain: 'light' }, { domain: 'person' }] }] }] } });
    const one = await realClockPage(main);
    await one.setViewportSize({ width: 412, height: 860 });
    await one.goto(`${ha}/${url}/home`);
    const header = one.locator('glasshaus-header-card');
    const alert = header.locator('glasshaus-alerts-card .al', { hasText: 'Trial window' }).filter({ hasText: 'It is raining' });
    await header.locator('glasshaus-alerts-card .al.sum').click({ timeout: 30000 }); // on a phone, several alerts share one line
    await alert.waitFor({ state: 'attached', timeout: 30000 });
    await one.waitForTimeout(1500);
    const said = (await header.locator('.sum:not(.al)').innerText()).replace(/\s+/g, ' ');
    await header.locator('.stats button').first().click();
    const row = header.locator('.behind .row', { hasText: 'Trial lamp' });
    await row.waitFor({ timeout: 8000 });
    await one.waitForTimeout(400);
    await one.screenshot({ path: join(output, 'header-one-card.jpg'), type: 'jpeg', quality: 85 });
    await row.click();
    const opened = await one.locator('glasshaus-popup').first().waitFor({ state: 'attached', timeout: 8000 }).then(() => true, () => false);
    await one.context().close();
    for (const id of [window, lamp]) await main.evaluate((i) => (document.querySelector('home-assistant') as any).hass.callApi('DELETE', `states/${i}`), id);
    for (const w of weather) await set(w.entity_id, w.state, w.attributes);
    return [opened && !/Trial window|raining|All is quiet/.test(said), `summary: ${said}; lamp ${opened ? 'opened' : 'not opened'}`];
  });
  await page.context().close();
  await ws({ type: 'lovelace/dashboards/list' }).then((l) => l.find((d) => d.url_path === url)).then((d) => d && ws({ type: 'lovelace/dashboards/delete', dashboard_id: d.id }));
  for (const domain of ['local_calendar', 'local_todo']) {
    const [entry] = await ws({ type: 'config_entries/get', domain });
    if (entry) await main.evaluate((id) => (document.querySelector('home-assistant') as any).hass.callApi('DELETE', `config/config_entries/entry/${id}`), entry.entry_id);
  }
  return results;
}
