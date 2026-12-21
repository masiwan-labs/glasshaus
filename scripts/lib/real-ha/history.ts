// The graph card with a real history: its bars must follow what the sensor really did.
import { realClockPage } from './clock.ts';
export async function testHistory({ page: main, ws, ha, setState }) {
  const url = 'glasshaus-history'; const id = 'sensor.glasshaus_history_check';
  const attributes = { friendly_name: 'History check', unit_of_measurement: 'W', device_class: 'power', state_class: 'measurement' };
  for (const v of [10, 500, 990]) { await setState(id, v, attributes); await new Promise((r) => setTimeout(r, 1200)); }
  await ws({ type: 'lovelace/dashboards/create', url_path: url, title: 'History', show_in_sidebar: false, require_admin: false, mode: 'storage' });
  await ws({ type: 'lovelace/config/save', url_path: url, config: { views: [{ title: 'Home', path: 'home', cards: [{ type: 'custom:glasshaus-graph-card', entity: id, hours: 1 / 60, bars: 12 }] }] } });
  await new Promise((r) => setTimeout(r, 6000)); // the recorder writes every few seconds
  // Its own page, on the real clock (the other checks run on a frozen one)
  const page = await realClockPage(main);
  await page.goto(`${ha}/${url}/home`);
  const heights = await page.waitForFunction(() => {
    const find = (r) => { for (const el of r.querySelectorAll('*')) { if (el.localName === 'glasshaus-graph-card') return el; if (el.shadowRoot) { const x = find(el.shadowRoot); if (x) return x; } } return null; };
    const bars = [...(find(document)?.shadowRoot?.querySelectorAll('.bars div') || [])].map((b) => (b as HTMLElement).style.height);
    return bars.length > 1 && bars;
  }, null, { timeout: 20000 }).then((h) => h.jsonValue(), () => []);
  await page.context().close();
  await ws({ type: 'lovelace/dashboards/list' }).then((l) => l.find((d) => d.url_path === url)).then((d) => d && ws({ type: 'lovelace/dashboards/delete', dashboard_id: d.id }));
  return [['Graph card draws the real history', new Set(heights).size > 1, heights.join(', ') || 'no bars']];
}
