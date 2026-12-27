// Tests "Report a problem" (src/core/report.ts), without a browser: the device's name, what the form receives, and that nothing personal goes in.
import { readFileSync } from 'node:fs';
import * as yaml from 'js-yaml';
import { deviceText, reportFacts, reportUrl } from '../src/core/report.ts';
import { VERSION } from '../src/version.ts';

let failed = 0, count = 0;
const is = (what: string, got: unknown, wanted: unknown) => { count += 1; if (JSON.stringify(got) !== JSON.stringify(wanted)) { failed += 1; console.error(`✗ ${what}: ${JSON.stringify(got)}, expected ${JSON.stringify(wanted)}`); } };
const chrome = 'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0';
const windows = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${chrome} Safari/537.36`;
const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15';
const phone = `Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AB1; wv) ${chrome} Mobile Safari/537.36`;
const name = (userAgent: string, app = false, maxTouchPoints = 0) => deviceText({ userAgent, maxTouchPoints }, app);

is('Chrome on Windows', name(windows), 'Windows, Chrome 143');
is('Edge, which also says Chrome', name(`${windows} Edg/143.0.0.0`), 'Windows, Edge 143');
is('Samsung Internet', name(`Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36`), 'Android, Samsung Internet 28');
is('Firefox on Linux', name('Mozilla/5.0 (X11; Linux x86_64; rv:145.0) Gecko/20100101 Firefox/145.0'), 'Linux, Firefox 145');
is('Safari on a Mac', name(mac), 'Mac, Safari 18.2');
is('An iPad, which says it is a Mac', name(mac, false, 5), 'iPad, Safari 18.2');
is('The app on an iPhone', name('Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148', true), 'iPhone, Home Assistant app');
is('The app on Android, without the phone\'s model', name(phone, true), 'Android, Home Assistant app (Chrome 143)');
is('An unknown browser', name('Something'), '');

const hass = (theme: string, darkMode = true): any => ({ config: { version: '2026.12.3', location_name: 'Villa Secret', latitude: 48.1 }, themes: { theme, darkMode }, user: { name: 'Secret', is_admin: true }, states: { 'light.secret': { state: 'on' } } });
const facts = (theme: string, dark = true) => reportFacts(hass(theme, dark), { userAgent: windows }, false);
is('What is filled in', facts('Glasshaus Dune'), { version: VERSION, 'ha-version': '2026.12.3', theme: 'Glasshaus Dune (dark)', device: 'Windows, Chrome 143' });
is('Home Assistant\'s own theme', facts('default', false).theme, 'Home Assistant (light)');
is('A home-made theme keeps its name to itself', facts('Secret family theme').theme, 'Another theme (dark)');

const url = new URL(reportUrl(facts('Secret family theme')));
is('The address of the form', url.origin + url.pathname, 'https://github.com/masiwan-labs/glasshaus/issues/new');
is('Nothing personal in the address', /secret|48\.1/i.test(url.href), false);
is('An unknown fact is left out', new URL(reportUrl({ ...facts('default'), device: '' })).searchParams.has('device'), false);
/* A field renamed in the form would silently stop being filled in; only text fields are documented to be */
const form = yaml.load(readFileSync(new URL('../.github/ISSUE_TEMPLATE/bug.yml', import.meta.url), 'utf8')) as any;
for (const key of [...url.searchParams.keys()].filter((k) => k !== 'template')) is(`The form's "${key}" field`, form.body.find((f: any) => f.id === key)?.type, 'input');

if (failed) { console.error(`${failed} of ${count} report tests failed`); process.exit(1); }
console.log(`✓ Report a problem: ${count} checks`);
