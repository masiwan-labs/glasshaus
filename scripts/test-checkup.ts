// Tests the house check-up (src/core/checkup.ts) and the lines it gives the Alerts card, without a browser: small made-up houses.
import { houseAlerts } from '../src/core/alerts.ts';
import { checkup, type CheckOptions } from '../src/core/checkup.ts';
import { parseHouse } from '../src/core/settings.ts';
import type { Hass } from '../src/types.ts';
import { house, type Entity } from './lib/made-up-houses.ts';

let failed = 0, count = 0;
const is = (what: string, got: unknown, wanted: unknown) => { count += 1; if (JSON.stringify(got) !== JSON.stringify(wanted)) { failed += 1; console.error(`✗ ${what}: ${JSON.stringify(got)}, expected ${JSON.stringify(wanted)}`); } };

type Device = [name: string, area: string | null, ...entities: Entity[]];
/** Devices with their entities; everything changed `ago` minutes ago */
const make = (devices: Device[], { ago = 180, loose = [], service = [] }: { ago?: number; loose?: Entity[]; service?: string[] } = {}): Hass => {
  const h = house(...loose, ...devices.flatMap(([name, , ...list]) => list.map(([id, state, a, e]): Entity => [id, state, a, { device_id: name, ...e }])));
  h.devices = Object.fromEntries(devices.map(([name, area]) => [name, { id: name, name, area_id: area, entry_type: service.includes(name) ? 'service' : null }]));
  Object.values(h.states).forEach((st) => { st.last_changed = new Date(Date.now() - ago * 60e3).toISOString(); });
  return h;
};
const cell = (id: string, v: number | string, e = {}): Entity => [`sensor.${id}_battery`, v, { device_class: 'battery', unit_of_measurement: '%' }, { entity_category: 'diagnostic', ...e }];
const door = (id: string, state = 'off'): Entity => [`binary_sensor.${id}`, state, { device_class: 'door' }];
const low = (h: Hass, o?: CheckOptions) => checkup(h, o).low.map((b) => `${b.name} ${b.level}`);
const silent = (h: Hass, o?: CheckOptions) => checkup(h, o).silent.map((x) => x.name);
const homeless = (h: Hass, o?: CheckOptions) => checkup(h, o).homeless.map((x) => `${x.name} ${x.guess ?? '-'}`);

/* Batteries */
const cells = make([['Front', 'kitchen', door('front'), cell('front', 12)], ['Back', 'kitchen', door('back'), cell('back', 5)], ['Attic', 'kitchen', door('attic'), cell('attic', 20)]]);
is('low batteries, the weakest first; 20% is not low', low(cells), ['Back 5', 'Front 12']);
is('all the batteries', checkup(cells).batteries.length, 3);
is('another threshold', low(cells, { battery_threshold: 10 }), ['Back 5']);
is('a battery left out', low(cells, { battery_exclude: ['sensor.back_battery'] }), ['Front 12']);
is('a sensor that only says "low"', low(make([['Remote', 'kitchen', door('r'), ['binary_sensor.remote_battery', 'on', { device_class: 'battery' }]]])), ['Remote null']);
is('two batteries in one device: the weakest', low(make([['Pair', 'kitchen', door('p'), cell('left', 15), cell('right', 9)]])), ['Pair 9']);
is('a hidden battery sensor counts', low(make([['Front', 'kitchen', door('front'), cell('front', 12, { hidden: true })]])), ['Front 12']);
is('a remote that only has a battery', low(make([['Remote', 'kitchen', cell('remote', 3)]])), ['Remote 3']);
is('an unknown level is not low', low(make([['Front', 'kitchen', door('front'), cell('front', 'unknown')]])), []);
is('a phone charges', low(make([['Phone', null, cell('phone', 9, { platform: 'mobile_app' })]])), []);
is('a robot charges', low(make([['Robot', 'kitchen', ['vacuum.robot', 'docked'], cell('robot', 9)]])), []);
is('a car charges', low(make([['Car', 'kitchen', cell('car', 9), ['device_tracker.car', 'home'], ['binary_sensor.car_charging', 'off', { device_class: 'battery_charging' }]]])), []);
const camera = (charging: string) => low(make([['Camera', 'kitchen', cell('camera', 9), ['binary_sensor.camera_charging', charging, { device_class: 'battery_charging' }]]]));
is('a rechargeable camera, not charging: told', camera('off').length, 1);
is('a rechargeable camera, charging: left out', camera('on'), []);
is('a battery without a device', low(make([], { loose: [['sensor.template_battery', 8, { device_class: 'battery', unit_of_measurement: '%', friendly_name: 'Shed' }]] })), ['Shed 8']);

/* Silent devices */
const lost = (ago?: number) => make([['Shutter', 'kitchen', ['cover.shutter', 'unavailable'], cell('shutter', 'unavailable')], ['Lamp', 'kitchen', ['light.lamp', 'off']]], { ago });
is('silent for three hours', silent(lost()), ['Shutter']);
is('silent for ten minutes: a restart, a passing cut', silent(lost(10)), []);
is('one entity still answers', silent(make([['Plug', 'kitchen', ['switch.plug', 'unavailable'], ['sensor.plug_power', 3, { device_class: 'power' }]]])), []);
is('a TV switched off', silent(make([['TV', 'kitchen', ['media_player.tv', 'unavailable']]])), []);
is('ignored', silent(lost(), { ignored: ['Shutter'] }), []);
is('left out by its entity', silent(lost(), { exclude: ['cover.shutter'] }), []);
is('silent: its battery is not known', checkup(lost()).batteries.length, 0);

/* Devices without a room */
const nowhere = make([['Kitchen plug', null, ['switch.a', 'on']], ['Bulb', null, ['light.b', 'on']], ['Lamp', 'bedroom', ['light.c', 'on']]]);
is('without a room, the room guessed from the name comes first', homeless(nowhere), ['Kitchen plug kitchen', 'Bulb -']);
is('left without a room', homeless(nowhere, { ignored: ['Bulb'] }), ['Kitchen plug kitchen']);
is('its entity has a room', homeless(make([['Bulb', null, ['light.b', 'on', {}, { area_id: 'bedroom' }]]])), []);
is('a phone has no room', homeless(make([['Phone', null, ['sensor.phone_steps', 9, {}, { platform: 'mobile_app' }]]])), []);
is('an online service is not a device', checkup(make([['Weather', null, ['sensor.forecast', 9]]], { service: ['Weather'] })).total, 0);
is('only diagnostics: nothing to place', homeless(make([['Bridge', null, ['sensor.bridge_uptime', 9, {}, { entity_category: 'diagnostic' }]]])), []);

/* The Alerts card */
const said = (h: Hass, o = {}) => houseAlerts(h, o).filter((a) => a.checkup).map((a) => [a.id, a.title, a.sub]);
is('alert: one line for the batteries', said(cells), [['sensor.back_battery', '2 batteries to change', 'Back, Front']]);
is('alert: a single battery keeps its level', said(cells, { battery_threshold: 10 }), [['sensor.back_battery', 'Low battery · 5%', 'Back']]);
is('alert: a silent device', said(lost()), [['cover.shutter', '1 device no longer answers', 'Shutter']]);
is('alerts turned off', [...said(cells, { batteries: false }), ...said(lost(), { silent: false })], []);

/* The house's settings */
is('ignored devices: only texts, once each', parseHouse({ ignored: ['a', 3, 'a', null, 'b'] }).ignored, ['a', 'b']);
is('nothing ignored at first', parseHouse(null).ignored, []);

if (failed) { console.error(`✗ House check-up: ${failed} of ${count} failed`); process.exit(1); }
console.log(`✓ House check-up: ${count} situations`);
