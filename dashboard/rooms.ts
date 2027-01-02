// The other pages of the example dashboard and of the demo: each room opens on its drawing, then its devices under short headings.
// Columns end at the same height on a large screen thanks to `height` and `graph_height`: check them after changing a card's size.
import { BASE, MACHINES, card, full, heading, line, section, tile, view, wide } from './parts.ts';
const hero = (area: string, height: number) => section(2, wide('full', card('room-scene', { area, height, back_path: `${BASE}/home` })));
const graph = (entity: string, o = {}) => full('graph', { entity, graph_height: 87, ...o });
const temperature = (id: string, o = {}) => graph(`sensor.${id}_temperature`, { name: 'Temperature', icon: 'mdi:thermometer', ...o });
const header = (title: string, ...badges: string[]) => section(3, full('header', { title, subtitle: 'My home', icon: 'mdi:chevron-left', home_path: `${BASE}/home`, badges: badges.map((entity) => ({ entity })) }));
const CEILING = { icon: 'mdi:ceiling-light-outline' }, OUTLET = { icon: 'mdi:power-socket-eu' }, AIR = { name: 'Air', icon: 'mdi:molecule-co2' }, THERMOSTAT = { name: 'Thermostat' };
const COFFEE = { icon: 'mdi:coffee-maker-outline' }, TOWEL = { icon: 'mdi:radiator' };
const lights = (...cards: object[]) => section(1, heading('Lights', 'mdi:lightbulb-group-outline'), ...cards);
const comfort = (...cards: object[]) => section(1, heading('Comfort', 'mdi:thermometer'), ...cards);
const day = (card: object) => section(1, heading('Over the day', 'mdi:chart-line'), card);

export default [
  view('living-room', 'Living room', 'mdi:sofa-outline', [
    hero('living_room', 424),
    section(1, full('media', { entity: 'media_player.living_room_speaker' }), full('media', { entity: 'media_player.living_room_tv', icon: 'mdi:television', media_layout: 'music' })),
    lights(line('light.living_room_lamp', { icon: 'mdi:floor-lamp-outline' }), tile('light.living_room_ceiling', CEILING), tile('light.tv_strip', { icon: 'mdi:led-strip-variant' })),
    comfort(tile('climate.living_room', THERMOSTAT), tile('cover.patio_door'), tile('fan.living_room'), tile('sensor.living_room_co2', AIR)),
    day(temperature('living_room', { secondary_entity: 'sensor.living_room_humidity', secondary_name: 'Humidity' })),
  ]),
  view('kitchen', 'Kitchen', 'mdi:silverware-fork-knife', [
    hero('kitchen', 434),
    section(1, full('calendar', { title: 'To buy', content: 'tasks', lists: ['todo.shopping_list'] }), tile('sensor.fridge_temperature', { icon: 'mdi:fridge-outline', height: 92 }), tile('climate.kitchen', { ...THERMOSTAT, height: 92 })),
    section(1, heading('Cooking', 'mdi:chef-hat'), tile('sensor.oven', { icon: 'mdi:stove', height: 131 }), tile('fan.cooker_hood', { icon: 'mdi:air-filter', height: 131 }), tile('light.kitchen_island', { icon: 'mdi:light-recessed', height: 131 }), tile('switch.coffee_maker', { ...COFFEE, height: 131 })),
    section(1, heading('After the meal', 'mdi:dishwasher'), full('appliances', { title: 'Machines', appliances: [MACHINES[2]] }), tile('binary_sensor.kitchen_leak', { height: 124 }), tile('light.kitchen', { ...CEILING, name: 'Ceiling light', height: 124 })),
    section(1, heading('Radio', 'mdi:radio'), full('media', { entity: 'media_player.kitchen_radio', media_layout: 'music' }), line('binary_sensor.kitchen_door', { name: 'Kitchen door', height: 97 })),
  ]),
  view('bedroom', 'Bedroom', 'mdi:bed-outline', [
    hero('bedroom', 424),
    section(1, tile('climate.bedroom', { ...THERMOSTAT, height: 170 }), tile('media_player.bedroom_speaker', { name: 'Speaker', height: 170 }), graph('sensor.bedroom_co2', { name: 'Air quality', icon: 'mdi:molecule-co2', graph_height: 125 })),
    lights(line('light.bedside', { icon: 'mdi:lamp-outline' }), tile('light.bedroom_ceiling', { ...CEILING, name: 'Ceiling light' }), tile('cover.bedroom_shutter', { name: 'Shutter' })),
    comfort(line('switch.air_purifier', { icon: 'mdi:air-purifier' }), tile('binary_sensor.bedroom_window', { name: 'Window' }), tile('sensor.bedroom_co2', AIR)),
    section(1, heading('Over the night', 'mdi:chart-line'), temperature('bedroom')),
  ]),
  view('bathroom', 'Bathroom', 'mdi:shower-head', [
    hero('bathroom', 424),
    section(1, full('appliances', { title: 'Machines', appliances: MACHINES.slice(0, 2) }), tile('climate.bathroom', { ...THERMOSTAT, height: 98 }), tile('switch.towel_warmer', { ...TOWEL, height: 98 }), tile('fan.bathroom_fan', { icon: 'mdi:fan', height: 98 }), tile('binary_sensor.bathroom_leak', { name: 'Water leak', height: 98 })),
    lights(line('light.mirror', { icon: 'mdi:mirror' }), line('light.bathroom_ceiling', CEILING)),
    section(1, heading('Water', 'mdi:water-outline'), line('sensor.hot_water', { icon: 'mdi:water-boiler', name: 'Hot water' }), line('sensor.water_today', { icon: 'mdi:water' })),
    day(graph('sensor.bathroom_humidity', { name: 'Humidity', icon: 'mdi:water-percent' })),
  ]),
  view('outside', 'Outside', 'mdi:pine-tree', [
    header('Outside', 'sensor.outdoor_temperature', 'sensor.outdoor_humidity'),
    section(2, full('weather', { entity: 'weather.home', scene: 'house', height: 424, show_daily: true, days: 5, hours: 8 })),
    section(1, full('transport', { title: 'Gare de Lyon', walk_minutes: 4, lines: [{ line: '14', entity: 'sensor.idfm_gare_de_lyon_saint_denis_pleyel_0', traffic: 'binary_sensor.idfm_14_gare_de_lyon' }, { line: 'A', entity: 'sensor.idfm_gare_de_lyon_marne_la_vallee_chessy_0' }, { line: '87', entity: 'sensor.idfm_gare_de_lyon_diderot_champ_de_mars_0', stop: 'Diderot' }] }),
      tile('lock.gate', { icon: 'mdi:gate', height: 168 }), tile('cover.garage', { height: 168 })),
    section(1, heading('Garden', 'mdi:sprout-outline'), tile('light.porch', { icon: 'mdi:wall-sconce-flat-outline' }), tile('light.garden', { icon: 'mdi:outdoor-lamp' }), tile('switch.sprinklers', { icon: 'mdi:sprinkler-variant', name: 'Sprinklers' }), tile('sensor.garden_soil', { icon: 'mdi:sprout-outline' })),
    section(1, heading('Entrances', 'mdi:door'), line('lock.entrance'), line('lock.garage')),
    day(temperature('outdoor')),
  ]),
  view('energy', 'Energy', 'mdi:flash', [
    header('Energy', 'sensor.power'),
    section(1, heading('Right now', 'mdi:flash'), full('energy-flow', { solar: 'sensor.pv_power', grid: 'sensor.grid_power', battery: 'sensor.battery_power', battery_level: 'sensor.home_battery', home: 'sensor.power' })),
    section(1, heading('Over the day', 'mdi:chart-bar'), graph('sensor.power', { name: 'Consumption', icon: 'mdi:home-lightning-bolt-outline', secondary_entity: 'sensor.energy_today', secondary_name: 'Today', graph_height: 64 }), graph('sensor.solar_power', { name: 'Solar production', icon: 'mdi:solar-power-variant', secondary_entity: 'sensor.solar_today', secondary_name: 'Today', graph_height: 64 })),
    section(1, heading('In figures', 'mdi:counter'), ...([['cost_today', 'currency-eur'], ['energy_month', 'calendar-month-outline'], ['self_consumption', 'solar-power'], ['water_today', 'water'], ['home_battery', 'home-battery-outline'], ['car_battery', 'ev-station']].map(([id, icon]) => tile(`sensor.${id}`, { icon: `mdi:${icon}`, height: 121 })))),
    section(3, heading('Outlets and chargers', 'mdi:power-socket-eu'), tile('switch.car_charger', { icon: 'mdi:ev-plug-type2' }), tile('switch.water_heater', { icon: 'mdi:water-boiler' }), tile('switch.office_outlet', OUTLET), tile('switch.tv_outlet', OUTLET), tile('switch.coffee_maker', COFFEE), tile('switch.towel_warmer', TOWEL)),
  ]),
];
