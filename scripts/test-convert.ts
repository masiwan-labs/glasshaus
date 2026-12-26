// Tests the conversion of a dashboard made with Mushroom cards or Home Assistant's own (src/cards/setup/convert.ts), without a browser:
// what each card becomes, what stays, the pages.
import { conversionReport, convertCopy } from '../src/cards/setup/convert.ts';
import { house, humidity, sensor, type Entity } from './lib/made-up-houses.ts';
import { mushroomDashboard } from './lib/mushroom-dashboard.ts';
import { standardDashboard } from './lib/standard-dashboard.ts';

let failed = 0, count = 0;
const is = (what: string, got: unknown, wanted: unknown) => { count += 1; if (JSON.stringify(got) !== JSON.stringify(wanted)) { failed += 1; console.error(`✗ ${what}: ${JSON.stringify(got)}, expected ${JSON.stringify(wanted)}`); } };
const temperature = sensor('bedroom_temperature', 20, 'temperature', '°C');
const devices: Entity[] = [temperature, humidity(50), ['light.lamp', 'on'], ['light.ceiling', 'off'], ['lock.door', 'locked'], ['person.alex', 'home'], ['person.sam', 'home']];
const hass = house(...devices);
const convert = (views: any[], hs = hass) => convertCopy({ views }, hs, { from: 'old-home', to: 'old-home-glasshaus', title: 'Home' });
/* The cards of a page, without their sizes: under a heading, so that nothing is sorted */
const page = (...cards: any[]) => {
  const { config, report } = convert([{ title: 'Page', cards: [{ type: 'markdown', content: 'x' }, { type: 'custom:mushroom-title-card', title: 'Group' }, ...cards, { type: 'custom:mushroom-title-card', title: 'End' }, { type: 'markdown', content: 'y' }] }]);
  const all = config.views![0].sections!.flatMap((s) => s.cards!).map(({ grid_options: _, height: __, ...c }) => c);
  return { cards: all.slice(all.findIndex((c) => c.heading === 'Group') + 1, all.findIndex((c) => c.heading === 'End')), report };
};
const card = (kind: string, more: any = {}) => page({ type: `custom:mushroom-${kind}-card`, ...more }).cards;
const chip = (c: any) => card('chips', { chips: [c] });
const kept = (kind: string, more: any = {}) => page({ type: `custom:mushroom-${kind}-card`, ...more }).report.kept.map((k) => k.reason);
const T = 'custom:glasshaus-tile-card', go = { action: 'navigate', navigation_path: '/old-home/bedroom' };

is('light', card('light', { entity: 'light.lamp', name: 'Lamp', icon_color: 'red' }), [{ type: T, entity: 'light.lamp', name: 'Lamp' }]);
is('lock: a tap must not unlock it', card('lock', { entity: 'lock.door' }), [{ type: T, entity: 'lock.door', tap_action: { action: 'more-info' } }]);
is('an action chosen by hand stays', card('lock', { entity: 'lock.door', tap_action: { action: 'toggle' } })[0].tap_action, { action: 'toggle' });
is('a confirmation is never dropped', card('lock', { entity: 'lock.door', tap_action: { action: 'toggle', confirmation: true } })[0].tap_action, { action: 'toggle', confirmation: true });
is('a pop-up of another extension stays', kept('light', { entity: 'light.lamp', hold_action: { action: 'fire-dom-event' } }), ['action']);
is('number: Home Assistant\'s own tile', card('number', { entity: 'number.volume', display_mode: 'buttons' }), [{ type: 'tile', entity: 'number.volume', features: [{ type: 'numeric-input', style: 'buttons' }] }]);
is('player without buttons: a tile', card('media-player', { entity: 'media_player.tv' })[0].type, T);
is('player with its buttons', card('media-player', { entity: 'media_player.tv', media_controls: ['next'] })[0].type, 'custom:glasshaus-media-card');
is('alarm', card('alarm-control-panel', { entity: 'alarm_control_panel.home', states: ['armed_night'] }), [{ type: 'custom:glasshaus-security-card', alarm: 'alarm_control_panel.home', compact: true, modes: ['night'] }]);
is('vacuum with an action of its own', card('vacuum', { entity: 'vacuum.robot', tap_action: go })[0].type, T);
is('spacer', card('empty'), []);
is('people share a card', page(...['alex', 'sam'].map((p) => ({ type: 'custom:mushroom-person-card', entity: `person.${p}` }))).cards.filter((c) => c.entities).map((c) => c.entities), [[{ entity: 'person.alex' }, { entity: 'person.sam' }]]);
is('one person alone', page({ type: 'custom:mushroom-person-card', entity: 'person.alex' }).cards.filter((c) => c.entities), [{ type: 'custom:glasshaus-people-card', compact: true, entities: [{ entity: 'person.alex' }], title: 'Group' }]);
is('a title over the People card alone becomes its own', page({ type: 'glance', title: 'Family', entities: ['person.alex', 'person.sam'] }).cards.filter((c) => c.entities || c.type === 'heading'), [{ type: 'custom:glasshaus-people-card', compact: true, entities: [{ entity: 'person.alex' }, { entity: 'person.sam' }], title: 'Family' }]);
is('someone shown only sometimes', page({ type: 'tile', entity: 'person.alex', visibility: [{ condition: 'user', users: ['x'] }] }, { type: 'tile', entity: 'person.sam' }).cards.map((c) => [c.entities.length, !!c.visibility]), [[1, true], [1, false]]);

const secondary = "{{ states('sensor.bedroom_temperature') | round(1) }} °C, {{ states('sensor.bedroom_humidity') }} %";
is('template that opens a page: a room', card('template', { primary: 'Bedroom', icon: 'mdi:bed', secondary, tap_action: go }),
  [{ type: 'custom:glasshaus-room-card', name: 'Bedroom', icon: 'mdi:bed', area: 'bedroom', temperature: 'sensor.bedroom_temperature', humidity: 'sensor.bedroom_humidity', navigation_path: '/old-home-glasshaus/bedroom' }]);
is('template that shows a state: its tile', card('template', { primary: 'Outside', secondary: '{{ states("sensor.bedroom_temperature") }}°' }), [{ type: T, entity: 'sensor.bedroom_temperature', name: 'Outside' }]);
is('template with the entity variable', card('template', { entity: 'light.lamp', primary: "{{ state_attr(entity, 'friendly_name') }}", secondary: '{{ states(entity) }}' })[0].entity, 'light.lamp');
is('template that starts a script', card('template', { primary: 'Movie', tap_action: { action: 'perform-action', perform_action: 'script.movie' } })[0].entity, 'script.movie');
is('worked out text: stays', kept('template', { primary: '{% if now().hour > 20 %}Night{% else %}Day{% endif %}' }), ['text']);
is('two entities in one text: stays', kept('template', { primary: 'Air', secondary }), ['text']);

is('chip that counts lights', chip({ type: 'template', content: "{{ states.light | selectattr('state','eq','on') | list | count }}" })[0].chips, [{ domain: 'light' }]);
is('counting the lights that are off is another thing', chip({ type: 'template', content: "{{ states.light | selectattr('state','eq','off') | list | count }}" })[0].type, 'custom:mushroom-chips-card');
is('chip that is a button', chip({ type: 'action', icon: 'mdi:bed', tap_action: go })[0].chips, [{ icon: 'mdi:bed', tap_action: { ...go, navigation_path: '/old-home-glasshaus/bedroom' } }]);
is('chips are split only when they must', card('chips', { chips: [{ type: 'entity', entity: 'light.lamp' }, { type: 'conditional' }] }).map((c) => [c.type, c.chips.length]), [['custom:glasshaus-chips-card', 1], ['custom:mushroom-chips-card', 1]]);

const lamp = { type: 'custom:mushroom-light-card', entity: 'light.lamp' };
is('stacks are opened, their title is a heading', page({ type: 'vertical-stack', title: 'Lamps', cards: [{ type: 'horizontal-stack', cards: [lamp] }] }).cards.map((c) => c.heading || c.entity), ['Lamps', 'light.lamp']);
is('conditional card', page({ type: 'conditional', conditions: [{ entity: 'lock.door', state: 'locked' }], card: lamp }).cards[0].visibility, [{ condition: 'state', entity: 'lock.door', state: 'locked' }]);
is('inside another card', page({ type: 'custom:swipe-card', cards: [lamp] }).cards[0], { type: 'custom:swipe-card', cards: [{ type: T, entity: 'light.lamp' }] });
is('written in the options of another card: told', page({ type: 'custom:auto-entities', filter: { include: [{ options: { type: 'custom:mushroom-light-card' } }] } }).report.kept.length, 1);

const untouched = { title: 'Map', type: 'panel', cards: [{ type: 'map', entities: ['person.alex'] }] };
const two = convert([{ title: 'Lamps', path: 'lamps', theme: 'Mushroom', cards: [lamp] }, untouched]).config.views!;
is('a page without Mushroom stays', two[1], untouched);
is('the page keeps its address, not its Mushroom theme', [two[0].path, two[0].theme, two[0].type], ['lamps', undefined, 'sections']);

const source = mushroomDashboard('my-house'), before = JSON.stringify(source);
const whole = convertCopy(source, hass, { from: 'my-house', to: 'my-house-glasshaus', title: 'House' }), text = JSON.stringify(whole.config);
is('the original is not touched', JSON.stringify(source), before);
is('whole dashboard: what stays', whole.report.kept.map((k) => [k.view, k.reason]), [['Living room', 'text']]);
is('whole dashboard: links lead to the new one', /"\/my-house\//.test(text), false);
is('whole dashboard: a section keeps its sections', whole.config.views![2].sections!.length, 4);
is('whole dashboard: a page without a title gets a header, that leads home', whole.config.views![2].sections![0].cards!.map((c: any) => [c.title, c.home_path]), [['Living room', '/my-house-glasshaus/home']]);
is('whole dashboard: headings in their order', whole.config.views![0].sections!.flatMap((s) => s.cards!).filter((c) => c.type === 'heading').map((c) => c.heading), ['Rooms', 'Comfort', 'Family and security', 'Media']);
is('once converted, nothing more to convert', conversionReport(whole.config, hass), null);
is('a dashboard that builds itself', conversionReport({ strategy: { type: 'custom:mushroom-strategy' } }, hass), null);

/* ---------- Home Assistant's own cards ---------- */
const ha = (type: string, more: any = {}) => page({ type, ...more }).cards;
const haKept = (type: string, more: any = {}) => page({ type, ...more }).report.kept.map((k) => k.reason);
const details = { action: 'more-info' }, press = { action: 'perform-action', perform_action: 'light.turn_off', target: { entity_id: 'all' } };
is('tile: a light turns on, as its icon did', ha('tile', { entity: 'light.lamp', name: 'Lamp', color: 'red', vertical: true }), [{ type: T, entity: 'light.lamp', name: 'Lamp' }]);
is('tile: a tap must not unlock', ha('tile', { entity: 'lock.door', icon_tap_action: { action: 'toggle' } }), [{ type: T, entity: 'lock.door', tap_action: details }]);
is('tile: an icon that only opens the details', ha('tile', { entity: 'light.lamp', icon_tap_action: details })[0].tap_action, details);
is('tile: its own tap wins', ha('tile', { entity: 'light.lamp', tap_action: go })[0].tap_action.action, 'navigate');
is('tile: two different actions stay', haKept('tile', { entity: 'light.lamp', tap_action: go, icon_tap_action: press }), ['action']);
is('tile: a confirmation is kept', ha('tile', { entity: 'light.lamp', icon_tap_action: { action: 'toggle', confirmation: true } })[0].tap_action, { action: 'toggle', confirmation: true });
is('tile of a number: already right', page({ type: 'tile', entity: 'number.volume', features: [{ type: 'numeric-input' }] }).report, page().report);
is('tile with the modes of the alarm', ha('tile', { entity: 'alarm_control_panel.home', features: [{ type: 'alarm-modes', modes: ['armed_home', 'disarmed'] }] }), [{ type: 'custom:glasshaus-security-card', alarm: 'alarm_control_panel.home', compact: true, modes: ['home'] }]);
is('tile with controls Glasshaus has not', haKept('tile', { entity: 'light.lamp', features: [{ type: 'custom:some-feature' }] }), ['other']);
is('tile named after its room', ha('tile', { entity: 'sensor.bedroom_temperature', name: [{ type: 'area' }, { type: 'text', text: 'air' }] })[0].name, 'Bedroom air');
is('entities: a heading and tiles', ha('entities', { title: 'Room', entities: ['light.lamp', { entity: 'lock.door', name: 'Door' }, { type: 'divider' }, 'sensor.bedroom_humidity'] }).map((c) => [c.heading || c.entity, c.name, c.tap_action?.action]),
  [['Room', undefined, undefined], ['light.lamp', undefined, undefined], ['lock.door', 'Door', 'more-info'], ['sensor.bedroom_humidity', undefined, undefined]]);
is('entities: a number keeps its slider', ha('entities', { entities: ['input_number.heat'] }), [{ type: 'tile', entity: 'input_number.heat', features: [{ type: 'numeric-input' }] }]);
is('entities: links and buttons on one row', ha('entities', { entities: [{ type: 'weblink', name: 'Site', url: 'https://example.com' }, { type: 'button', name: 'All off', tap_action: press }] }),
  [{ type: 'custom:glasshaus-chips-card', chips: [{ name: 'Site', icon: 'mdi:link', tap_action: { action: 'url', url_path: 'https://example.com' } }, { name: 'All off', tap_action: press }] }]);
is('entities: a section is a group', ha('entities', { title: 'Room', entities: ['light.lamp', { type: 'section', label: 'Air' }, 'sensor.bedroom_humidity'] }).map((c) => c.heading || c.entity), ['Room', 'light.lamp', 'Air', 'sensor.bedroom_humidity']);
const mixed = page({ type: 'entities', title: 'Room', entities: ['light.lamp', { type: 'custom:some-row', name: 'Mine' }] });
is('entities: only the rows without equivalent stay in a list', [mixed.cards[2], mixed.report.kept.map((k) => k.name)], [{ type: 'entities', entities: [{ type: 'custom:some-row', name: 'Mine' }], show_header_toggle: false }, ['Room · Mine']]);
is('entities: a row asks before it acts', ha('entities', { entities: [{ entity: 'switch.gate', confirmation: { text: 'Sure?' } }] })[0].tap_action, { action: 'toggle', confirmation: { text: 'Sure?' } });
is('entities: a row that would no longer ask stays', haKept('entities', { entities: [{ entity: 'valve.water', confirmation: true }] }), ['action']);
is('entities: a row shown sometimes', ha('entities', { entities: [{ type: 'conditional', conditions: [{ entity: 'lock.door', state: 'unlocked' }], row: { entity: 'light.lamp' } }] })[0].visibility, [{ condition: 'state', entity: 'lock.door', state: 'unlocked' }]);
is('entities: the switch of the list is told', page({ type: 'entities', title: 'Lamps', entities: ['light.lamp', 'light.ceiling'] }).report.switches, 1);
is('glance: its icons open the details', ha('glance', { entities: ['light.lamp', { entity: 'light.ceiling', tap_action: { action: 'toggle' } }] }).map((c) => c.tap_action.action), ['more-info', 'toggle']);
is('what follows a titled list is not under its title', page({ type: 'glance', title: 'Lamps', entities: ['light.lamp'] }, { type: 'light', entity: 'light.ceiling' }).cards.map((c) => c.heading || c.entity), ['light.ceiling', 'Lamps', 'light.lamp']);
is('buttons that follow each other share a row', ha('horizontal-stack', { cards: [{ type: 'button', name: 'Off', tap_action: press }, { type: 'button', icon: 'mdi:map', tap_action: go }] }).map((c) => c.chips.length), [2]);
is('button that opens a room', ha('button', { name: 'Bedroom', icon: 'mdi:bed', tap_action: go })[0], { type: 'custom:glasshaus-room-card', name: 'Bedroom', icon: 'mdi:bed', area: 'bedroom', temperature: 'sensor.bedroom_temperature', humidity: 'sensor.bedroom_humidity', navigation_path: '/old-home-glasshaus/bedroom' });
is('button of a lock: as Home Assistant, the details', ha('button', { entity: 'lock.door' })[0].tap_action, details);
is('area', ha('area', { area: 'bedroom', navigation_path: '/old-home/bedroom' })[0].navigation_path, '/old-home-glasshaus/bedroom');
{
  /* The sensor chosen for the area comes first */
  const chosen = { ...hass, areas: { ...hass.areas, bedroom: { ...hass.areas!.bedroom, temperature_entity_id: 'sensor.chosen' } } } as typeof hass;
  const cards = convert([{ title: 'Page', cards: [{ type: 'area', area: 'bedroom' }] }], chosen).config.views![0].sections!.flatMap((x) => x.cards!);
  is('area with a temperature sensor of its own', cards.find((c) => c.temperature)?.temperature, 'sensor.chosen');
}
is('gauge, sensor with its graph', [ha('gauge', { entity: 'sensor.bedroom_humidity', severity: { red: 80 } })[0].type, ha('sensor', { entity: 'sensor.bedroom_temperature', graph: 'line', hours_to_show: 48 })], [T, [{ type: 'custom:glasshaus-graph-card', entity: 'sensor.bedroom_temperature', hours: 48 }]]);
is('calendar and lists', [ha('calendar', { entities: ['calendar.family'] })[0], ha('todo-list', { entity: 'todo.shopping' })[0]], [{ type: 'custom:glasshaus-calendar-card', content: 'calendar', calendars: ['calendar.family'], view: 'month' }, { type: 'custom:glasshaus-calendar-card', content: 'tasks', lists: ['todo.shopping'] }]);
is('a map, a text, a comparison of curves stay, without a word', page({ type: 'map' }, { type: 'markdown', content: 'z' }, { type: 'history-graph', entities: ['sensor.a', 'sensor.b'] }).report.kept, []);
is('a list inside another card stays whole', page({ type: 'custom:swipe-card', cards: [{ type: 'entities', entities: ['light.lamp', 'light.ceiling'] }] }).cards[0].cards[0].type, 'entities');

const lists = convert([{ title: 'Page', cards: [{ type: 'glance', title: 'Zed', entities: ['light.lamp'] }, { type: 'entities', title: 'Lights', entities: ['light.ceiling'] }, { type: 'light', entity: 'light.lamp' }, { type: 'weather-forecast', entity: 'weather.home' }] }]).config.views![0];
is('titled lists keep their order, the other cards join their theme', lists.sections!.slice(1).flatMap((s) => s.cards!).map((c) => c.heading || c.entity), ['weather.home', 'Zed', 'light.lamp', 'Lights', 'light.ceiling', 'light.lamp']);

const plainSource = standardDashboard('my-home'), plainBefore = JSON.stringify(plainSource), both = convertCopy(plainSource, hass, { from: 'my-home', to: 'my-home-glasshaus', title: 'Home' });
is('Home Assistant and Mushroom: the original is not touched', JSON.stringify(plainSource), plainBefore);
is('Home Assistant and Mushroom: what stays', both.report.kept.map((k) => [k.view, k.type, k.name]), [['More', 'entities', 'Sun']]);
is('Home Assistant and Mushroom: a page with a map stays', both.config.views![2], plainSource.views[2]);
is('Home Assistant and Mushroom: no trace of the layout', /glasshaus-(group|title)|buttons_only/.test(JSON.stringify(both.config)), false);
is('Home Assistant and Mushroom: nothing more to convert', conversionReport(both.config, hass), null);
is('a Glasshaus dashboard with one card of Home Assistant is left alone', conversionReport({ views: [{ cards: [{ type: T, entity: 'light.lamp' }, { type: 'tile', entity: 'light.ceiling' }] }] }, hass), null);

if (failed) { console.error(`✗ Conversion: ${failed} of ${count} failed`); process.exit(1); }
console.log(`✓ Conversion (Mushroom and Home Assistant): ${count} situations`);
