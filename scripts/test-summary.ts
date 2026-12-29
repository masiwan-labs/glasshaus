// Tests the rules of the summary of the day (src/core/summary.ts), without a browser: small made-up houses, one for each rule.
import { houseAlerts } from '../src/core/alerts.ts';
import { forgetCycles } from '../src/core/appliances.ts';
import { setLanguage } from '../src/core/i18n.ts';
import { beside, NO_FACTS, reasonsIn, summary, type Facts, type SummaryEvent, type SummaryOptions } from '../src/core/summary.ts';
import type { Hass } from '../src/types.ts';
import { co2, house, sensor, type Entity } from './lib/made-up-houses.ts';

let failed = 0, count = 0;
const seen = new Set<string>();
const is = (what: string, got: unknown, wanted: unknown) => { count += 1; if (JSON.stringify(got) !== JSON.stringify(wanted)) { failed += 1; console.error(`✗ ${what}: ${JSON.stringify(got)}, expected ${JSON.stringify(wanted)}`); } };

/* A moment of today, or of another day */
const at = (h: number, min = 0, day = 0): Date => { const d = new Date(); d.setDate(d.getDate() + day); d.setHours(h, min, 0, 0); return d; };
interface Case { hour?: number; ago?: number; facts?: Partial<Facts>; o?: SummaryOptions; admin?: boolean; extra?: Record<string, unknown> }
const run = (list: Entity[], { hour = 14, ago = 60, facts, o, admin, extra }: Case = {}) => {
  forgetCycles();
  const h = { ...house(...list), callWS: async () => ({}), user: { is_admin: !!admin }, ...extra } as unknown as Hass, now = at(hour);
  Object.values(h.states).forEach((st) => { st.last_changed = new Date(Date.now() - ago * 60e3).toISOString(); });
  const found = summary(h, { ...NO_FACTS, weather: 'weather.home', ...facts }, { now, ...o });
  found.forEach((s) => seen.add(s.rule));
  return found;
};
const says = (list: Entity[], c?: Case) => run(list, c).map((s) => `${s.tone}: ${s.text}`);
const rules = (list: Entity[], c?: Case) => run(list, c).map((s) => s.rule);

const window = (state = 'on', id = 'window', name = 'Bedroom window', area = 'bedroom'): Entity => [`binary_sensor.${id}`, state, { device_class: 'window', friendly_name: name }, { area_id: area }];
const sky = (state: string, temperature = 20, more = {}): Entity => ['weather.home', state, { temperature, temperature_unit: '°C', wind_speed: 5, wind_speed_unit: 'km/h', ...more }];
const lock = (state: string): Entity => ['lock.front', state, { friendly_name: 'Front door' }];
const alarm = (state: string): Entity => ['alarm_control_panel.home', state, { friendly_name: 'Alarm' }];
const cover = (state: string, device_class: string): Entity => [`cover.${device_class}`, state, { device_class, friendly_name: device_class }];
const nobody: Entity = ['person.sam', 'not_home', { friendly_name: 'Sam' }], someone: Entity = ['person.sam', 'home', { friendly_name: 'Sam' }];
const heat = (temperature = 20, action = 'heating', current = 19): Entity => ['climate.bedroom', 'heat', { temperature, current_temperature: current, hvac_action: action, hvac_modes: ['off', 'heat'], friendly_name: 'Bedroom' }, { area_id: 'bedroom' }];
const binary = (id: string, device_class: string, name: string): Entity => [`binary_sensor.${id}`, 'on', { device_class, friendly_name: name }];
const hourly = (condition: string, h: number, more = {}) => ({ hourly: [{ datetime: at(h).toISOString(), condition, ...more }] });
const daily = (today: number, tomorrow = today, low = 8) => ({ daily: [{ datetime: at(12).toISOString(), temperature: today, templow: 8 }, { datetime: at(12, 0, 1).toISOString(), temperature: tomorrow, templow: low }] });
const event = (summary: string, start: Date, e: Partial<SummaryEvent> = {}): SummaryEvent => ({ summary, start, end: new Date(+start + 3600e3), allDay: false, bin: false, entity: 'calendar.family', ...e });
const CALM = 'calm: All is quiet at home';

/* Danger */
is('smoke', says([binary('smoke', 'smoke', 'Kitchen')]).length === 1 && run([binary('smoke', 'smoke', 'Kitchen')])[0].tone, 'danger');
is('the alarm', says([alarm('triggered')]), ['danger: The alarm is going off']);
is('a jammed lock', says([lock('jammed')]), ['danger: Front door is jammed']);
const freezer = (v: number, name = 'Freezer', unit = '°C'): Entity => [`sensor.${name.toLowerCase().replace(/ /g, '_')}`, v, { device_class: 'temperature', unit_of_measurement: unit, friendly_name: name }];
is('a warm freezer', says([freezer(-4)]), ['danger: Freezer is at −4°']);
is('a cold freezer', says([freezer(-18)]), [CALM]);
is('a fridge in °F', says([freezer(39, 'Fridge', '°F')]), [CALM]);
is('a warm fridge in °F', says([freezer(54, 'Fridge', '°F')]), ['danger: Fridge is at 54°']);
is("a freezer's setting", says([freezer(4, 'Freezer target')]), [CALM]);
is('a danger is told whatever the subjects', rules([binary('smoke', 'smoke', 'Kitchen'), window(), sky('rainy')], { o: { topics: ['calendar'] } }), ['detector']);
is('a danger the Alerts card tells', rules([binary('smoke', 'smoke', 'Kitchen')], { o: { told: () => true } }), ['calm']);

/* Weather */
is('rain with a window open', says([window(), sky('rainy')]), ['now: It is raining, and Bedroom window is open']);
is('rain is coming, a window open: told once', says([window(), sky('cloudy')], { facts: hourly('rainy', 16) }), ['now: Rain from 16:00, and Bedroom window is open']);
is('snow with two windows open', says([window(), window('on', 'w2'), sky('snowy', 0)]), ['now: It is snowing, and 2 windows are open']);
is('snow is coming, a door and a window open', says([window(), ['binary_sensor.d', 'on', { device_class: 'door', friendly_name: 'Door' }], sky('cloudy', 0)], { facts: hourly('snowy', 17) }), ['now: Snow from 17:00, and 2 doors and windows are open']);
is('rain', says([window('off'), sky('cloudy')], { facts: hourly('pouring', 16) }), ['day: Rain from 16:00']);
is('snow', says([sky('cloudy', 0)], { facts: hourly('snowy', 16) }), ['day: Snow from 16:00']);
is('rain, but far away', says([sky('cloudy')], { hour: 8, facts: hourly('rainy', 20) }), [CALM]);
is('already raining', says([sky('rainy')], { facts: hourly('rainy', 16) }), [CALM]);
is('a storm and the awning', says([cover('open', 'awning'), sky('sunny')], { facts: hourly('lightning-rainy', 17) }), ['now: Storm from 17:00, and the awning is out']);
is('wind and the awning, in m/s', says([cover('open', 'awning'), sky('sunny', 20, { wind_speed: 15, wind_speed_unit: 'm/s' })]), ['now: Strong wind, and the awning is out']);
is('a breeze and the awning', says([cover('open', 'awning'), sky('sunny', 20, { wind_speed: 15 })]), [CALM]);
is('an awning put away', says([cover('closed', 'awning'), sky('lightning')]), [CALM]);
is('frost', says([sky('clear-night', 4)], { hour: 21, facts: daily(8, 7, -2) }), ['day: Tomorrow, frost in the morning: −2°']);
is('frost, told in the evening only', says([sky('sunny', 4)], { hour: 15, facts: daily(8, 7, -2) }), [CALM]);
is('colder tomorrow', says([sky('clear-night')], { hour: 21, facts: daily(24, 15) }), ['day: Tomorrow, 9° colder than today']);
is('warmer tomorrow', says([sky('clear-night')], { hour: 21, facts: daily(15, 24) }), ['day: Tomorrow, 9° warmer than today']);
is('the high of the day, in the morning', says([sky('sunny')], { hour: 8, facts: daily(24) }), ['info: High of 24° today']);
is('no weather at all', says([], { hour: 8 }), [CALM]);

/* Nobody home */
is('away, a window open', says([nobody, window()]), ['now: Nobody is home, and Bedroom window is open']);
is('someone home, a window open', says([someone, window()]), [CALM]);
is('nobody followed: never "away"', says([window()]), [CALM]);
is('a person whose place is unknown', says([['person.sam', 'unknown'], window()]), [CALM]);
is('away, the oven on', says([nobody, ['switch.oven', 'on', { friendly_name: 'Oven' }]]), ['now: Nobody is home, and the oven is on']);
is('away, the oven light on', says([nobody, ['switch.oven_light', 'on', { friendly_name: 'Oven light' }]]), [CALM]);
is('away, a door unlocked', says([nobody, lock('unlocked')]), ['now: Nobody is home, and Front door is not locked']);
is('away, the alarm off', says([nobody, alarm('disarmed')]), ['now: Nobody is home, and the alarm is off']);
is('away, a light on, a group of lights left out', says([nobody, ['light.a', 'on'], ['light.group', 'on', { entity_id: ['light.a'] }]]), ['now: Nobody is home, and 1 light is on']);
is('away, heating on Comfort', says([nobody, heat()]), ['now: Nobody is home, and the heating is set to Comfort']);
is('away, heating on Eco', says([nobody, heat(18)]), [CALM]);

/* Doors and comfort */
is('heating with the window of the room open', says([heat(), window()]), ['now: The heating is on, and Bedroom window is open']);
is('heating, the window of another room open', says([heat(), window('on', 'w', 'Kitchen window', 'kitchen')]), [CALM]);
is('the garage', says([cover('open', 'garage')]), ['now: The garage door is still open']);
is('the garage, just opened', says([cover('open', 'garage')], { ago: 2 }), [CALM]);
is('the gate', says([cover('open', 'gate')]), ['now: The gate is still open']);
is('at night, a door unlocked', says([lock('unlocked')], { hour: 22 }), ['now: Front door is not locked']);
is('in the day, a door unlocked', says([lock('unlocked')]), [CALM]);
is('a cold night, a window open', says([window(), sky('clear-night', 9)], { hour: 23 }), ['now: Bedroom window is open']);
is('a warm night, a window open', says([window(), sky('clear-night', 21)], { hour: 23 }), [CALM]);
is('stale air', rules([co2(2200), sky('cloudy', 15)]), ['air']);
is('carbon monoxide is a danger', run([sensor('bedroom_co', 200, 'carbon_monoxide', 'ppm')])[0].tone, 'danger');
const warm = (v: number) => sensor('bedroom_temperature', v, 'temperature', '°C');
is('hotter outside', says([warm(25), window(), sky('sunny', 33)]), ['now: It is hotter outside, and Bedroom window is open']);
is('cooler outside, in the evening', says([warm(27), window('off'), sky('clear-night', 21)], { hour: 20 }), ['now: 21° outside: you can open the windows']);
is('a heatwave', says([cover('open', 'shutter'), sky('sunny', 26)], { hour: 9, facts: daily(35) }), ['now: 35° this afternoon: remember to close the shutters']);
is('a heatwave, shutters closed', says([cover('closed', 'shutter'), sky('sunny', 26)], { hour: 12, facts: daily(35) }), [CALM]);
is('all closed at night', says([window('off'), lock('locked'), cover('closed', 'garage')], { hour: 22 }), ['day: Doors and windows closed']);
is('one sensor does not answer: not certain', says([window('off'), window('unavailable', 'w2')], { hour: 22, ago: 1 }), [CALM]);
is('the garage just opened: not closed', says([window('off'), cover('open', 'garage')], { hour: 22, ago: 2 }), [CALM]);
is('damp', says([sensor('bedroom_humidity', 78, 'humidity', '%')]), ['info: Bedroom: damp air, 78%']);

/* Calendar */
is('an event soon', says([], { facts: { events: [event('Dentist', at(14, 25))] } }), ['now: Dentist in 25 min']);
is('an event later', says([], { facts: { events: [event('Dentist', at(17, 30))] } }), ['day: Dentist at 17:30']);
is('an event that has passed', says([], { facts: { events: [event('Dentist', at(9))] } }), [CALM]);
is('a whole day', says([], { facts: { events: [event("Emma's birthday", at(0), { allDay: true, end: at(0, 0, 1) })] } }), ["day: Emma's birthday, today"]);
const bins = { events: [event('Recycling', at(0, 0, 1), { allDay: true, bin: true, end: at(0, 0, 2) })] };
is('the bins, the evening before', says([], { hour: 19, facts: bins }), ['now: Bins to take out tonight']);
is('the bins, too early', says([], { hour: 10, facts: bins }), [CALM]);
is('tomorrow', says([], { hour: 21, facts: { events: [event('Train', at(8, 0, 1))] } }), ['day: Tomorrow, Train at 08:00']);
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const todo = (summary: string, day = 0) => ({ summary, due: iso(at(12, 0, day)), entity: 'todo.home' });
is('a task', says([], { facts: { todos: [todo('Water the plants'), todo('Later', 2)] } }), ['day: To do today: water the plants']);
is('tasks, a late one counts', says([], { facts: { todos: [todo('A'), todo('B', -1)] } }), ['day: 2 things to do today']);

/* Machines */
const washer = (state: string, more: Entity[] = []): Entity[] => [['sensor.washing_machine_state', state, { friendly_name: 'Washing machine state' }], ...more];
is('a machine in trouble', rules(washer('error')), ['appliance-trouble']);
is('a machine that has finished', says(washer('finished'), { hour: new Date().getHours(), ago: 30, o: { now: new Date(), topics: ['appliances'] } }), ['day: The washing machine finished 30 min ago']);
is('finished since this morning: forgotten', says(washer('finished'), { ago: 300, o: { now: new Date(), topics: ['appliances'] } }), [CALM]);
is('a machine at work', rules(washer('running', [['sensor.washing_machine_remaining_time', 40, { device_class: 'duration', unit_of_measurement: 'min', friendly_name: 'Washing machine remaining time' }]])), ['appliance-end']);
is('a robot stuck', says([['vacuum.robot', 'error', { friendly_name: 'Robot' }]]), ['now: The robot vacuum is stuck']);
is('a worn part', says([['vacuum.robot', 'docked', { friendly_name: 'Robot' }, { device_id: 'r' }], ['sensor.robot_filter_left', 2, { unit_of_measurement: '%', friendly_name: 'Filter left' }, { device_id: 'r', translation_key: 'filter_left' }]]), ['info: A part of the robot vacuum needs replacing']);
const power = (id: string, v: number, unit = 'W'): Entity => [`sensor.${id}`, v, { device_class: 'power', unit_of_measurement: unit, friendly_name: id }];
is('solar surplus', says([power('solar_power', 3.2, 'kW'), power('grid_power', -2100)], { hour: 12 }), ['info: Solar surplus of 2.1 kW: a good time to run a machine']);
is('no surplus', says([power('solar_power', 3200), power('grid_power', 400)], { hour: 12 }), [CALM]);

/* Transport and upkeep */
is('traffic', says([['binary_sensor.idfm_line_a', 'on', { friendly_name: 'RER A' }]]), ['day: RER A: traffic disrupted']);
const cell = (id: string, v: number | string): Entity => [`sensor.${id}`, v, { device_class: 'battery', unit_of_measurement: '%', friendly_name: `${id} battery` }, { device_id: id }];
const devices = { devices: Object.fromEntries(['Remote', 'Button'].map((name) => [name, { id: name, name, area_id: 'bedroom' }])) };
is('a battery', says([cell('Remote', 5)], { extra: devices }), ['info: Battery to change: Remote']);
is('two batteries', says([cell('Remote', 5), cell('Button', 6)], { extra: devices }), ['info: 2 batteries to change']);
is('a silent device', says([['switch.x', 'unavailable', {}, { device_id: 'Remote' }]], { ago: 300, extra: devices }), ['info: Remote no longer answers']);
const update: Entity = ['update.core', 'on', { friendly_name: 'Core' }, { entity_category: 'config' }];
is('an update, for an administrator', says([update], { admin: true }), ['info: 1 update available']);
is('an update, for anyone else', says([update]), [CALM]);

/* All together */
const busy = [window(), sky('rainy'), binary('smoke', 'smoke', 'Kitchen'), cover('open', 'garage')];
is('sorted: danger, now, today, good to know', rules(busy, { facts: { events: [event('Dentist', at(17))] } }), ['detector', 'rain-window', 'garage', 'event']);
is('one subject only', rules(busy, { o: { topics: ['security'] } }), ['detector', 'garage']);
is('a window told once', rules([nobody, window(), sky('rainy')]), ['rain-window']);
is('what is hidden stays hidden', says([['binary_sensor.w', 'on', { device_class: 'window' }, { hidden: true }], nobody]), [CALM]);

/* Beside the rest of the page: one thing is said in one place */
const around = (list: Entity[], c: Case | undefined, { alerts = [] as string[], pill = [] as string[], alert = alerts.length > 0 } = {}) =>
  beside(run(list, c), { explained: (id) => alerts.includes(id), pill: (id) => pill.includes(id), alert: () => alert }).map((s) => `${s.tone}: ${s.text}`);
const reasons = (list: Entity[], c?: Case) => Object.fromEntries(reasonsIn(run(list, c)));
const W = 'binary_sensor.window';
is('rain, the window is in the alerts: they give the reason', [around([window(), sky('rainy')], undefined, { alerts: [W] }), reasons([window(), sky('rainy')])], [[], { [W]: 'It is raining' }]);
is('rain, one window of two is in the alerts', around([window(), window('on', 'w2'), sky('rainy')], undefined, { alerts: [W] }), ['now: It is raining, and 2 windows are open']);
is('the reasons', [[nobody, window()], [nobody, lock('unlocked')], [heat(), window()], [warm(25), window(), sky('sunny', 33)]].map((l) => Object.values(reasons(l))), [['Nobody is home'], ['Nobody is home'], ['The heating is on'], ['It is hotter outside']]);
is('rain is coming: the reason', reasons([window(), sky('cloudy')], { facts: hourly('rainy', 16) }), { [W]: 'Rain from 16:00' });
is('the rest of the day stays beside an alert', around([window(), sky('rainy')], { facts: { events: [event('Dentist', at(17))] } }, { alerts: [W] }), ['day: Dentist at 17:00']);
is('never "all is quiet" beside an alert', [around([], undefined, { alert: true }), around([], undefined)], [[], [CALM]]);
const running = washer('running', [['sensor.washing_machine_remaining_time', 40, { device_class: 'duration', unit_of_measurement: 'min', friendly_name: 'Washing machine remaining time' }]]);
is('a machine at work, in the pill', around(running, undefined, { pill: ['sensor.washing_machine_state'] }), [CALM]);
is('a machine in trouble, in the pill: not quiet', around(washer('error'), undefined, { pill: ['sensor.washing_machine_state'] }), []);
is('a gate left open is an alert too', houseAlerts({ ...house(cover('open', 'gate')), states: Object.fromEntries(Object.entries(house(cover('open', 'gate')).states).map(([id, st]) => [id, { ...st, last_changed: new Date(Date.now() - 36e5).toISOString() }])) } as Hass).map((a) => [a.id, a.title, a.action?.label]), [['cover.gate', 'gate is open', 'Close']]);

/* In French: articles and agreement for the words that are known, the names as they are otherwise */
setLanguage({ language: 'fr' } as Hass);
is('French, feminine', says([window('on', 'w', 'Fenêtre de la chambre'), sky('rainy')]), ['now: Il pleut, et la fenêtre de la chambre est ouverte']);
is('French, masculine', says([window('on', 'w', 'Velux'), sky('rainy')]), ['now: Il pleut, et le velux est ouvert']);
is('French, any other name', says([window('on', 'w', 'Cuisine'), sky('rainy')]), ['now: Il pleut, et Cuisine reste à fermer']);
is('French, the time', says([sky('cloudy')], { facts: hourly('rainy', 16) }), ['day: Pluie dès 16 h']);
is('French, the washing machine', says(washer('finished'), { ago: 30, o: { now: new Date(), topics: ['appliances'] } }), ['day: Le lave-linge a fini il y a 30 min']);

/* Every rule has its house above */
const { readFileSync } = await import('node:fs');
const all = [...new Set([...readFileSync(new URL('../src/core/summary.ts', import.meta.url), 'utf8').matchAll(/\bsay\('([a-z-]+)'/g)].map((m) => m[1]))];
is('rules without a test', all.filter((r) => !seen.has(r)), []);

if (failed) { console.error(`${failed} of ${count} checks failed`); process.exit(1); }
console.log(`✓ Summary of the day: ${count} checks, ${all.length} rules`);
