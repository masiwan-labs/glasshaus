// The alerts sent to phones (custom_components/glasshaus/house.py) must say what the pages say (src/core/air.ts, alerts.ts,
// shell/toasts.ts): both read the same made-up houses, and their answers are compared.
import { spawnSync } from 'node:child_process';
import { adviceHint, airAlert, houseAir, measureText } from '../src/core/air.ts';
import { houseAlerts, isDoorbell } from '../src/core/alerts.ts';
import { findAppliances, forgetCycles, isBusy, mainEntity, statusOf } from '../src/core/appliances.ts';
import { FR } from '../src/core/i18n-fr.ts';
import { DICTIONARIES, LANGUAGES, type Language } from '../src/core/i18n.ts';
import { setLanguage } from '../src/core/i18n.ts';
import type { Hass } from '../src/types.ts';
import { cold, co2, house, humidity, pm, purifier, sensor, weather, window, type Entity } from './lib/made-up-houses.ts';

const binary = (id: string, state: string, device_class?: string): Entity => [`binary_sensor.${id}`, state, device_class ? { device_class } : {}];
const co = (v: number) => sensor('bedroom_co', v, 'carbon_monoxide', 'ppm');
const word = (id: string, state: string, friendly_name = '', device?: string, more: Record<string, unknown> = {}): Entity => [`sensor.${id}`, state, { friendly_name, ...more }, device ? { device_id: device } : {}];
const watts = (id: string, v: number, name = '', unit = 'W'): Entity => word(id, String(v), name, undefined, { device_class: 'power', unit_of_measurement: unit });
/** Devices of the houses below */
const DEVICES = { miele: { name: 'Lave-vaisselle Miele' }, lg: { name: 'LG Washer' }, hc: { name: 'Dryer' }, plug: { name: 'Prise du lave-linge' }, fridge: { name: 'Fridge' } };
const HOUSES: Record<string, Entity[]> = {
  'good air': [co2(650), cold], 'fair air': [co2(999), cold], 'stale air': [co2(1000), window('off'), cold], 'stale air, mild': [co2(1240), weather(18, 50)],
  'window open': [co2(1400), window('on'), cold], 'aired': [co2(600), window('on'), cold], 'pollution outside': [co2(1600), pm(60, 'garden'), cold],
  'window open on pollution': [co2(600), window('on'), pm(60, 'garden'), cold], 'particles, window open, worse outside': [pm(50), window('on'), pm(48, 'garden')],
  'particles, window open, cleaner outside': [pm(50), window('on'), pm(5, 'garden')], 'purifier off': [pm(50), purifier('off'), cold], 'purifier on': [pm(50), purifier('on'), cold],
  'purifier unavailable': [pm(50), purifier('unavailable'), cold], 'particles, cleaner outside': [pm(50), pm(8, 'garden'), cold], 'particles, no better outside': [pm(50), pm(48, 'garden')],
  'window first': [co2(1700), pm(50), purifier('off'), cold], 'damp only': [co2(600), humidity(85), cold], 'gas': [co(60), pm(60, 'garden')], 'a little gas': [co(12.5), pm(60, 'garden')],
  'VOC in ppb': [sensor('voc', 300, 'volatile_organic_compounds_parts', 'ppb')], 'radon in pCi/L': [sensor('radon', 9, 'radon', 'pCi/L')], 'NO₂': [sensor('no2', 80, 'nitrogen_dioxide', 'µg/m³')],
  'no value': [co2('unavailable'), co2('unknown', 'kitchen')], 'no room': [co2(1300, null)], 'two rooms': [co2(1300), co2(1600, 'kitchen'), cold],
  'a station': [['sensor.paris_pm25', '90', { device_class: 'pm25' }, { platform: 'waqi' }], co2(1300)],
  'dangers': [binary('sink', 'on', 'moisture'), binary('smoke', 'on', 'smoke'), binary('gas', 'on', 'gas'), binary('co', 'on', 'carbon_monoxide'), binary('safe', 'on', 'safety'),
    binary('fine', 'off', 'moisture'), binary('lost', 'unavailable', 'smoke'), binary('washer', 'on', 'problem'), binary('move', 'on', 'motion'), ['lock.door', 'jammed'], ['lock.back', 'locked']],
  'left open': [binary('door', 'on', 'door'), binary('window', 'on', 'window'), binary('garage', 'on', 'garage_door'), binary('hatch', 'on', 'opening'), binary('shut', 'off', 'door'),
    ['cover.garage', 'open', { device_class: 'garage' }], ['cover.gate', 'open', { device_class: 'gate' }], ['cover.blind', 'open', { device_class: 'blind' }], ['lock.door', 'unlocked'], ['lock.back', 'locked']],
  'machine on a plug': [watts('washing_machine_power', 1850, 'Washing machine Power'), watts('dishwasher_power', 2, 'Dishwasher power'), watts('dryer_power', 1.2, 'Tumble dryer', 'kW'), watts('fridge_power', 90)],
  'connected machines': [word('lg_state', 'Rinsing', 'LG state', 'lg'), word('lg_remaining_time', '1:12', 'LG left', 'lg'), word('dw_operation_state', 'BSH.Common.EnumType.OperationState.Finished', '', 'miele'),
    word('dw_door_state', 'closed', '', 'miele'), word('dryer_status', 'delayed start', 'x', 'hc'), word('dryer_program', 'Cotton', 'x', 'hc'), word('fridge_status', 'running', 'x', 'fridge')],
  'a plug and its template': [word('washing_machine_state', 'off'), watts('washing_machine_power', 900)], 'machine, words we do not know': [word('lave_linge_etat', 'Blubb'), word('lave_linge_temps_restant', '1h20')],
  'an odd name': [word('lave_vaisselle', 'En pause', 'Lave-vaisselle'), word('hair_dryer_status', 'on'), word('window_washer_status', 'running')], 'French plug': [['sensor.prise_4_power', '700', { device_class: 'power', friendly_name: 'Prise 4' }, { device_id: 'plug' }]],
  'only a time or a progress': [word('washer_remaining', '42', 'Washer remaining', undefined, { unit_of_measurement: 'min' }), word('dishwasher_progress', '100', '', undefined, { unit_of_measurement: '%' })],
  'an end time': [word('washer_finish_time', new Date(Date.now() + 3e6).toISOString(), 'Washer', undefined, { device_class: 'timestamp' }), word('dishwasher_end_time', new Date(Date.now() - 3e6).toISOString(), 'Dishwasher', undefined, { device_class: 'timestamp' })],
  'running contact, lost machine': [['binary_sensor.washer_running', 'on', { device_class: 'running' }], word('dryer_state', 'unavailable'), ['sensor.dishwasher_state', 'Run', {}, { entity_category: 'config' }]],
  'doorbells': [['event.front', 'x', { device_class: 'doorbell' }], ['event.sonnette', 'x'], ['event.doorbell_motion', 'x', { device_class: 'motion' }], ['event.button', 'x', { device_class: 'button' }],
    binary('doorbell', 'off'), binary('doorbell_battery', 'off'), binary('front_doorbell', 'off', 'occupancy'), binary('doorbell_door', 'off', 'door')],
};

const python = spawnSync('python3', [new URL('lib/phone-rules.py', import.meta.url).pathname], { input: JSON.stringify(Object.values(HOUSES).map((l) => ({ ...house(...l), devices: DEVICES }))), encoding: 'utf8' });
if (python.error || python.status !== 0) { console.error(`✗ Phone alerts: python3 could not read the houses\n${python.error?.message || python.stderr}`); process.exit(1); }
const { houses, texts } = JSON.parse(python.stdout);

const speak = (language: Language) => setLanguage({ language, locale: { language } } as unknown as Hass);
/** The same text in every language */
const inEach = (text: () => string) => { const out = Object.fromEntries(LANGUAGES.map((l) => { speak(l); return [l, text().replace(/\s/g, ' ')]; })); speak('fr'); return out; };
speak('fr');
let failed = 0;
const same = (what: string, phone: unknown, page: unknown) => { if (JSON.stringify(phone) !== JSON.stringify(page)) { failed += 1; console.error(`✗ ${what}: the phone says ${JSON.stringify(phone)}, the page ${JSON.stringify(page)}`); } };
const spaces = (s: string) => s.replace(/\s/g, ' ');
Object.entries(HOUSES).forEach(([name, list], i) => {
  const h = { ...house(...list), devices: DEVICES } as unknown as Hass, { rooms, out } = houseAir(h);
  const asked = rooms.flatMap((x) => { const a = airAlert(x); return a ? [{ x, a }] : []; });
  const air = asked.map(({ x, a }) => [x.room.id, a.kind, a.because!.entity, a.device ?? null, inEach(() => measureText(a.because!))]).sort();
  same(`${name}, air`, houses[i].air.map((r: string[]) => [...r.slice(0, 4), Object.fromEntries(Object.entries(r[4]).map(([l, s]) => [l, spaces(s)]))]), air);
  const open = asked.find(({ a }) => a.kind === 'open');
  same(`${name}, how long`, houses[i].how_long && FR[houses[i].how_long], open ? adviceHint('open', out) : null);
  const alerts = houseAlerts(h, { air: false, open_minutes: 0 });
  same(`${name}, dangers`, houses[i].dangers, alerts.filter((a) => a.sev === 'critical').map((a) => a.id).sort());
  same(`${name}, left open`, houses[i].open, alerts.filter((a) => a.sev === 'warning' && !/problem|washer/.test(a.id)).map((a) => a.id).sort());
  forgetCycles();
  const machines = findAppliances(h).map((a) => {
    const s = statusOf(h, a);
    return [a.kind, a.name, mainEntity(a), s.phase === 'unknown' || s.phase === 'waiting' ? null : isBusy(s)];
  }).sort((a, b) => (a[2]! < b[2]! ? -1 : 1));
  same(`${name}, machines`, houses[i].machines, machines);
  same(`${name}, doorbells`, houses[i].bells, Object.values(h.states).filter((s) => isDoorbell(s.entity_id, s.attributes)).map((s) => s.entity_id).sort());
});
for (const [lang, words] of Object.entries(texts as Record<string, Record<string, string>>)) {
  const page = DICTIONARIES[lang as Language]!;
  for (const [en, said] of Object.entries(words)) if (page[en] !== undefined) same(`"${en}" in ${lang}`, said, page[en]);
}

if (failed) { console.error(`✗ Phone alerts: ${failed} differences with the pages`); process.exit(1); }
console.log(`✓ Phone alerts: the same as on the pages in ${Object.keys(HOUSES).length} houses`);
