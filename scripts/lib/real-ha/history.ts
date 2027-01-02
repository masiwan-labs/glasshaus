// The graph card with a real history: its bars must follow what the sensor really did, its curve say what started meanwhile,
// and a usual day come from the real long-term statistics.
import { realClockPage } from './clock.ts';
export async function testHistory({ page: main, ws, ha, setState }) {
  const url = 'glasshaus-history'; const id = 'sensor.glasshaus_history_check';
  const attributes = { friendly_name: 'History check', unit_of_measurement: 'W', device_class: 'power', state_class: 'measurement' };
  const heater = 'climate.glasshaus_history_check', heat = (hvac_action: string) => setState(heater, 'heat', { friendly_name: 'History heater', hvac_action, hvac_modes: ['heat'], supported_features: 0 });
  await heat('idle');
  for (const v of [10, 500, 990]) { await setState(id, v, attributes); if (v === 10) { await new Promise((r) => setTimeout(r, 2500)); await heat('heating'); } await new Promise((r) => setTimeout(r, 1200)); }
  /* Two weeks of statistics, up to midnight */
  const midnight = new Date().setHours(0, 0, 0, 0);
  await ws({ type: 'recorder/import_statistics', metadata: { has_mean: true, mean_type: 1, has_sum: false, name: null, source: 'recorder', statistic_id: id, unit_of_measurement: 'W', unit_class: 'power' },
    stats: Array.from({ length: 14 * 24 }, (_, i) => ({ start: new Date(midnight - (14 * 24 - i) * 3600e3).toISOString(), mean: 200 + (i % 24) * 10, min: 100, max: 500 })) });
  await ws({ type: 'lovelace/dashboards/create', url_path: url, title: 'History', show_in_sidebar: false, require_admin: false, mode: 'storage' });
  await ws({ type: 'lovelace/config/save', url_path: url, config: { views: [{ title: 'Home', path: 'home', cards: [{ type: 'custom:glasshaus-graph-card', entity: id, hours: 1 / 60, bars: 12 },
    { type: 'custom:glasshaus-graph-card', entity: id, hours: 1 / 60, graph_style: 'events', events: [heater] }, { type: 'custom:glasshaus-graph-card', entity: id, graph_style: 'usual' }] }] } });
  await new Promise((r) => setTimeout(r, 6000)); // the recorder writes every few seconds
  // Its own page, on the real clock (the other checks run on a frozen one)
  const page = await realClockPage(main);
  await page.goto(`${ha}/${url}/home`);
  const heights = await page.waitForFunction(() => {
    const find = (r) => { for (const el of r.querySelectorAll('*')) { if (el.localName === 'glasshaus-graph-card') return el; if (el.shadowRoot) { const x = find(el.shadowRoot); if (x) return x; } } return null; };
    const bars = [...(find(document)?.shadowRoot?.querySelectorAll('.bars div') || [])].map((b) => (b as HTMLElement).style.height);
    return bars.length > 1 && bars;
  }, null, { timeout: 20000 }).then((h) => h.jsonValue(), () => []);
  /* The two other cards, once their own questions to Home Assistant are answered */
  const read = () => page.evaluate(() => {
    const all = (r): Element[] => [...r.querySelectorAll('*')].flatMap((el) => [...(el.localName === 'glasshaus-graph-card' ? [el] : []), ...(el.shadowRoot ? all(el.shadowRoot) : [])]);
    return all(document).slice(1, 3).map((el) => (el.shadowRoot?.textContent || '').replace(/\s+/g, ' '));
  });
  let others = await read();
  for (let i = 0; i < 40 && !(/Now/.test(others[0]) && /Usual|statistics/.test(others[1])); i++) { await new Promise((r) => setTimeout(r, 250)); others = await read(); }
  await page.context().close();
  await ws({ type: 'lovelace/dashboards/list' }).then((l) => l.find((d) => d.url_path === url)).then((d) => d && ws({ type: 'lovelace/dashboards/delete', dashboard_id: d.id }));
  return [['Graph card draws the real history', new Set(heights).size > 1, heights.join(', ') || 'no bars'],
    ['Graph card says when the heating started', /Heat\s*\d/.test(others[0]), others[0]],
    ['Graph card knows a usual day from the statistics', /Usual(?! days)/.test(others[1]), others[1]]];
}
