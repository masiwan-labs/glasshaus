// Tests the conversion of a Mushroom dashboard (src/cards/setup/mushroom.ts), without a browser: what each card becomes, what stays, the pages.
import { fromMushroom, fromMushroomReport } from '../src/cards/setup/mushroom.ts';
import { house, humidity, sensor, type Entity } from './lib/made-up-houses.ts';
import { mushroomDashboard } from './lib/mushroom-dashboard.ts';

let failed = 0, count = 0;
const is = (what: string, got: unknown, wanted: unknown) => { count += 1; if (JSON.stringify(got) !== JSON.stringify(wanted)) { failed += 1; console.error(`✗ ${what}: ${JSON.stringify(got)}, expected ${JSON.stringify(wanted)}`); } };
const temperature = sensor('bedroom_temperature', 20, 'temperature', '°C');
const devices: Entity[] = [temperature, humidity(50), ['light.lamp', 'on'], ['light.ceiling', 'off'], ['lock.door', 'locked'], ['person.alex', 'home'], ['person.sam', 'home']];
const hass = house(...devices);
const convert = (views: any[], hs = hass) => fromMushroom({ views }, hs, { from: 'old-home', to: 'old-home-glasshaus', title: 'Home' });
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
is('a confirmation is never dropped', kept('lock', { entity: 'lock.door', tap_action: { action: 'toggle', confirmation: true } }), ['action']);
is('a pop-up of another extension stays', kept('light', { entity: 'light.lamp', hold_action: { action: 'fire-dom-event' } }), ['action']);
is('number: Home Assistant\'s own tile', card('number', { entity: 'number.volume', display_mode: 'buttons' }), [{ type: 'tile', entity: 'number.volume', features: [{ type: 'numeric-input', style: 'buttons' }] }]);
is('player without buttons: a tile', card('media-player', { entity: 'media_player.tv' })[0].type, T);
is('player with its buttons', card('media-player', { entity: 'media_player.tv', media_controls: ['next'] })[0].type, 'custom:glasshaus-media-card');
is('alarm', card('alarm-control-panel', { entity: 'alarm_control_panel.home', states: ['armed_night'] }), [{ type: 'custom:glasshaus-security-card', alarm: 'alarm_control_panel.home', compact: true, modes: ['night'] }]);
is('vacuum with an action of its own', card('vacuum', { entity: 'vacuum.robot', tap_action: go })[0].type, T);
is('spacer', card('empty'), []);
is('people share a card', page(...['alex', 'sam'].map((p) => ({ type: 'custom:mushroom-person-card', entity: `person.${p}` }))).cards.map((c) => c.entities), [[{ entity: 'person.alex' }, { entity: 'person.sam' }]]);
is('one person alone', card('person', { entity: 'person.alex' }), [{ type: T, entity: 'person.alex' }]);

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
const whole = fromMushroom(source, hass, { from: 'my-house', to: 'my-house-glasshaus', title: 'House' }), text = JSON.stringify(whole.config);
is('the original is not touched', JSON.stringify(source), before);
is('whole dashboard: what stays', whole.report.kept.map((k) => [k.view, k.reason]), [['Living room', 'text']]);
is('whole dashboard: links lead to the new one', /"\/my-house\//.test(text), false);
is('whole dashboard: a section keeps its sections', whole.config.views![2].sections!.length, 3);
is('whole dashboard: headings in their order', whole.config.views![0].sections!.flatMap((s) => s.cards!).filter((c) => c.type === 'heading').map((c) => c.heading), ['Rooms', 'Comfort', 'Family and security', 'Media']);
is('once converted, nothing more to convert', fromMushroomReport(whole.config, hass), null);
is('a dashboard that builds itself', fromMushroomReport({ strategy: { type: 'custom:mushroom-strategy' } }, hass), null);

if (failed) { console.error(`✗ Mushroom conversion: ${failed} of ${count} failed`); process.exit(1); }
console.log(`✓ Mushroom conversion: ${count} situations`);
