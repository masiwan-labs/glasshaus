// Check in a real Home Assistant (Docker), with the fake devices of the "demo" integration.
// Run: npm run site && npm run real-ha        (Docker must be running; HA_VERSION=beta for the next version)
//
//  1. Install: fresh Home Assistant with the ha/glasshaus.yaml package; the "Install version" button
//     downloads the integration (glasshaus.zip) from _site/ (served here like a PR's Cloudflare preview),
//     Home Assistant restarts and the integration is added, as a user would.
//  2. Loading: the integration installs the themes and the dashboard resource; an older install
//     (loader resource, themes file) is cleaned up; cards loaded.
//  3. Test dashboard (every Glasshaus card + a few HA cards): no card in error.
//  4. Screenshots and readability, in each theme (Glasshaus + HA theme, light and dark), mobile and desktop:
//     dashboard, a device dialog, menu and settings, editor. An unreadable text makes it fail.
//  5. Real actions (tap, drag, +/−, play, long press, navigation) checked in HA.
//  6. "Add card" and each card's visual editor; setup wizard end to end.
// Output: ha-screenshots/*.jpg, ha-screenshots/screenshots.json, ha-report.md. Exit code 1 on any problem.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, relative } from 'node:path';
import { chromium } from 'playwright';
import { testHistory } from './lib/real-ha/history.ts';
import { testActions } from './lib/real-ha/actions.ts';
import { testCalendar } from './lib/real-ha/calendar.ts';
import { testAssistant } from './lib/real-ha/assistant.ts';
import { openPicker, testEditor } from './lib/real-ha/editor.ts';
import { testAutomatic } from './lib/real-ha/automatic.ts';
import { outline, checkReadability } from './lib/real-ha/readability.ts';
import { testHeating } from './lib/real-ha/heating.ts';
import { testAppliances } from './lib/real-ha/appliances.ts';
import { testNotifications } from './lib/real-ha/notifications.ts';
import { phoneTimes, testPhone } from './lib/real-ha/phone.ts';
import { testPill } from './lib/real-ha/pill.ts';
import { testSecurity } from './lib/real-ha/security.ts';
import { testSettings } from './lib/real-ha/settings.ts';
import { THEMES as THEME_LIST } from '../src/core/theme-list.ts';
import { testCheckup } from './lib/real-ha/checkup.ts';
import { testAir } from './lib/real-ha/air.ts';
import { testVacuum } from './lib/real-ha/vacuum.ts';
import { EAR_CONFIG, FAKE_MIC, installEar, testVoice } from './lib/real-ha/voice.ts';

const ROOT = new URL('../', import.meta.url).pathname;
const SITE = join(ROOT, '_site');
const WORK = join(ROOT, '.real-ha');
const OUTPUT = join(ROOT, process.env.HA_SCREENSHOTS || 'ha-screenshots');
const REPORT = join(ROOT, process.env.HA_REPORT || 'ha-report.md');
const IMAGE = `homeassistant/home-assistant:${process.env.HA_VERSION || 'stable'}`;
const PORT_HA = Number(process.env.PORT_HA || 8123), PORT_SITE = Number(process.env.PORT_SITE || 8099);
const HA = `http://localhost:${PORT_HA}`, CONTAINER = 'glasshaus-real-ha', DASHBOARD = 'glasshaus-test', VIEW = `${HA}/${DASHBOARD}/0`;
const QUICK = process.env.QUICK === '1'; // for development: a single theme, no editor or wizard

// Checked themes: id, name in HA, device light/dark mode, label
const THEMES = [
  ...THEME_LIST.flatMap(([name]) => ['dark', 'light'].map((m) => {
    const short = name.replace('Glasshaus ', '');
    return [`${short.toLowerCase()}-${m}`, name, m, `${short} (${m})`];
  })),
  ['ha-light', 'default', 'light', 'HA theme (light)'], ['ha-dark', 'default', 'dark', 'HA theme (dark)'],
].slice(0, QUICK ? 1 : undefined);
// Every screen, on mobile and desktop, for these; the dashboard and a dialog on mobile for the others
const FULL = ['Glasshaus Midnight', 'default'];
// Frozen time, so that two checks of the same code give the same screenshots (the before/after then only shows
// real changes): the browser lives 2 days after startup, on the hour, in a time zone where it is
// always 2 pm. Ages ("2 d ago"), greeting, departure times and weather scene no longer move.
const HOUR = new Date(Math.ceil(Date.now() / 3600e3) * 3600e3 + 48 * 3600e3);
const OFFSET = (((14 - HOUR.getUTCHours()) % 24) + 24 + 12) % 24 - 12;
const TIMEZONE = OFFSET ? `Etc/GMT${OFFSET > 0 ? '-' : '+'}${Math.abs(OFFSET)}` : 'Etc/UTC';
const FORMATS = { mobile: { width: 412, height: 860 }, pc: { width: 1440, height: 900 } };

if (!existsSync(join(SITE, 'ha', 'glasshaus.zip'))) { console.error('Run "npm run site" first.'); process.exit(1); }
const docker = (...args) => spawnSync('docker', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const tests = [], issues = [], screenshots = [], readability = [];
let haVersion = '';

// Local site (like the Cloudflare preview)
const TYPES = { '.zip': 'application/zip', '.js': 'text/javascript', '.yaml': 'text/yaml', '.txt': 'text/plain', '.html': 'text/html' };
const server = createServer((req, res) => {
  const path = join(SITE, decodeURIComponent(req.url.split('?')[0]));
  if (!path.startsWith(SITE) || !existsSync(path)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' }).end(readFileSync(path));
}).listen(PORT_SITE);

rmSync(WORK, { recursive: true, force: true });
for (const d of ['packages', 'themes', 'www', 'custom_components']) mkdirSync(join(WORK, 'config', d), { recursive: true }); // /local only exists if www/ is there at startup
rmSync(OUTPUT, { recursive: true, force: true });
mkdirSync(OUTPUT, { recursive: true });
writeFileSync(join(WORK, 'config', 'configuration.yaml'), `homeassistant:
  name: My home
  packages: !include_dir_named packages
default_config:
demo:
frontend:
  themes: !include_dir_merge_named themes
${EAR_CONFIG}`);
installEar(join(WORK, 'config'));
cpSync(join(ROOT, 'ha', 'glasshaus.yaml'), join(WORK, 'config', 'packages', 'glasshaus.yaml'));

docker('rm', '-f', CONTAINER);
const launchInfo = docker('run', '-d', '--name', CONTAINER, '--network', 'host', '-e', 'TZ=Europe/Paris', '-v', `${join(WORK, 'config')}:/config`, IMAGE);
if (launchInfo.status !== 0) { console.error(launchInfo.stderr); process.exit(1); }

// Short log: one line per step and per check (full details are in ha-report.md)
const short = (t: unknown) => { const x = String(t).replace(/\s+/g, ' '); return x.length > 140 ? `${x.slice(0, 139)}…` : x; };
const step = (name: string) => console.log(`▸ ${name}`);
const test = (name, ok, detail = '') => {
  tests.push([name, ok, detail]);
  if (!ok) issues.push(`${name}: ${detail}`);
  console.log(`  ${ok ? '✓' : '✗'} ${name}${detail ? `: ${short(detail)}` : ''}`);
};

async function endIdx() {
  // The button's download failures (shell_command) are checked through its notifications, not here
  const log = `${docker('logs', CONTAINER).stdout}${docker('logs', CONTAINER).stderr}`;
  const logErrors = [...new Set(log.split('\n').filter((l) => /ERROR/.test(l) && /glass|packages|themes|lovelace/i.test(l) && !/shell_command/.test(l)).map((l) => l.replace(/^\S+ \S+ /, '')))];
  if (logErrors.length) test('Home Assistant log has no Glasshaus-related error', false, logErrors.slice(0, 5).join('; '));
  docker('rm', '-f', CONTAINER);
  server.close();
  const ok = !issues.length;
  const mdLines = [
    `## ${ok ? '✅' : '❌'} Real Home Assistant${haVersion ? ` ${haVersion}` : ''}`, '',
    '| | Check | Details |', '|---|---|---|',
    ...tests.map(([n, o, d]) => `| ${o ? '✅' : '❌'} | ${n} | ${String(d).replace(/\|/g, '/').replace(/\n/g, ' ')} |`),
  ];
  if (readability.length) {
    mdLines.push('', '**Readability**: contrast of each text against what is really behind it (1 to 21; below 1.5: unreadable, the check fails; below 3: weak, to watch).', '',
      '| Theme | Texts measured | Unreadable | Weak |', '|---|---|---|---|');
    for (const [, , , labelText] of THEMES) {
      const l = readability.filter((x) => x.theme === labelText);
      if (!l.length) continue;
      const sum = (k) => l.reduce((s, x) => s + x[k], 0);
      mdLines.push(`| ${labelText} | ${sum('total')} | ${sum('unreadable') ? `❌ ${sum('unreadable')}` : '0'} | ${sum('weak')} |`);
    }
    const worstOnes = readability.flatMap((x) => x.details.map((d) => `${x.theme}, ${x.screen}: "${d.text}" (contrast ${d.contrast}) in ${d.path}`));
    if (worstOnes.length) mdLines.push('', '<details open><summary>Textes illisibles</summary>', '', ...worstOnes.slice(0, 40).map((p) => `- ${p}`), '', '</details>');
    const weak = [...new Set(readability.flatMap((x) => x.toWatch.map((d) => `"${d.text}" (${d.contrast}) in ${d.path}, ${x.theme}`)))];
    if (weak.length) mdLines.push('', `<details><summary>Weak texts, to watch (${weak.length})</summary>`, '', ...weak.slice(0, 60).map((p) => `- ${p}`), '', '</details>');
  }
  const report = mdLines.join('\n');
  writeFileSync(REPORT, `${report}\n`);
  writeFileSync(join(OUTPUT, 'screenshots.json'), JSON.stringify({ haVersion, ok, screenshots }, null, 1));
  const passed = tests.filter(([, o]) => o).length;
  console.log(`${ok ? '✓' : '✗'} Real Home Assistant${haVersion ? ` ${haVersion}` : ''}: ${passed}/${tests.length} checks passed, ${screenshots.length} screenshots. Details: ${relative(ROOT, REPORT)}`);
  process.exit(ok ? 0 : 1);
}

const api = async (path: string, options: RequestInit & { headers?: Record<string, string> } = {}) => {
  const r = await fetch(HA + path, { ...options, headers: { 'content-type': 'application/json', ...(options.headers || {}) } });
  if (!r.ok) throw new Error(`${path}: HTTP ${r.status} ${await r.text()}`);
  return r.headers.get('content-type')?.includes('json') ? r.json() : r.text();
};

// Waits until Home Assistant answers on `path` (a 401 still means it is up)
async function waitForHA(path: string) {
  for (let i = 0; i < 150; i++) {
    await wait(2000);
    if (await fetch(`${HA}${path}`).then((r) => r.ok || r.status === 401, () => false)) return true;
  }
  return false;
}

// Runs in the page: cards with errors and Glasshaus cards shown
function countErrorsInPage() {
  const everything = []; const f = (r) => r.querySelectorAll('*').forEach((el) => { everything.push(el); if (el.shadowRoot) f(el.shadowRoot); });
  f(document);
  return {
    errors: everything.filter((el) => el.localName === 'hui-error-card').map((el) => (el._config?.error || el.config?.error || el.shadowRoot?.textContent || 'erreur').toString().trim().slice(0, 80)),
    glass: [...new Set(everything.map((el) => el.localName).filter((t) => /^glasshaus-.*-card$/.test(t)))],
  };
}

try {
  // 1. Startup and first account
  step(`Starting Home Assistant (${IMAGE})`);
  if (!await waitForHA('/api/onboarding')) throw new Error('Home Assistant did not start within 5 minutes');
  const client = `${HA}/`;
  const { auth_code: code } = await api('/api/onboarding/users', { method: 'POST', body: JSON.stringify({ client_id: client, name: 'Alex', username: 'test', password: 'glasshaus-test-1234', language: 'en' }) });
  const tokens = await fetch(`${HA}/auth/token`, { method: 'POST', body: new URLSearchParams({ grant_type: 'authorization_code', code, client_id: client }) }).then((r) => r.json());
  const auth = { authorization: `Bearer ${tokens.access_token}` };
  for (const step of ['core_config', 'analytics']) await api(`/api/onboarding/${step}`, { method: 'POST', headers: auth, body: '{}' });
  await api('/api/onboarding/integration', { method: 'POST', headers: auth, body: JSON.stringify({ client_id: client, redirect_uri: client }) });
  for (let i = 0; i < 90; i++) { const c = await api('/api/config', { headers: auth }); haVersion = c.version; if (c.state === 'RUNNING') break; await wait(2000); }
  for (let i = 0; i < 30; i++) { const e = await api('/api/states', { headers: auth }); if (e.some((x) => x.entity_id === 'weather.demo_weather_south')) break; await wait(1000); }
  const stateObj = (id) => api(`/api/states/${id}`, { headers: auth });

  // Frozen sun (daytime): the "sun" integration is removed and sun.sun becomes a fixed state
  for (const e of await api('/api/config/config_entries/entry', { headers: auth })) {
    if (e.domain === 'sun') await api(`/api/config/config_entries/entry/${e.entry_id}`, { method: 'DELETE', headers: auth });
  }
  await api('/api/states/sun.sun', { method: 'POST', headers: auth, body: JSON.stringify({ state: 'above_horizon', attributes: { friendly_name: 'Sun', elevation: 40, rising: false } }) });


  // 2. Signed-in browser
  step(`Home Assistant ${haVersion} ready: install with the button`);
  const chrome = await chromium.launch({ args: FAKE_MIC, ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}) });
  const contextInfo = await chrome.newContext({ viewport: FORMATS.mobile, deviceScaleFactor: 2, locale: 'en-GB', timezoneId: TIMEZONE });
  await contextInfo.addInitScript((t) => localStorage.setItem('hassTokens', JSON.stringify({ ...t, hassUrl: location.origin, clientId: `${location.origin}/`, expires: Date.now() + 3600e3 })), tokens);
  const page = await contextInfo.newPage();
  await page.clock.setFixedTime(HOUR);
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error' && /glass/i.test(m.text())) consoleErrors.push(m.text().slice(0, 160)); });
  page.on('pageerror', (e) => { if (/glass/i.test(`${e.message}${e.stack}`)) consoleErrors.push(e.message.slice(0, 160)); });
  await page.goto(`${HA}/config/dashboard`);
  await page.waitForFunction(() => document.querySelector('home-assistant')?.hass?.connection, null, { timeout: 60000 });
  const ws = async (message) => {
    const r = await page.evaluate((m) => document.querySelector('home-assistant').hass.connection.sendMessagePromise(m).then((result) => ({ result }), (error) => ({ error: error?.message || JSON.stringify(error) })), message);
    if ('error' in r) throw new Error(`${message.type}: ${r.error}`);
    return r.result;
  };

  // "Install version" button with the field never filled in (HA calls it "unknown"): must target the main version
  const field = (await stateObj('input_text.glasshaus_address')).state;
  const notification = () => page.evaluate(() => new Promise((ok) => {
    const c = document.querySelector('home-assistant').hass.connection;
    setTimeout(() => ok(''), 90000);
    c.subscribeMessage((e) => { const n = e.notifications?.glasshaus; if (n) ok(`${n.title}: ${n.message}`); }, { type: 'persistent_notification/subscribe' });
  }));
  await api('/api/services/script/glasshaus_install', { method: 'POST', headers: auth, body: '{}' });
  const message = (await notification()) as string;
  const aimed = /downloaded/.test(message) || /glasshaus\.[^ ]*workers\.dev/.test(message);
  test('Button with an empty or "unknown" field: main version', aimed && !/Invalid address/.test(message), `field "${field}" → ${message || 'no notification'}`);
  await api('/api/services/persistent_notification/dismiss', { method: 'POST', headers: auth, body: JSON.stringify({ notification_id: 'glasshaus' }) });

  // An install from before the integration: the tester's loader resource and the themes file must be cleaned up
  writeFileSync(join(WORK, 'config', 'themes', 'glasshaus-themes.yaml'), readFileSync(join(SITE, 'ha', 'glasshaus-themes.yaml')));
  await ws({ type: 'lovelace/resources/create', res_type: 'module', url: '/local/glasshaus-loader.js' });

  // "Install version" button, with the preview's address: downloads the integration
  await api('/api/services/input_text/set_value', { method: 'POST', headers: auth, body: JSON.stringify({ entity_id: 'input_text.glasshaus_address', value: `http://localhost:${PORT_SITE}` }) });
  const downloaded = notification();
  await api('/api/services/script/glasshaus_install', { method: 'POST', headers: auth, body: '{}' });
  const downloadMessage = (await downloaded) as string;
  const expected = readFileSync(join(SITE, 'ha', 'version.txt'), 'utf8').trim();
  const unpacked = existsSync(join(WORK, 'config', 'custom_components', 'glasshaus', 'manifest.json'));
  test('"Install version" button downloads the integration', unpacked && downloadMessage.includes(expected),
    unpacked ? `${expected} unpacked into custom_components/glasshaus` : downloadMessage || 'no notification');
  if (!unpacked) throw new Error('installation failed, stopping');
  test('Earlier test files removed by the button', !existsSync(join(WORK, 'config', 'themes', 'glasshaus-themes.yaml')), 'themes/glasshaus-themes.yaml');

  // Restart, as the notification asks, then add the integration (Settings › Devices & services › Add integration)
  step('Restarting Home Assistant and adding the integration');
  docker('restart', CONTAINER);
  if (!await waitForHA('/api/')) throw new Error('Home Assistant did not restart within 5 minutes');
  for (let i = 0; i < 90; i++) { const c = await api('/api/config', { headers: auth }).catch(() => ({})); if (c.state === 'RUNNING') break; await wait(2000); }
  await api('/api/states/sun.sun', { method: 'POST', headers: auth, body: JSON.stringify({ state: 'above_horizon', attributes: { friendly_name: 'Sun', elevation: 40, rising: false } }) });
  const flow = await api('/api/config/config_entries/flow', { method: 'POST', headers: auth, body: JSON.stringify({ handler: 'glasshaus' }) });
  const added = flow.type === 'form' ? await api(`/api/config/config_entries/flow/${flow.flow_id}`, { method: 'POST', headers: auth, body: '{}' }) : flow;
  test('Glasshaus integration added', added.type === 'create_entry' && added.result?.state === 'loaded', `${added.type}${added.result ? `, ${added.result.state}` : ''}${added.reason ? `, ${added.reason}` : ''}`);
  const again = await api('/api/config/config_entries/flow', { method: 'POST', headers: auth, body: JSON.stringify({ handler: 'glasshaus' }) });
  test('Glasshaus can only be added once', again.type === 'abort', again.reason || again.type);

  await page.goto(`${HA}/config/dashboard`);
  await page.waitForFunction(() => document.querySelector('home-assistant')?.hass?.themes?.themes, null, { timeout: 60000 });
  const haThemes = await page.evaluate(() => Object.keys(document.querySelector('home-assistant').hass.themes.themes));
  const missingItems = THEME_LIST.map(([n]) => n).filter((t) => !haThemes.includes(t));
  test('Glasshaus themes installed by the integration', !missingItems.length && existsSync(join(WORK, 'config', 'themes', 'glasshaus', 'glasshaus.yaml')),
    missingItems.length ? `missing: ${missingItems.join(', ')}` : `${THEME_LIST.length} themes, in themes/glasshaus/`);
  const resourceList = await ws({ type: 'lovelace/resources' });
  const ours = resourceList.filter((r) => /glasshaus/.test(r.url));
  test('One dashboard resource, set by the integration', ours.length === 1 && /^\/glasshaus-files\/[0-9a-f]+\/glasshaus\.js$/.test(ours[0].url),
    ours.map((r) => r.url).join(', ') || 'none');
  const issueList = (await ws({ type: 'repairs/list_issues' })).issues.filter((i) => i.domain === 'glasshaus').map((i) => i.issue_id);
  test('No Glasshaus repair to make', !issueList.length, issueList.join(', ') || 'none');

  // The Glasshaus panel: in the sidebar, its six tabs, and a house setting saved for every device
  await page.goto(`${HA}/glasshaus`);
  const tabs = await page.waitForFunction(() => {
    const find = (r) => { for (const el of r.querySelectorAll('*')) { if (el.localName === 'glasshaus-panel') return el; if (el.shadowRoot) { const x = find(el.shadowRoot); if (x) return x; } } return null; };
    return find(document)?.shadowRoot?.querySelectorAll('nav [role=tab]').length;
  }, null, { timeout: 30000 }).then((h) => h.jsonValue(), () => 0);
  test('Glasshaus panel in the sidebar', tabs === 6, `${tabs} tabs`);
  await ws({ type: 'frontend/set_system_data', key: 'glasshaus', value: { accent: '#e46fa8', shape: 'square' } });
  await page.waitForTimeout(800);
  const applied = await page.evaluate(() => [getComputedStyle(document.documentElement).getPropertyValue('--ghs-accent').trim(), getComputedStyle(document.documentElement).getPropertyValue('--ghs-radius').trim()]);
  test('A house setting applies at once', applied[0] === '#e46fa8' && applied[1] === '12px', applied.join(', ') || 'nothing applied');

  // Home Assistant's own interface, restyled while a Glasshaus theme is on for the whole page (src/shell/shell.ts)
  const shell = async (path) => {
    await page.goto(`${HA}${path}`);
    await page.waitForFunction(() => window.Glasshaus?.shell, null, { timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(2500);
    return page.evaluate(() => { window.Glasshaus?.shell?.refresh(); return window.Glasshaus?.shell?.status() || { active: false, styled: [] }; });
  };
  const everyone = (name) => page.evaluate(async (n) => {
    const hass = document.querySelector('home-assistant').hass;
    await hass.callService('frontend', 'set_theme', { name: n, mode: 'light' });
    await hass.callService('frontend', 'set_theme', { name: n === 'default' ? 'none' : n, mode: 'dark' });
  }, name);
  await ws({ type: 'frontend/set_system_data', key: 'glasshaus', value: null });
  await everyone('Glasshaus Midnight');
  let s = await shell('/config/integrations/dashboard');
  const wantedTags = ['ha-sidebar', 'ha-drawer', 'home-assistant-main', 'hass-tabs-subpage'];
  test('Home Assistant\'s interface in glass with a Glasshaus theme', s.active && wantedTags.every((x) => s.styled.includes(x)) && Object.values(s.parts).every((v) => v === 'on'),
    `styled: ${s.styled.join(', ') || 'nothing'}; ${s.changed?.length ? `changed: ${s.changed.join(', ')}; ` : ''}${Object.entries(s.parts || {}).filter(([, v]) => v !== 'on').map(([k, v]) => `${k} ${v}`).join(', ') || 'all parts on'}`);
  // Home Assistant skips the theme when its configuration arrives after its themes (a matter of milliseconds, at random):
  // here the configuration is held back for a second, and the page must still end up with its theme
  const late = await contextInfo.newPage();
  await late.clock.setFixedTime(HOUR);
  let held = 0;
  await late.routeWebSocket(/\/api\/websocket/, (socket) => {
    const ha = socket.connectToServer(), configs = new Set();
    const list = (m) => { const x = JSON.parse(String(m)); return Array.isArray(x) ? x : [x]; };
    socket.onMessage((m) => { for (const x of list(m)) if (x.type === 'get_config') configs.add(x.id); ha.send(m); });
    ha.onMessage((m) => {
      for (const x of list(m)) {
        if (x.type === 'result' && configs.has(x.id)) { held++; setTimeout(() => socket.send(JSON.stringify(x)), 1000); } else socket.send(JSON.stringify(x));
      }
    });
  });
  await late.goto(`${HA}/config/dashboard`);
  const themed = await late.waitForFunction(() => getComputedStyle(document.documentElement).getPropertyValue('--gh-glass').trim() !== '', null, { timeout: 15000 }).then(() => true, () => false);
  test('The theme is there even when Home Assistant answers in the wrong order', held > 0 && themed, `configuration held back: ${held > 0}; theme applied: ${themed}`);
  await late.close();
  // The sidebar's scroll bar: the browser's one hidden, Glasshaus's thin thumb shown while scrolling, then gone (src/shell/thumb.ts)
  const size = page.viewportSize();
  await page.setViewportSize({ width: 1280, height: 420 }); // a PC window, short enough for the list to scroll
  await page.waitForTimeout(400);
  // The sidebar's shadow root, its list of panels and the thumb, seen from the page
  const thumbState = (scroll = 0) => page.evaluate((by) => {
    const sr = document.querySelector('home-assistant').shadowRoot.querySelector('home-assistant-main').shadowRoot.querySelector('ha-sidebar').shadowRoot;
    window.Glasshaus.shell.refresh();
    const list = sr.querySelector('ha-list-nav.ha-scrollbar');
    if (by) list?.scrollBy(0, by);
    const t = sr.querySelector('.gh-thumb');
    return { thumb: !!t, on: !!t?.classList.contains('on'), native: list ? getComputedStyle(list).scrollbarWidth : 'no list', overflow: list ? list.scrollHeight > list.clientHeight : false };
  }, scroll);
  await thumbState(120);
  await page.waitForTimeout(200);
  const scrolling = await thumbState();
  await page.waitForTimeout(1600);
  const rest = await thumbState();
  test('Sidebar scroll bar: thin, shown while scrolling, then hidden', scrolling.thumb && scrolling.on && !rest.on && scrolling.native === 'none' && scrolling.overflow,
    `while scrolling: ${scrolling.thumb ? (scrolling.on ? 'shown' : 'hidden') : 'no thumb'}; at rest: ${rest.on ? 'shown' : 'hidden'}; browser bar: ${scrolling.native}`);
  await page.setViewportSize(size);
  // Back to the phone layout before opening the sidebar: Home Assistant switches a moment after the resize,
  // and asked too early it would only pin the sidebar of the PC layout
  const drawerIs = (open) => page.waitForFunction((wanted) => {
    const main = document.querySelector('home-assistant').shadowRoot.querySelector('home-assistant-main').shadowRoot;
    const height = main.querySelector('ha-sidebar')?.shadowRoot.querySelector('.title')?.getBoundingClientRect().height || 0;
    return !!main.querySelector('ha-drawer[type="modal"]') && height > 0 === wanted;
  }, open, { timeout: 10000 }).catch(() => {}); // the check below then says what is wrong
  const toggleMenu = () => page.evaluate(() => { document.querySelector('home-assistant').shadowRoot.querySelector('home-assistant-main').dispatchEvent(new CustomEvent('hass-toggle-menu', { bubbles: true, composed: true })); });
  await drawerIs(false);
  // Under a phone's status bar (the companion app draws below it and gives its height): the sidebar's title
  // must be whole and the settings' title bar below the status bar
  await page.evaluate(() => { document.documentElement.style.setProperty('--safe-area-inset-top', '68px'); });
  await toggleMenu();
  await drawerIs(true);
  const underStatusBar = await page.evaluate(() => {
    const find = (r, tag) => { for (const el of r.querySelectorAll('*')) { if (el.localName === tag) return el; const x = el.shadowRoot && find(el.shadowRoot, tag); if (x) return x; } return null; };
    const sr = find(document, 'ha-sidebar').shadowRoot;
    const box = (el) => el.getBoundingClientRect();
    const title = box(sr.querySelector('.title')), menu = box(sr.querySelector('.menu'));
    const bar = box(find(document, 'hass-tabs-subpage').shadowRoot.querySelector('.toolbar-content'));
    return { titleTop: Math.round(title.top), titleBottom: Math.round(title.bottom), menuBottom: Math.round(menu.bottom), barTop: Math.round(bar.top) };
  });
  await toggleMenu();
  await drawerIs(false);
  await page.evaluate(() => { document.documentElement.style.removeProperty('--safe-area-inset-top'); });
  test('Sidebar and settings clear of the phone\'s status bar', underStatusBar.titleTop >= 68 && underStatusBar.titleBottom <= underStatusBar.menuBottom && underStatusBar.barTop >= 68
    && underStatusBar.titleTop <= 68 + 24 && underStatusBar.barTop <= 68 + 4, // right under it: no gap added to the status bar's own
    `status bar 68 px; title ${underStatusBar.titleTop} to ${underStatusBar.titleBottom} in a header ending at ${underStatusBar.menuBottom}; settings bar at ${underStatusBar.barTop}`);
  // Same top on every page, whichever component Home Assistant builds it with: a 60 px glass bar right under the status
  // bar, the content 8 px below it (below the row of tabs, if any), its top fading out once scrolled, the bar still there
  const tops: string[] = [];
  for (const [path, tag, bar, area, tabs] of [
    ['/config/dashboard', 'ha-top-app-bar-fixed', '.row', '.top-app-bar-fixed-adjust', '.sub-row'],
    ['/config/tools/state', 'ha-top-app-bar-fixed', '.row', '.top-app-bar-fixed-adjust', '.sub-row'],
    ['/todo', 'ha-two-pane-top-app-bar-fixed', '.row', '.top-app-bar-fixed-adjust', '.sub-row'],
    ['/config/general', 'hass-subpage', '.toolbar-content', '.content', ''],
    ['/glasshaus', 'glasshaus-panel', 'header', '.scroll', 'nav'],
    ['/config/integrations/dashboard', 'hass-tabs-subpage', '.toolbar-content', '.content', ''], // last: the next check is on this page
  ]) {
    await shell(path);
    await page.evaluate(() => { document.documentElement.style.setProperty('--safe-area-inset-top', '68px'); });
    await page.waitForTimeout(300);
    const wrong = await page.evaluate(async ([tag, bar, area, tabs]) => {
      const find = (r, name) => { for (const el of r.querySelectorAll('*')) { if (el.localName === name) return el; const x = el.shadowRoot && find(el.shadowRoot, name); if (x) return x; } return null; };
      const sr = find(document, tag)?.shadowRoot;
      const title = sr?.querySelector(bar), content = sr?.querySelector(area);
      if (!title || !content) return 'not found';
      const row = tabs ? sr.querySelector(tabs)?.getBoundingClientRect().height || 0 : 0;
      const before = title.getBoundingClientRect(), gap = content.getBoundingClientRect().top - before.bottom - row;
      const out = [];
      if (Math.abs(before.top - 68) > 1 || Math.abs(before.height - 60) > 1) out.push(`bar at ${before.top}, ${before.height} px high`);
      if (Math.abs(gap - 8) > 1) out.push(`gap of ${gap} px`);
      const mask = () => getComputedStyle(content).maskImage;
      if (mask() !== 'none') out.push('faded at rest');
      if (content.scrollHeight - content.clientHeight > 40) {
        content.scrollTo(0, 40);
        await new Promise((r) => { setTimeout(r, 200); });
        if (mask() === 'none') out.push('no fade once scrolled');
        if (title.getBoundingClientRect().top !== before.top) out.push('bar gone once scrolled');
        content.scrollTo(0, 0);
      }
      return out.join(', ');
    }, [tag, bar, area, tabs]);
    if (wrong) tops.push(`${path}: ${wrong}`);
  }
  await page.evaluate(() => { document.documentElement.style.removeProperty('--safe-area-inset-top'); });
  test('Same title bar, gap and fade on every page', !tops.length, tops.join('; ') || 'settings, tools, to-do lists and the Glasshaus panel');
  // The bar of buttons at the bottom of an update's dialog: the release notes scroll under it, and must not show through
  await page.evaluate(() => { document.querySelector('home-assistant').dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: 'update.demo_no_update' }, bubbles: true, composed: true })); });
  const bottomBar = await page.waitForFunction(() => {
    const find = (r, tag) => { for (const el of r.querySelectorAll('*')) { if (el.localName === tag) return el; const x = el.shadowRoot && find(el.shadowRoot, tag); if (x) return x; } return null; };
    const footer = find(document, 'more-info-update')?.shadowRoot?.querySelector('.footer');
    if (!footer) return '';
    window.Glasshaus.shell.refresh();
    return getComputedStyle(footer).backgroundColor;
  }, null, { timeout: 10000 }).then((h) => h.jsonValue(), () => 'not found');
  test('Bottom bar of an update\'s dialog hides the text under it', /^rgb\(/.test(bottomBar), `background: ${bottomBar}`); // rgba(…) is see-through
  await page.keyboard.press('Escape');
  await page.waitForTimeout(600);
  await ws({ type: 'frontend/set_system_data', key: 'glasshaus', value: { shell: { sidebar: false } } });
  await page.waitForTimeout(800);
  s = await page.evaluate(() => { window.Glasshaus.shell.refresh(); return window.Glasshaus.shell.status(); });
  const thumbGone = (await thumbState()).thumb === false;
  test('A part of the interface can be turned off', !s.styled.includes('ha-sidebar') && s.styled.includes('hass-tabs-subpage') && s.parts.sidebar === 'off' && thumbGone, `styled: ${s.styled.join(', ')}${thumbGone ? '' : '; scroll thumb left behind'}`);
  await ws({ type: 'frontend/set_system_data', key: 'glasshaus', value: null });
  await everyone('default');
  s = await shell('/config/integrations/dashboard');
  const classes = await page.evaluate(() => document.documentElement.className);
  test('Home Assistant\'s own interface with its default theme', !s.active && !s.styled.length && !/gh-shell/.test(classes), `styled: ${s.styled.join(', ') || 'nothing'}`);

  // Rooms, for the wizard and the room cards
  const rooms = { 'Living room': ['light.living_room_rgbww_lights', 'media_player.living_room', 'fan.living_room_fan', 'cover.living_room_window', 'climate.hvac'],
    Kitchen: ['light.kitchen_lights', 'media_player.kitchen', 'cover.kitchen_window', 'lock.kitchen_door'], Bedroom: ['light.bed_light', 'media_player.bedroom', 'cover.bedroom_curtains', 'climate.ecobee'] };
  const zones = await ws({ type: 'config/area_registry/list' });
  for (const [name, entityList] of Object.entries(rooms)) {
    const zone = zones.find((z) => z.name.toLowerCase() === name.toLowerCase()) || await ws({ type: 'config/area_registry/create', name: name });
    for (const id of entityList) await ws({ type: 'config/entity_registry/update', entity_id: id, area_id: zone.area_id }).catch(() => {});
  }

  // The demo integration has 54 ppm of carbon monoxide: a real alert, which would sit on every page
  for (const e of (await ws({ type: 'config/entity_registry/list' })).filter((x) => x.platform === 'demo' && /carbon_monoxide/.test(x.entity_id))) {
    await ws({ type: 'config/entity_registry/update', entity_id: e.entity_id, hidden_by: 'user' });
  }

  // Departure sensors, like those of the "Île-de-France Mobilités" integration (missing from the demo integration)
  for (const [i, min] of [3, 7, 12, 18].entries()) {
    await api(`/api/states/sensor.idfm_gare_de_lyon_saint_denis_pleyel_${i}`, { method: 'POST', headers: auth, body: JSON.stringify({
      state: new Date(HOUR.getTime() + min * 60e3).toISOString(),
      attributes: { friendly_name: `Departure ${i + 1}`, device_class: 'timestamp', destination: 'Saint-Denis Pleyel', direction: 'Saint-Denis Pleyel', at_stop: false, platform: '', details: '', status: i === 1 ? 'delayed' : 'onTime' } }) });
  }
  await api('/api/states/binary_sensor.idfm_14_gare_de_lyon', { method: 'POST', headers: auth, body: JSON.stringify({ state: 'off', attributes: { friendly_name: 'Metro 14', device_class: 'problem', severity: 0, description: '' } }) });

  // 3. Resource and test dashboard
  step('Loading the cards');
  await ws({ type: 'lovelace/dashboards/create', url_path: DASHBOARD, title: 'Glasshaus', icon: 'mdi:home', show_in_sidebar: true, require_admin: false, mode: 'storage' });
  const cards = [
    { type: 'custom:glasshaus-header-card', title: 'My home', badges: [{ domain: 'lock', icon: 'mdi:lock-open-variant' }] },
    { type: 'custom:glasshaus-chips-card', chips: [{ temperature: ['sensor.outside_temperature'] }, { domain: 'light' }, { domain: 'person' }, { entity: 'sensor.power_consumption' }] },
    { type: 'custom:glasshaus-weather-card', entity: 'weather.demo_weather_south', show_daily: true, days: 3 },
    { type: 'custom:glasshaus-tile-card', entity: 'light.ceiling_lights' },
    { type: 'custom:glasshaus-tile-card', entity: 'climate.hvac' },
    { type: 'custom:glasshaus-room-card', name: 'Living room', icon: 'mdi:sofa-outline', temperature: 'sensor.outside_temperature', humidity: 'sensor.outside_humidity', active_entity: 'binary_sensor.movement_backyard', buttons: ['light.living_room_rgbww_lights', 'media_player.living_room', 'fan.living_room_fan'] },
    { type: 'custom:glasshaus-media-card', entity: 'media_player.living_room' },
    { type: 'custom:glasshaus-graph-card', entity: 'sensor.power_consumption', secondary_entity: 'sensor.total_energy_kwh', hours: 24 },
    { type: 'custom:glasshaus-alerts-card', open_minutes: 10, battery_threshold: 20 },
    { type: 'custom:glasshaus-transport-card', title: 'Gare de Lyon', lines: [{ line: '14', entity: 'sensor.idfm_gare_de_lyon_saint_denis_pleyel_0', traffic: 'binary_sensor.idfm_14_gare_de_lyon' }] },
    { type: 'custom:glasshaus-setup-card' },
    { type: 'tile', entity: 'cover.living_room_window' },
    { type: 'entities', title: 'Cartes de Home Assistant', entities: ['light.kitchen_lights', 'switch.decorative_lights', 'lock.front_door'] },
    { type: 'custom:glasshaus-nav-card', items: [{ icon: 'mdi:home', path: `/${DASHBOARD}/0`, name: 'Home' }, { icon: 'mdi:cog', path: '/config/dashboard', name: 'Settings' }] },
  ];
  await ws({ type: 'lovelace/config/save', url_path: DASHBOARD, config: { views: [{ title: 'Home', path: '0', cards }] } });

  // Closing a dialog makes Home Assistant go back in the browser's history, a moment later: that can interrupt
  // the page we are opening (ERR_ABORTED). Only that case is tried again, any other error still fails the check.
  const open = async (url: string) => {
    for (let i = 0; ; i++) {
      try { await page.goto(url); return; } catch (e) { if (i >= 2 || !/ERR_ABORTED/.test(e.message)) throw e; await page.waitForTimeout(1000); }
    }
  };
  const openDashboard = async () => {
    await open(VIEW);
    const loaded = await page.waitForFunction(() => window.Glasshaus?.VERSION, null, { timeout: 30000 }).then(() => true, () => false);
    await page.waitForTimeout(2500);
    return loaded;
  };
  const loaded = await openDashboard();
  const version = await page.evaluate(() => window.Glasshaus?.VERSION);
  test('Cards loaded by the integration\'s resource', loaded, loaded ? `glasshaus.js ${version}` : 'glasshaus.js did not load');
  const first = await page.evaluate(countErrorsInPage);
  const expectedGlass = [...new Set(cards.filter((c) => c.type.startsWith('custom:')).map((c) => c.type.slice(7)))];
  const missingCards = expectedGlass.filter((t) => !first.glass.includes(t));
  test(`Test dashboard (${cards.length} cards) without card errors`, !first.errors.length && !missingCards.length,
    [first.errors.length ? `${first.errors.length} with errors: ${first.errors.join('; ')}` : '', missingCards.length ? `not shown: ${missingCards.join(', ')}` : '',
      !first.errors.length && !missingCards.length ? `${first.glass.length} kinds of Glasshaus cards shown` : ''].filter(Boolean).join('; '));

  // The graph card with a real history
  step('History');
  const setHistory = (id, state, attributes = {}) => api(`/api/states/${id}`, { method: 'POST', headers: auth, body: JSON.stringify({ state: String(state), attributes }) });
  for (const [n, o, d] of await testHistory({ page, ws, ha: HA, setState: setHistory })) test(n, o, d);

  // The panel's dashboard settings: view tabs, density, wall tablet mode
  step('Dashboard settings: tabs, density, wall tablet');
  await page.evaluate(() => document.querySelector('home-assistant').hass.callService('frontend', 'set_theme', { name: 'Glasshaus Midnight' }));
  await page.emulateMedia({ colorScheme: 'dark' });
  for (const [n, o, d] of await testSettings(page, ws, HA, OUTPUT)) test(n, o, d);
  await page.setViewportSize(FORMATS.mobile);

  const timedRules = phoneTimes(IMAGE);
  // Appliances: found by themselves, on a smart plug, and their reminders
  step('Appliances and reminders');
  const setState = (id, state, attributes = {}) => api(`/api/states/${id}`, { method: 'POST', headers: auth, body: JSON.stringify({ state: String(state), attributes }) });
  for (const [n, o, d] of await testAppliances({ page, ws, ha: HA, output: OUTPUT, setState })) test(n, o, d);
  for (const [n, o, d] of await testVacuum({ page, ws, ha: HA, output: OUTPUT, setState })) test(n, o, d);
  for (const [n, o, d] of await testPill({ page, ws, ha: HA, output: OUTPUT, setState })) test(n, o, d);
  for (const [n, o, d] of await testVoice({ page, ws, ha: HA, output: OUTPUT, setState })) test(n, o, d);
  for (const [n, o, d] of await testNotifications({ page, ws, ha: HA, output: OUTPUT, setState })) test(n, o, d);

  // Heating: a mode for every thermostat, then everything off and back on
  step('Heating of the house');
  for (const [n, o, d] of await testHeating({ page, ws, ha: HA, output: OUTPUT, setState })) test(n, o, d);

  // Security: a door locked, the alarm on and off with its code, German and Spanish
  for (const [n, o, d] of await testSecurity({ page, ws, ha: HA, output: OUTPUT, setState })) test(n, o, d);

  // House check-up: batteries, silent devices, rooms
  for (const [n, o, d] of await testCheckup({ page, ws, ha: HA, output: OUTPUT, setState })) test(n, o, d);
  // Air quality: advice, notification, purifier
  for (const [n, o, d] of await testAir({ page, ws, ha: HA, output: OUTPUT, setState })) test(n, o, d);

  // Alerts on the phone: a made-up phone, a leak; the timed rules ran meanwhile, beside
  step('Alerts on the phone');
  for (const [n, o, d] of await testPhone({ page, ws, ha: HA, output: OUTPUT, setState, headers: auth })) test(n, o, d);
  for (const [n, o, d] of await timedRules) test(n, o, d);

  // 4. Screenshots and readability
  const photograph = async (themeId, labelText, format, screen, screenName) => {
    const l = await checkReadability(page);
    readability.push({ theme: labelText, screen: `${format} · ${screenName}`, total: l.total, unreadable: l.unreadable.length, weak: l.weak.length, details: l.unreadable, toWatch: l.weak });
    const removeOne = l.unreadable.length ? await outline(page, l.unreadable) : null;
    const file = `${format}-${themeId}-${screen}.jpg`;
    await page.screenshot({ path: join(OUTPUT, file), type: 'jpeg', quality: 80, animations: 'disabled' });
    if (removeOne) await removeOne();
    screenshots.push({ file, theme: labelText, format, screen: screenName, unreadable: l.unreadable.length });
  };
  const openInfo = (id) => page.evaluate((e) => document.querySelector('home-assistant').dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: e }, bubbles: true, composed: true })), id);
  const errorsByTheme = [];
  for (const [themeId, name, schema, labelText] of THEMES) {
    step(`Screenshots and readability: ${labelText}`);
    await page.emulateMedia({ colorScheme: schema as 'light' | 'dark' });
    await page.evaluate((name) => document.querySelector('home-assistant').hass.callService('frontend', 'set_theme', { name }), name);
    const full = FULL.includes(name);
    for (const [format, size] of Object.entries(FORMATS)) {
      if (!full && format !== 'mobile') continue;
      await page.setViewportSize(size);
      await openDashboard();
      const { errors } = await page.evaluate(countErrorsInPage);
      if (errors.length) errorsByTheme.push(`${labelText} ${format}: ${errors.length}`);
      await photograph(themeId, labelText, format, '1-dashboard', 'dashboard');
      if (format === 'mobile') {
        await page.mouse.move(200, 500); await page.mouse.wheel(0, 1500); await page.waitForTimeout(900);
        await photograph(themeId, labelText, format, '2-dashboard-more', 'dashboard (continued)');
      }
      await openInfo('climate.hvac'); await page.waitForTimeout(1500);
      await photograph(themeId, labelText, format, '3-dialog', 'device dialog');
      await page.keyboard.press('Escape');
      if (full && format === 'mobile') {
        await open(`${HA}/config/entities`); await page.waitForTimeout(2500);
        await page.locator('ha-dropdown ha-icon-button, ha-button-menu ha-icon-button, ha-md-button-menu ha-icon-button').last().click({ timeout: 4000 }).catch(() => {});
        await page.waitForTimeout(900);
        await photograph(themeId, labelText, format, '4-settings', 'settings and menu');
        await page.keyboard.press('Escape');
        await openPicker(page, VIEW).catch(() => {});
        await page.locator('hui-card-picker .card').filter({ hasText: 'Glasshaus · Room' }).first().locator('button.overlay').click({ timeout: 8000 }).catch(() => {});
        await page.waitForTimeout(2000);
        await photograph(themeId, labelText, format, '5-editor', 'card editor');
        await page.keyboard.press('Escape'); await page.waitForTimeout(400);
      }
    }
  }
  test('No card with errors, in every theme and format', !errorsByTheme.length, errorsByTheme.join('; ') || `${THEMES.length} looks, ${THEME_LIST.length} themes`);

  // Calendar and tasks: a local calendar and a local list, for real
  step('Calendar and tasks');
  for (const [n, o, d] of await testCalendar({ page, ws, ha: HA, output: OUTPUT })) test(n, o, d);

  // 5. Real actions (Midnight, mobile)
  step('Real actions');
  await page.setViewportSize(FORMATS.mobile);
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.evaluate(() => document.querySelector('home-assistant').hass.callService('frontend', 'set_theme', { name: 'Glasshaus Midnight' }));
  await openDashboard();
  for (const [n, o, d] of await testActions(page, stateObj)) test(n, o, d);

  // The automatic dashboard
  step('Automatic dashboard');
  for (const [n, o, d] of await testAutomatic({ page, ws, ha: HA, output: OUTPUT })) test(n, o, d);

  // 6. Editor and wizard
  if (!QUICK) {
    step('Visual editor and setup wizard');
    for (const [n, o, d] of await testEditor(page, VIEW, ws, DASHBOARD)) test(n, o, d);
    // Home Assistant's theme for everyone: the wizard's last screen offers a Glasshaus one
    await page.evaluate(() => document.querySelector('home-assistant').hass.callService('frontend', 'set_theme', { name: 'default' }));
    await page.emulateMedia({ colorScheme: 'light' });
    const result = await testAssistant(page, VIEW, ws, () => page.evaluate(countErrorsInPage));
    for (const [n, o, d] of result) test(n, o, d);
    if (result.every(([, o]) => o)) {
      await page.evaluate(() => document.querySelector('home-assistant').hass.callService('frontend', 'set_theme', { name: 'Glasshaus Midnight' }));
      await page.waitForTimeout(1500);
      await photograph('midnight-light', 'Midnight (light)', 'mobile', '6-wizard', 'dashboard created by the wizard');
    }
  }
  const unreadableCount = readability.reduce((s, x) => s + x.unreadable, 0);
  test('Readability: no unreadable text', !unreadableCount, unreadableCount ? `${unreadableCount} unreadable texts (circled in red on the screenshots)` : `${readability.reduce((s, x) => s + x.total, 0)} texts measured on ${readability.length} screens`);
  test('Browser console has no Glasshaus-related error', !consoleErrors.length, [...new Set(consoleErrors)].slice(0, 5).join('; '));
  await chrome.close();
} catch (e) {
  test('Run', false, e.message.split('\n')[0]);
}
await endIdx();
