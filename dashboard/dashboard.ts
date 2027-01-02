// The example house with the old "Layout" card: the dashboard that the wizard demo offers to convert, and the card settings
// used by the README images. The example dashboard itself (YAML and demo) is written in home.ts and rooms.ts;
// only its navigation bar comes from here.

const BASE = '/my-home';
const nav = {
  type: 'custom:glasshaus-nav-card', span: 4, mobile_span: 2,
  items: [
    { icon: 'mdi:home', path: `${BASE}/home`, name: 'Home' },
    { icon: 'mdi:sofa-outline', path: `${BASE}/living-room`, name: 'Living room' },
    { icon: 'mdi:silverware-fork-knife', path: `${BASE}/kitchen`, name: 'Kitchen' },
    { icon: 'mdi:bed-outline', path: `${BASE}/bedroom`, name: 'Bedroom' },
    { icon: 'mdi:shower-head', path: `${BASE}/bathroom`, name: 'Bathroom' },
    { icon: 'mdi:pine-tree', path: `${BASE}/outside`, name: 'Outside' },
    { icon: 'mdi:flash', path: `${BASE}/energy`, name: 'Energy' },
  ],
};
const roomHeader = (title: string, temp?: string, hum?: string) => ({
  type: 'custom:glasshaus-header-card', span: 4, mobile_span: 2, title, subtitle: 'My home', icon: 'mdi:chevron-left',
  home_path: `${BASE}/home`,
  badges: [temp && { entity: temp }, hum && { entity: hum }].filter(Boolean),
});
const tile = (entity, extra = {}) => ({ type: 'custom:glasshaus-tile-card', entity, ...extra });
const graph = (entity, extra = {}) => ({ type: 'custom:glasshaus-graph-card', entity, span: 2, ...extra });
const view = (path, title, icon, cards) => ({
  title, path, icon, type: 'panel',
  cards: [{ type: 'custom:glasshaus-layout-card', columns: 4, mobile_columns: 2, cards: [...cards, nav] }],
});

export default {
  title: 'My home',
  views: [
    view('home', 'Home', 'mdi:home', [
      { type: 'custom:glasshaus-header-card', span: 4, mobile_span: 2, title: 'My home', home_path: `${BASE}/home`,
        badges: [{ domain: 'lock', icon: 'mdi:lock-open-variant' }, { domain: 'binary_sensor', entities: ['binary_sensor.kitchen_leak', 'binary_sensor.bathroom_leak', 'binary_sensor.hallway_smoke'], icon: 'mdi:alert' }] },
      { type: 'custom:glasshaus-alerts-card', span: 4, mobile_span: 2, open_minutes: 10, battery_threshold: 20,
        alerts: [{ entity: 'binary_sensor.bedroom_window', state: 'on', condition_entity: 'climate.bedroom', condition_state: 'heat', severity: 'warning',
          icon: 'mdi:radiator-off', message: 'Bedroom window open while the heating is on',
          action: { label: 'Turn off', action: 'perform-action', perform_action: 'climate.set_hvac_mode', target: { entity_id: 'climate.bedroom' }, data: { hvac_mode: 'off' } } }] },
      { type: 'custom:glasshaus-chips-card', span: 4, mobile_span: 2, chips: [
        { name: 'Climate', temperature: ['sensor.living_room_temperature', 'sensor.kitchen_temperature', 'sensor.bedroom_temperature', 'sensor.bathroom_temperature'] },
        { domain: 'light', tap_action: { action: 'navigate', navigation_path: `${BASE}/living-room` } },
        { domain: 'person' }, { domain: 'media_player' }, { domain: 'cover', name: 'Shutters' },
      ] },
      // On a large screen, sections go in pairs of equal height: weather | transport, media | energy,
      // then rooms | lights | devices (see docs/images/preview-desktop.png)
      { type: 'custom:glasshaus-weather-card', entity: 'weather.home', scene: 'house', span: 2, row_span: 2, show_daily: true, days: 3 },
      { type: 'custom:glasshaus-transport-card', span: 2, title: 'Gare de Lyon', walk_minutes: 4, lines: [
        { line: '14', entity: 'sensor.idfm_gare_de_lyon_saint_denis_pleyel_0', traffic: 'binary_sensor.idfm_14_gare_de_lyon' },
        { line: 'A', entity: 'sensor.idfm_gare_de_lyon_marne_la_vallee_chessy_0' },
        { line: '87', entity: 'sensor.idfm_gare_de_lyon_diderot_champ_de_mars_0', stop: 'Diderot' }] },
      { type: 'custom:glasshaus-media-card', entity: 'media_player.living_room_speaker', span: 2 },
      graph('sensor.power', { name: 'Consumption', secondary_entity: 'sensor.energy_today', secondary_name: 'Today', icon: 'mdi:flash',
        tap_action: { action: 'navigate', navigation_path: `${BASE}/energy` } }),
      { type: 'custom:glasshaus-room-card', name: 'Living room', icon: 'mdi:sofa-outline', temperature: 'sensor.living_room_temperature', humidity: 'sensor.living_room_humidity',
        active_entity: 'binary_sensor.living_room_motion', navigation_path: `${BASE}/living-room`,
        buttons: [{ entity: 'light.living_room_ceiling', icon: 'mdi:ceiling-light-outline' }, { entity: 'light.living_room_lamp', icon: 'mdi:floor-lamp-outline' }, 'media_player.living_room_tv', 'cover.patio_door'] },
      { type: 'custom:glasshaus-room-card', name: 'Kitchen', icon: 'mdi:silverware-fork-knife', temperature: 'sensor.kitchen_temperature', humidity: 'sensor.kitchen_humidity',
        navigation_path: `${BASE}/kitchen`, buttons: ['light.kitchen', { entity: 'light.kitchen_island', icon: 'mdi:light-recessed' }, { entity: 'switch.coffee_maker', icon: 'mdi:coffee-maker-outline' }] },
      { type: 'custom:glasshaus-room-card', name: 'Bedroom', icon: 'mdi:bed-outline', temperature: 'sensor.bedroom_temperature', humidity: 'sensor.bedroom_humidity',
        info: ['binary_sensor.bedroom_window'], navigation_path: `${BASE}/bedroom`, buttons: [{ entity: 'light.bedside', icon: 'mdi:lamp-outline' }, 'light.bedroom_ceiling', 'cover.bedroom_shutter'] },
      { type: 'custom:glasshaus-room-card', name: 'Bathroom', icon: 'mdi:shower-head', temperature: 'sensor.bathroom_temperature', humidity: 'sensor.bathroom_humidity',
        navigation_path: `${BASE}/bathroom`, buttons: [{ entity: 'light.mirror', icon: 'mdi:mirror' }, 'fan.bathroom_fan', { entity: 'switch.towel_warmer', icon: 'mdi:radiator' }] },
      tile('light.hallway'),
      tile('light.living_room_lamp'),
      tile('light.kitchen_island'),
      tile('light.porch'),
      tile('lock.entrance'),
      tile('climate.living_room'),
      tile('vacuum.robot'),
      tile('switch.coffee_maker'),
    ]),

    view('living-room', 'Living room', 'mdi:sofa-outline', [
      roomHeader('Living room', 'sensor.living_room_temperature', 'sensor.living_room_humidity'),
      { type: 'custom:glasshaus-chips-card', span: 4, mobile_span: 2, chips: [
        { domain: 'light', entities: ['light.living_room_ceiling', 'light.living_room_lamp', 'light.tv_strip'] },
        { entity: 'binary_sensor.living_room_motion', name: 'Presence' }, { entity: 'sensor.living_room_co2', name: 'Air' }] },
      { type: 'custom:glasshaus-media-card', entity: 'media_player.living_room_speaker', span: 2 },
      { type: 'custom:glasshaus-media-card', entity: 'media_player.living_room_tv', span: 2, icon: 'mdi:television' },
      tile('light.living_room_ceiling', { icon: 'mdi:ceiling-light-outline' }),
      tile('light.living_room_lamp', { icon: 'mdi:floor-lamp-outline' }),
      tile('light.tv_strip', { icon: 'mdi:led-strip-variant' }),
      tile('cover.patio_door'),
      tile('climate.living_room'),
      tile('fan.living_room'),
      graph('sensor.living_room_temperature', { name: 'Temperature', icon: 'mdi:thermometer', secondary_entity: 'sensor.living_room_humidity', secondary_name: 'Humidity' }),
    ]),

    view('kitchen', 'Kitchen', 'mdi:silverware-fork-knife', [
      roomHeader('Kitchen', 'sensor.kitchen_temperature', 'sensor.kitchen_humidity'),
      tile('light.kitchen', { icon: 'mdi:ceiling-light-outline' }),
      tile('light.kitchen_island', { icon: 'mdi:light-recessed' }),
      tile('switch.coffee_maker', { icon: 'mdi:coffee-maker-outline' }),
      tile('fan.cooker_hood', { icon: 'mdi:air-filter' }),
      tile('sensor.oven', { icon: 'mdi:stove', label: 'Oven' }),
      tile('sensor.fridge_temperature', { icon: 'mdi:fridge-outline', label: 'Fridge' }),
      tile('binary_sensor.kitchen_leak', { label: 'Water leak' }),
      { type: 'custom:glasshaus-appliances-card', span: 2 },
      { type: 'custom:glasshaus-vacuum-card', entity: 'vacuum.robot', span: 2 },
      graph('sensor.kitchen_temperature', { name: 'Temperature', icon: 'mdi:thermometer', secondary_entity: 'sensor.kitchen_humidity', secondary_name: 'Humidity' }),
      { type: 'custom:glasshaus-media-card', entity: 'media_player.kitchen_radio', span: 2 },
      { type: 'custom:glasshaus-calendar-card', span: 2, calendars: ['calendar.family', { entity: 'calendar.bins', bins: true }], lists: ['todo.shopping_list'], max_events: 4 },
    ]),

    view('bedroom', 'Bedroom', 'mdi:bed-outline', [
      roomHeader('Bedroom', 'sensor.bedroom_temperature', 'sensor.bedroom_humidity'),
      tile('light.bedroom_ceiling', { icon: 'mdi:ceiling-light-outline' }),
      tile('light.bedside', { icon: 'mdi:lamp-outline' }),
      tile('cover.bedroom_shutter'),
      tile('climate.bedroom'),
      tile('binary_sensor.bedroom_window', { label: 'Window' }),
      tile('sensor.bedroom_co2', { label: 'Air quality' }),
      tile('switch.air_purifier', { icon: 'mdi:air-purifier' }),
      tile('media_player.bedroom_speaker'),
      graph('sensor.bedroom_co2', { name: 'CO₂ (24 h)', icon: 'mdi:molecule-co2' }),
    ]),

    view('bathroom', 'Bathroom', 'mdi:shower-head', [
      roomHeader('Bathroom', 'sensor.bathroom_temperature', 'sensor.bathroom_humidity'),
      tile('light.bathroom_ceiling', { icon: 'mdi:ceiling-light-outline' }),
      tile('light.mirror', { icon: 'mdi:mirror' }),
      tile('fan.bathroom_fan', { icon: 'mdi:fan' }),
      tile('switch.towel_warmer', { icon: 'mdi:radiator' }),
      tile('sensor.washing_machine', { icon: 'mdi:washing-machine', label: 'Washing machine' }),
      tile('sensor.dryer', { icon: 'mdi:tumble-dryer', label: 'Dryer' }),
      tile('binary_sensor.bathroom_leak', { label: 'Water leak' }),
      tile('sensor.hot_water', { icon: 'mdi:water-boiler', label: 'Hot water tank' }),
      graph('sensor.bathroom_humidity', { name: 'Humidity (24 h)', icon: 'mdi:water-percent', span: 4, mobile_span: 2 }),
    ]),

    view('outside', 'Outside', 'mdi:pine-tree', [
      roomHeader('Outside', 'sensor.outdoor_temperature', 'sensor.outdoor_humidity'),
      { type: 'custom:glasshaus-weather-card', entity: 'weather.home', scene: 'house', span: 4, mobile_span: 2, show_daily: true, days: 5, hours: 8 },
      tile('lock.gate', { icon: 'mdi:gate', label: 'Gate' }),
      tile('cover.garage'),
      tile('lock.garage'),
      tile('light.porch', { icon: 'mdi:wall-sconce-flat-outline' }),
      tile('light.garden', { icon: 'mdi:outdoor-lamp' }),
      tile('switch.sprinklers', { icon: 'mdi:sprinkler-variant', label: 'Sprinklers' }),
      tile('sensor.garden_soil', { icon: 'mdi:sprout-outline', label: 'Soil moisture' }),
      tile('sensor.mailbox', { icon: 'mdi:mailbox-outline', label: 'Mailbox' }),
      { type: 'custom:glasshaus-transport-card', span: 4, mobile_span: 2, title: 'Gare de Lyon', walk_minutes: 4, lines: [
        { line: '14', entity: 'sensor.idfm_gare_de_lyon_saint_denis_pleyel_0', traffic: 'binary_sensor.idfm_14_gare_de_lyon' },
        { line: 'A', entity: 'sensor.idfm_gare_de_lyon_marne_la_vallee_chessy_0' },
        { line: '87', entity: 'sensor.idfm_gare_de_lyon_diderot_champ_de_mars_0', stop: 'Diderot' }] },
      graph('sensor.outdoor_temperature', { name: 'Outdoor temperature', icon: 'mdi:thermometer' }),
      graph('sensor.rain', { name: 'Rain (24 h)', icon: 'mdi:weather-pouring' }),
    ]),

    view('energy', 'Energy', 'mdi:flash', [
      { ...roomHeader('Energy'), badges: [{ entity: 'sensor.power' }] },
      { type: 'custom:glasshaus-chips-card', span: 4, mobile_span: 2, chips: [
        { entity: 'sensor.energy_today', name: 'Today', icon: 'mdi:lightning-bolt' }, { entity: 'sensor.cost_today', name: 'Cost today', icon: 'mdi:currency-eur' },
        { entity: 'sensor.energy_month', name: 'This month', icon: 'mdi:calendar-month-outline' }, { entity: 'sensor.self_consumption', name: 'Self-consumption', icon: 'mdi:solar-power' }] },
      { type: 'custom:glasshaus-energy-flow-card', span: 2, row_span: 2, solar: 'sensor.pv_power', grid: 'sensor.grid_power', battery: 'sensor.battery_power',
        battery_level: 'sensor.home_battery', home: 'sensor.power' },
      graph('sensor.power', { name: 'Consumption', icon: 'mdi:home-lightning-bolt-outline', secondary_entity: 'sensor.energy_today', secondary_name: 'Today', graph_height: 90 }),
      graph('sensor.solar_power', { name: 'Solar production', icon: 'mdi:solar-power-variant', secondary_entity: 'sensor.solar_today', secondary_name: 'Today', graph_height: 90 }),
      { type: 'custom:glasshaus-heating-card', span: 2, row_span: 2 },
      { type: 'custom:glasshaus-air-quality-card', span: 2 },
      tile('sensor.home_battery', { icon: 'mdi:home-battery-outline', label: 'Battery' }),
      tile('sensor.pv_power', { label: 'Solar' }),
      tile('sensor.car_battery', { icon: 'mdi:ev-station', label: 'Car' }),
      tile('sensor.water_today', { icon: 'mdi:water', label: 'Water' }),
      tile('switch.office_outlet', { icon: 'mdi:power-socket-eu' }),
      tile('switch.tv_outlet', { icon: 'mdi:power-socket-eu' }),
      tile('switch.water_heater', { icon: 'mdi:water-boiler' }),
      tile('switch.car_charger', { icon: 'mdi:ev-plug-type2' }),
    ]),
  ],
};
