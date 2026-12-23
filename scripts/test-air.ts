// Tests the advice on the air of the rooms (src/core/air.ts), without a browser: small made-up houses, and what each asks for.
import { airAlert, airRooms, hasAir, measure, outsideAir, roomAir } from '../src/core/air.ts';
import { houseAlerts } from '../src/core/alerts.ts';
import type { Hass, HassEntity } from '../src/types.ts';

type Entity = [id: string, state: string | number, attributes?: Record<string, unknown>, entry?: Record<string, unknown>];
const sensor = (id: string, state: string | number, device_class: string, unit: string, area: string | null = 'bedroom', device = id): Entity =>
  [`sensor.${id}`, state, { device_class, unit_of_measurement: unit }, { area_id: area, device_id: device }];
const co2 = (v: number | string, area: string | null = 'bedroom') => sensor(`${area}_co2`, v, 'carbon_dioxide', 'ppm', area);
const pm = (v: number, area: string | null = 'bedroom') => sensor(`${area}_pm25`, v, 'pm25', 'µg/m³', area, `${area}_purifier`);
const humidity = (v: number, area = 'bedroom') => sensor(`${area}_humidity`, v, 'humidity', '%', area);
const window = (state: 'on' | 'off'): Entity => ['binary_sensor.bedroom_window', state, { device_class: 'window' }, { area_id: 'bedroom' }];
const purifier = (state: string): Entity => ['fan.bedroom_purifier', state, {}, { area_id: 'bedroom', device_id: 'bedroom_purifier' }];
const weather = (temperature: number, h: number): Entity => ['weather.home', 'cloudy', { temperature, humidity: h, temperature_unit: '°C' }];
const now = new Date().toISOString();
const house = (...list: Entity[]) => ({
  states: Object.fromEntries(list.map(([id, state, attributes = {}]) => [id, { entity_id: id, state: String(state), attributes, last_changed: now, last_updated: now } as HassEntity])),
  entities: Object.fromEntries(list.map(([id, , , entry = {}]) => [id, { entity_id: id, ...entry }])),
  areas: Object.fromEntries([['bedroom', 'Bedroom'], ['kitchen', 'Kitchen'], ['garden', 'Garden']].map(([area_id, name]) => [area_id, { area_id, name }])), devices: {},
}) as unknown as Hass;
const cold = weather(5, 80);

let failed = 0, count = 0;
const is = (what: string, got: unknown, wanted: unknown) => { count += 1; if (JSON.stringify(got) !== JSON.stringify(wanted)) { failed += 1; console.error(`✗ ${what}: ${JSON.stringify(got)}, expected ${JSON.stringify(wanted)}`); } };
const bedroom = (h: Hass) => roomAir(h, airRooms(h).find((r) => r.id === 'bedroom')!, outsideAir(h));
const advice = (...list: Entity[]) => bedroom(house(...list)).advice?.kind;

is('good air: nothing to say', advice(co2(650), cold), undefined);
is('fair air: nothing to do yet', advice(co2(999), cold), undefined);
is('stale air: open', advice(co2(1000), window('off'), cold), 'open');
is('window already open', advice(co2(1400), window('on'), cold), 'opened');
is('aired, cold outside: close', advice(co2(600), window('on'), cold), 'close');
is('aired, mild outside: leave it open', advice(co2(600), window('on'), weather(21, 50)), undefined);
is('stale air, pollution outside: briefly', advice(co2(1600), pm(60, 'garden'), cold), 'brief');
is('good air, window open on pollution: close', advice(co2(600), window('on'), pm(60, 'garden'), cold), 'shut');
is('particles, purifier off', advice(pm(50), purifier('off'), cold), 'purify');
is('particles, purifier running', advice(pm(50), purifier('on'), cold), 'purifying');
is('particles, no purifier, cleaner outside', advice(pm(50), pm(8, 'garden'), cold), 'open');
is('particles, no purifier, no better outside', advice(pm(50), pm(48, 'garden'), cold), undefined);
is('particles and stale air: the window first', advice(co2(1700), pm(50), purifier('off'), cold), 'open');
is('damp, dry air outside', advice(co2(600), humidity(75), cold), 'open');
is('damp, damper outside: no window', advice(co2(600), humidity(75), weather(24, 90)), undefined);
is('dry air', advice(co2(600), humidity(24), cold), 'humidify');
is('carbon monoxide: get out', advice(sensor('bedroom_co', 60, 'carbon_monoxide', 'ppm'), pm(60, 'garden')), 'leave');
is('a little carbon monoxide: open, whatever the air outside', advice(sensor('bedroom_co', 12, 'carbon_monoxide', 'ppm'), pm(60, 'garden')), 'open');

const level = (id: string, v: number, dc: string, unit: string) => measure(house(sensor(id, v, dc, unit)).states[`sensor.${id}`])?.level;
is('VOC in ppb', level('voc', 300, 'volatile_organic_compounds_parts', 'ppb'), 2);
is('VOC in mg/m³', level('voc', 0.2, 'volatile_organic_compounds', 'mg/m³'), 0);
is('radon in pCi/L', level('radon', 4, 'radon', 'pCi/L'), 1);
is('unavailable sensor: no measure', bedroom(house(co2('unavailable'))).measures.length, 0);

is('the garden is not a room', airRooms(house(co2(600), pm(8, 'garden'))).map((r) => r.name), ['Bedroom']);
is('a sensor without a room', airRooms(house(co2(600, null))).length, 1);
is('an air quality station is outside', hasAir(house(['sensor.paris_pm25', '12', { device_class: 'pm25' }, { platform: 'waqi' }])), false);
is('humidity alone, still a room', airRooms(house(humidity(75))).map((r) => r.name), ['Bedroom']);
is('damp air does not alert', airAlert(bedroom(house(co2(600), humidity(85), cold))), undefined);

const alerts = (...list: Entity[]) => houseAlerts(house(...list)).map((a) => `${a.sev} ${a.id} ${a.title}`);
is('alert: stale air', alerts(co2(1200), cold), ['warning sensor.bedroom_co2 Bedroom: open the window']);
is('alert: the purifier, with its button', alerts(pm(50), purifier('off'), cold), ['warning fan.bedroom_purifier Bedroom: turn on the air purifier']);
is('alert: carbon monoxide', alerts(sensor('bedroom_co', 60, 'carbon_monoxide', 'ppm')), ['critical sensor.bedroom_co Bedroom: carbon monoxide, open the windows and get out']);
is('alert turned off', houseAlerts(house(co2(1200)), { air: false }).length, 0);

if (failed) { console.error(`✗ Advice on the air: ${failed} of ${count} failed`); process.exit(1); }
console.log(`✓ Advice on the air: ${count} situations`);
