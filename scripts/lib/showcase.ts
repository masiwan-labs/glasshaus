// Dashboards arranged for the showcase images of the READMEs and the website (composed by showcase-images.ts):
// Home Assistant sections views made only of Glasshaus cards, in a made-up house at a chosen time of day.
// Not dashboards to paste: see dashboard/dashboard.ts.
// Columns end at the same height thanks to `height` and `graph_height`: check them after changing a card's size.
const B = '/my-home';
const card = (type: string, o = {}) => ({ type: `custom:glasshaus-${type}-card`, ...o });
const wide = (columns: number | 'full', c: object) => ({ ...c, grid_options: { columns } });
const full = (type: string, o = {}) => wide('full', card(type, o));
const tile = (entity: string, o = {}) => wide(6, card('tile', { entity, height: 150, ...o }));
const section = (span: number, ...cards: object[]) => ({ type: 'grid', column_span: span, cards });

const footer = { card: card('nav', { floating: false, items: [
  { icon: 'mdi:home', path: `${B}/home`, name: 'Home' }, { icon: 'mdi:sofa-outline', path: `${B}/living-room`, name: 'Living room' },
  { icon: 'mdi:silverware-fork-knife', path: `${B}/kitchen`, name: 'Kitchen' }, { icon: 'mdi:bed-outline', path: `${B}/bedroom`, name: 'Bedroom' },
  { icon: 'mdi:shower-head', path: `${B}/bathroom`, name: 'Bathroom' }, { icon: 'mdi:pine-tree', path: `${B}/outside`, name: 'Outside' },
  { icon: 'mdi:flash', path: `${B}/energy`, name: 'Energy' }] }) };
const view = (...sections: object[]) => ({ title: 'Home', path: 'home', type: 'sections', max_columns: 3, sections, footer });

const LIGHTS = { domain: 'light' }, PEOPLE = { domain: 'person' }, MEDIA = { domain: 'media_player' }, SHUTTERS = { domain: 'cover', name: 'Shutters' };
const CLIMATE = { name: 'Climate', temperature: ['living_room', 'kitchen', 'bedroom', 'bathroom'].map((r) => `sensor.${r}_temperature`) };
const header = (chips: object[]) => full('header', { title: 'My home', home_path: `${B}/home`, summary: true, show_alerts: true, chips_icons: true, badges: [{ entity: 'sensor.outdoor_temperature' }], chips });
const room = (id: string, name: string, icon: string, buttons: unknown[], o = {}) => card('room', {
  name, icon, temperature: `sensor.${id}_temperature`, humidity: `sensor.${id}_humidity`, navigation_path: `${B}/${id.replace('_', '-')}`, buttons, ...o });
const living = room('living_room', 'Living room', 'mdi:sofa-outline', [{ entity: 'light.living_room_ceiling', icon: 'mdi:ceiling-light-outline' },
  { entity: 'light.living_room_lamp', icon: 'mdi:floor-lamp-outline' }, 'cover.patio_door'], { active_entity: 'binary_sensor.living_room_motion' });
const kitchen = room('kitchen', 'Kitchen', 'mdi:silverware-fork-knife', ['light.kitchen', { entity: 'light.kitchen_island', icon: 'mdi:light-recessed' },
  { entity: 'switch.coffee_maker', icon: 'mdi:coffee-maker-outline' }]);
const bedroom = room('bedroom', 'Bedroom', 'mdi:bed-outline', [{ entity: 'light.bedside', icon: 'mdi:lamp-outline' }, 'light.bedroom_ceiling', 'cover.bedroom_shutter']);
const bathroom = room('bathroom', 'Bathroom', 'mdi:shower-head', [{ entity: 'light.mirror', icon: 'mdi:mirror' }, 'fan.bathroom_fan', { entity: 'switch.towel_warmer', icon: 'mdi:radiator' }]);
const energyFlow = full('energy-flow', { solar: 'sensor.pv_power', grid: 'sensor.grid_power', battery: 'sensor.battery_power', battery_level: 'sensor.home_battery', home: 'sensor.power' });
const music = (o = {}) => full('media', { entity: 'media_player.living_room_speaker', ...o });
const lamp = tile('light.living_room_lamp', { icon: 'mdi:floor-lamp-outline' });
const thermostat = tile('climate.living_room', { name: 'Thermostat' });
const battery = { label: 'Storage', name: 'Battery' };

/* The whole house on one screen: the cards the wall tablet does not show, with room to breathe */
const home = view(
  section(3, header([LIGHTS, PEOPLE, SHUTTERS, MEDIA])),
  section(1, full('weather', { entity: 'weather.home', scene: 'house', height: 270 }), full('heating')),
  section(1, wide(6, living), wide(6, kitchen), full('calendar', { title: 'Coming up', content: 'calendar', max_events: 3 }), full('appliances', { compact: true, appliances: [{ entity: 'sensor.washing_machine', name: 'Washer' }, 'sensor.dryer', 'sensor.dishwasher'] })),
  section(1, energyFlow, full('vacuum', { entity: 'vacuum.robot', rooms: ['living_room', 'kitchen', 'bedroom'] })),
);
/* The same dashboard, morning and evening */
const moments = view(
  section(3, header([CLIMATE, LIGHTS, PEOPLE, MEDIA, SHUTTERS])),
  section(2, full('weather', { entity: 'weather.home', scene: 'house', height: 395, show_daily: true, days: 4, hours: 7 }), wide(12, living), wide(12, kitchen),
    lamp, tile('light.kitchen_island', { icon: 'mdi:light-recessed' }), tile('cover.patio_door'), thermostat),
  section(1, energyFlow, music(), tile('sensor.home_battery', { ...battery, height: 100 }), tile('lock.entrance', { height: 100 })),
);
/* Wall tablet: only what matters */
const wall = view(
  section(3, header([LIGHTS, PEOPLE, SHUTTERS])),
  section(2, full('weather', { entity: 'weather.home', scene: 'house', height: 408, show_daily: true, days: 3 }), ...[living, kitchen, bedroom, bathroom].map((c) => wide(6, c))),
  section(1, music({ large_art: true }), thermostat, lamp, tile('lock.entrance'), tile('sensor.home_battery', battery)),
);

/* The made-up house: [state, attributes] by entity, on top of the demo's */
type States = Record<string, [string, Record<string, unknown>?]>;
/* A drawn sunset over dunes, in place of an album cover */
const COVER = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#283a72"/><stop offset=".55" stop-color="#d9856c"/><stop offset="1" stop-color="#f7cf95"/></linearGradient></defs><path fill="url(#a)" d="M0 0h300v300H0z"/><circle cx="150" cy="150" r="58" fill="#ffe7bd"/><path fill="#a5566a" d="M0 190q80-45 160-10t140-20v140H0z"/><path fill="#5d3a63" d="M0 225q90-35 170 0t130-10v85H0z"/><path fill="#2a2348" d="M0 262q110-32 300-4v42H0z"/></svg>').replace(/\(/g, '%28').replace(/\)/g, '%29')}`;
const always: States = {
  'media_player.living_room_speaker': ['playing', { media_title: 'Golden Hour', media_artist: 'Slow Dunes', entity_picture: COVER, media_duration: 254, media_position: 96 }],
  'person.guest': ['not_home'], 'lock.garage': ['locked'],
};
const morning: States = { ...always,
  'sun.sun': ['above_horizon'], 'weather.home': ['sunny', { temperature: 23 }], 'sensor.outdoor_temperature': ['23.4'],
  'light.hallway': ['off'], 'light.living_room_lamp': ['off'], 'light.tv_strip': ['off'], 'light.kitchen_island': ['off'], 'light.porch': ['off'],
  'cover.bedroom_shutter': ['open', { current_position: 100 }], 'climate.living_room': ['heat', { hvac_action: 'idle', current_temperature: 21.4, temperature: 20 }],
  'sensor.pv_power': ['3.8'], 'sensor.power': ['640'], 'sensor.grid_power': ['-1960'], 'sensor.battery_power': ['-1200'], 'sensor.home_battery': ['74'],
};
const evening: States = { ...always,
  'sun.sun': ['below_horizon'], 'weather.home': ['clear-night', { temperature: 17 }], 'sensor.outdoor_temperature': ['17.2'],
  'light.hallway': ['on', { brightness: 90 }], 'light.living_room_lamp': ['on', { brightness: 190, rgb_color: [255, 176, 96] }],
  'light.kitchen_island': ['on', { brightness: 210, rgb_color: [255, 200, 130] }], 'light.bedside': ['on', { brightness: 80, rgb_color: [255, 170, 90] }],
  'cover.patio_door': ['closed', { current_position: 0 }], 'person.sam': ['home'],
  'sensor.pv_power': ['0'], 'sensor.power': ['1120'], 'sensor.grid_power': ['0'], 'sensor.battery_power': ['1120'], 'sensor.home_battery': ['88'],
};
const busy: States = { ...evening, 'vacuum.robot': ['cleaning'], 'sensor.robot_cleaning_area': ['18'], 'sensor.robot_cleaning_time': ['24'], 'sensor.robot_cleaning_progress': ['62'],
  'sensor.robot_filter_left': ['58'], 'sensor.sam_phone_battery_level': ['68'] };
const sunset: States = { ...evening, 'sun.sun': ['above_horizon', { elevation: 2 }], 'weather.home': ['partlycloudy', { temperature: 19 }], 'sensor.outdoor_temperature': ['19'] };

export interface Screen { view: object; states: States; theme: string; look: 'light' | 'dark'; time: string; size: { width: number; height: number }; airy?: boolean }
export default {
  home: { view: home, states: busy, theme: 'Glasshaus Midnight', look: 'dark', time: '20:42', size: { width: 1440, height: 944 }, airy: true },
  day: { view: moments, states: morning, theme: 'Glasshaus Dune', look: 'light', time: '10:30', size: { width: 1440, height: 909 } },
  night: { view: moments, states: evening, theme: 'Glasshaus Dune', look: 'dark', time: '21:12', size: { width: 1440, height: 909 } },
  wall: { view: wall, states: sunset, theme: 'Glasshaus Sage', look: 'dark', time: '18:36', size: { width: 1280, height: 800 } },
} satisfies Record<string, Screen>;
