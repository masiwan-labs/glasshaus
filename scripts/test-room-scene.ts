// Tests the Drawn room card without a browser: which device of an area becomes which object (src/cards/room-scene/devices.ts).
// One made-up room for each situation: names in four languages, groups, several shutters, a TV with two players…
import { drawingOf, sceneOf } from '../src/cards/room-scene/devices.ts';
import type { CardConfig, Hass, HassEntity } from '../src/types.ts';

const errors: string[] = [];
const is = (what: string, got: unknown, want: unknown) => { if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`${what}: ${JSON.stringify(got)} instead of ${JSON.stringify(want)}`); };
type Item = [id: string, name: string, attributes?: Record<string, any>, entry?: Record<string, any>, state?: string];
const house = (...list: Item[]): Hass => ({
  states: Object.fromEntries(list.map(([id, friendly_name, a = {}, , state = 'on']) => [id, { entity_id: id, state, attributes: { friendly_name, ...a }, last_changed: '', last_updated: '' } satisfies HassEntity])),
  entities: Object.fromEntries(list.map(([id, , , e = {}]) => [id, { entity_id: id, area_id: 'room', ...e }])), devices: {},
  areas: { room: { area_id: 'room', name: 'Room' } }, callService: async () => null, callWS: async () => null } as unknown as Hass);
const scene = (list: Item[], config: CardConfig = {}) => sceneOf(house(...list), { area: 'room', ...config });
const lamps = (list: Item[], config: CardConfig = {}) => Object.fromEntries(scene(list, config).lamps.map((x) => [x.id.split('.')[1], x.as]));

/* Lamps, from their names */
for (const [name, as] of [['Plafonnier', 'ceiling'], ['Suspension', 'pendant'], ['Kitchen island', 'pendant'], ['Hängelampe', 'pendant'], ['Stehlampe', 'floor'], ['Lampadaire salon', 'floor'], ['Lámpara de pie', 'floor'],
  ['Lampe de chevet', 'table'], ['Lampe du buffet', 'table'], ['Applique gauche', 'wall'], ['Miroir', 'wall'], ['Ruban TV', 'strip'], ['Guirlande', 'strip'], ['Spots cuisine', 'spot']]) is(`lamp "${name}"`, lamps([['light.a1', name]]), { a1: as });
is('the icon chosen in Home Assistant comes first', lamps([['light.a', 'Lampadaire', { icon: 'mdi:ceiling-light' }]]), { a: 'ceiling' });
is('the English id when the name says nothing', lamps([['light.floor_lamp', 'Georges']]), { floor_lamp: 'floor' });
is('names that say nothing: a ceiling light, then spots', lamps([['light.a', 'Un'], ['light.b', 'Deux'], ['light.c', 'Trois']]), { a: 'ceiling', b: 'spot', c: 'spot' });
is('no second ceiling light', lamps([['light.a', 'Un'], ['light.b', 'Plafonnier']]), { b: 'ceiling', a: 'spot' });
is('a correction', lamps([['light.a', 'Plafonnier'], ['light.b', 'Lampe']], { devices: [{ entity: 'light.a', as: 'wall' }, { entity: 'light.b', as: 'hidden' }] }), { a: 'wall' });
is('a plug that feeds a lamp, added by hand', lamps([['switch.plug', 'Prise'], ['light.far', 'Lampe', {}, { area_id: 'other' }]], { devices: [{ entity: 'switch.plug', as: 'floor' }, 'light.far'] }), { plug: 'floor', far: 'table' });
is('a deleted device in the list', lamps([['light.a', 'Lampe']], { devices: [{ entity: 'light.gone', as: 'floor' }] }), { a: 'table' });
is('hidden and diagnostic entities', lamps([['light.a', 'Lampe', {}, { hidden: true }], ['light.led', 'LED', {}, { entity_category: 'config' }]]), {});
is('two areas in one room', lamps([['light.a', 'Lampe'], ['light.b', 'Lampe', {}, { area_id: 'kitchen' }]], { more_areas: ['kitchen'] }), { a: 'table', b: 'table' });

/* Groups */
const group = scene([['light.all', 'Salon', { entity_id: ['light.a', 'light.b'] }], ['light.a', 'Lampe'], ['light.b', 'Lampadaire']]);
is('a group is a button', [group.groups, group.lamps.map((x) => x.id)], [['light.all'], ['light.b', 'light.a']]);
is('a Hue room too', scene([['light.all', 'Salon', { is_hue_group: true }], ['light.a', 'Lampe']]).groups, ['light.all']);
is('a group alone in the room is a lamp', lamps([['light.all', 'Appliques', { entity_id: ['light.elsewhere'] }]]), { all: 'wall' });

/* Windows */
const cover = (id: string, name: string, dc?: string): Item => [`cover.${id}`, name, dc ? { device_class: dc } : {}], contact = (id: string, name: string): Item => [`binary_sensor.${id}`, name, { device_class: 'window' }];
is('a shutter and a curtain', scene([cover('a', 'Volet'), cover('b', 'Rideau')]).bays, [{ id: 'cover.a', as: 'roller' }, { id: 'cover.b', as: 'curtain' }]);
is('nothing that opens the home', scene(['garage', 'gate', 'door', 'awning'].map((dc) => cover(dc, dc, dc))).bays, []);
is('each sensor with its shutter', scene([cover('a', 'Volet rue'), cover('b', 'Volet cour'), contact('x', 'Fenêtre cour'), contact('y', 'Fenêtre rue')]).bays.map((b) => b.sensor), ['binary_sensor.y', 'binary_sensor.x']);
is('a sensor that matches none', scene([cover('a', 'Volet salon gauche'), cover('b', 'Volet salon droit'), contact('x', 'Fenêtre salon')]).bays.map((b) => b.sensor || null), ['binary_sensor.x', null]);
is('a window without a shutter', scene([contact('x', 'Fenêtre')]).bays, [{ sensor: 'binary_sensor.x' }]);

/* Television, comfort, machines */
const tv = scene([['media_player.cast', 'Salon', {}, { device_id: 'd' }], ['media_player.tv', 'Télé', { device_class: 'tv' }, { device_id: 'd' }], ['media_player.sonos', 'Sonos']]);
is('a TV with two players, and a speaker', [tv.tv, tv.speaker], ['media_player.tv', 'media_player.sonos']);
is('a projector', scene([['media_player.p', 'Vidéoprojecteur']]).tv, 'media_player.p');
is('two TVs: the one chosen', scene([['media_player.a', 'TV'], ['media_player.b', 'TV 2']], { devices: [{ entity: 'media_player.b', as: 'tv' }] }).tv, 'media_player.b');
const more = scene([['climate.h', 'Chauffage', { hvac_modes: ['off', 'heat'] }], ['climate.c', 'Clim', { hvac_modes: ['off', 'cool', 'heat'] }], ['fan.f', 'Ventilateur'], ['fan.p', 'Purificateur', {}], ['switch.c', 'Cafetière'], ['switch.x', 'Prise'], ['switch.t', 'Sèche-serviettes'], ['fan.h', 'Hotte'], ['vacuum.r', 'Robot']]);
is('comfort and machines', [more.radiator, more.ac, more.fan, more.coffee, more.towel, more.hood, more.robot], ['climate.h', 'climate.c', 'fan.f', 'switch.c', 'switch.t', 'fan.h', 'vacuum.r']);
is('a French purifier', more.purifier, 'fan.p');
const t = (id: string, name: string, v: string): Item => [`sensor.${id}`, name, { device_class: 'temperature' }, {}, v];
const warmth = scene([t('fridge_temperature', 'Réfrigérateur', '4'), t('heater', 'Ballon', '58'), t('air', 'Température', '21')]);
is('the air, not the fridge', [warmth.temperature, warmth.fridge], ['sensor.air', 'sensor.fridge_temperature']);
is('no thermometer', scene([t('fridge_temperature', 'Frigo', '4')]).temperature, undefined);

/* The drawing, from the name of the area */
for (const [name, want] of [['Salon', 'living'], ['Küche', 'kitchen'], ['Chambre parentale', 'bedroom'], ['Salle de bain', 'bathroom'], ['Terrasse', 'garden'], ['Outside', 'garden'], ['Bureau', 'plain'], ['Garage', 'plain'], ['Chambre enfant', 'plain'], ['Couloir', 'plain'], ['', 'plain']]) is(`drawing of "${name}"`, drawingOf(name), want);
is('the icon of the area', drawingOf('Chez Léo', 'mdi:bed'), 'bedroom');

if (errors.length) { errors.forEach((e) => console.error(`✗ ${e}`)); process.exit(1); }
console.log('✓ Drawn room: lamps, windows, television and comfort become the right objects');
