// Tests which actions ask a question first (src/core/confirm.ts), without a browser: a small made-up house.
import { confirmMode, riskOf, safeCall, type Call } from '../src/core/confirm.ts';
import { parseHouse } from '../src/core/settings.ts';
import { house } from './lib/made-up-houses.ts';

let failed = 0, count = 0;
const is = (what: string, got: unknown, wanted: unknown) => { count += 1; if (JSON.stringify(got) !== JSON.stringify(wanted)) { failed += 1; console.error(`✗ ${what}: ${JSON.stringify(got)}, expected ${JSON.stringify(wanted)}`); } };

const h = house(['lock.front', 'locked', {}, { area_id: 'kitchen' }], ['cover.garage', 'closed', { device_class: 'garage' }, { area_id: 'garden' }],
  ['cover.gate', 'open', { device_class: 'gate', current_position: 40 }, { device_id: 'gate' }], ['cover.blind', 'closed', { device_class: 'blind' }, { area_id: 'kitchen' }],
  ['alarm_control_panel.home', 'armed_away'], ['light.lamp', 'off'], ['cover.moving', 'closing', { device_class: 'garage' }], ['cover.lost', 'unavailable', { device_class: 'garage' }]);
const risk = (domain: string, service: string, data: Record<string, unknown> = {}) => { const r = riskOf(h, [domain, service, data]); return r && [r.kind, ...r.ids]; };

/* What opens the home */
is('unlock', risk('lock', 'unlock', { entity_id: 'lock.front' }), ['unlock', 'lock.front']);
is('open the latch', risk('lock', 'open', { entity_id: 'lock.front' }), ['open', 'lock.front']);
is('unlock an area', risk('lock', 'unlock', { area_id: 'kitchen' }), ['unlock', 'lock.front']);
is('unlock something unknown', risk('lock', 'unlock', { label_id: 'nowhere' }), ['unlock']);
is('open the garage', risk('cover', 'open_cover', { entity_id: ['cover.garage', 'cover.blind'] }), ['open', 'cover.garage']);
is('toggle a closed garage', risk('cover', 'toggle', { entity_id: 'cover.garage' }), ['open', 'cover.garage']);
is('toggle a garage in an unknown state', risk('cover', 'toggle', { entity_id: 'cover.lost' }), ['open', 'cover.lost']);
is('toggle through homeassistant', risk('homeassistant', 'toggle', { entity_id: 'light.lamp, cover.garage' }), ['open', 'cover.garage']);
is('turn everything on', risk('homeassistant', 'turn_on', { entity_id: 'all' }), ['open', 'cover.garage', 'cover.gate', 'cover.moving', 'cover.lost']);
is('a device', risk('cover', 'open_cover', { device_id: 'gate' }), ['open', 'cover.gate']);
is('open wider', risk('cover', 'set_cover_position', { entity_id: 'cover.gate', position: 80 }), ['open', 'cover.gate']);
is('alarm off', risk('alarm_control_panel', 'alarm_disarm', { entity_id: 'alarm_control_panel.home' }), ['disarm', 'alarm_control_panel.home']);

/* What doesn't */
is('lock', risk('lock', 'lock', { entity_id: 'lock.front' }), null);
is('close the garage', risk('cover', 'close_cover', { entity_id: 'cover.garage' }), null);
is('toggle an open gate', risk('cover', 'toggle', { entity_id: 'cover.gate' }), null);
is('toggle a garage that is closing: it stops', risk('cover', 'toggle', { entity_id: 'cover.moving' }), null);
is('close a little', risk('cover', 'set_cover_position', { entity_id: 'cover.gate', position: 10 }), null);
is('a blind', risk('cover', 'open_cover', { entity_id: 'cover.blind' }), null);
is('a light', risk('homeassistant', 'toggle', { entity_id: 'light.lamp' }), null);
is('alarm on', risk('alarm_control_panel', 'alarm_arm_away', { entity_id: 'alarm_control_panel.home' }), null);

/* The `confirmation` option of an action, as in Home Assistant */
h.user = { id: 'sam' };
is('no option', confirmMode(h, undefined), 'auto');
is('true', confirmMode(h, true), 'ask');
is('false', confirmMode(h, false), 'never');
is('a text', confirmMode(h, { text: 'Really?' }), 'ask');
is('someone exempted', confirmMode(h, { exemptions: [{ user: 'sam' }] }), 'never');
is('someone else exempted', confirmMode(h, { exemptions: [{ user: 'alex' }] }), 'ask');

/* Running it */
const ran: Call[] = [];
h.callService = async (...c) => { ran.push(c as Call); };
await safeCall(h, ['lock', 'lock', { entity_id: 'lock.front' }]);
await safeCall(h, ['lock', 'unlock', { entity_id: 'lock.front' }], true);
is('runs at once: harmless, or already confirmed', ran.map((c) => c[1]), ['lock', 'unlock']);

/* The house's setting: on unless turned off */
is('on by default', [parseHouse({}).confirm, parseHouse({ confirm: 'x' }).confirm, parseHouse({ confirm: false }).confirm], [true, true, false]);

if (failed) { console.error(`\n${failed} of ${count} confirmation checks failed`); process.exit(1); }
console.log(`✓ Sensitive actions: ${count} checks`);
