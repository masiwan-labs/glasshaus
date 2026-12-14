// Screens arranged by hand for the README header image (docs/images/preview-themes.png, built by build-images.ts):
// the best of the library on one screen each, with demo entities. Not a dashboard to paste: see dashboard/dashboard.ts.
const B = '/my-home';
const nav = { type: 'custom:glasshaus-nav-card', span: 4, mobile_span: 2, items: [
  { icon: 'mdi:home', path: `${B}/home`, name: 'Home' }, { icon: 'mdi:sofa-outline', path: `${B}/living-room`, name: 'Living room' },
  { icon: 'mdi:silverware-fork-knife', path: `${B}/kitchen`, name: 'Kitchen' }, { icon: 'mdi:bed-outline', path: `${B}/bedroom`, name: 'Bedroom' },
  { icon: 'mdi:shower-head', path: `${B}/bathroom`, name: 'Bathroom' }, { icon: 'mdi:pine-tree', path: `${B}/outside`, name: 'Outside' },
  { icon: 'mdi:flash', path: `${B}/energy`, name: 'Energy' }] };
const tile = (entity, extra = {}) => ({ type: 'custom:glasshaus-tile-card', entity, ...extra });
const graph = (entity, extra = {}) => ({ type: 'custom:glasshaus-graph-card', entity, span: 2, ...extra });
const layout = (cards) => ({ type: 'custom:glasshaus-layout-card', columns: 4, mobile_columns: 2, cards: [...cards, nav] });

const desktop = layout([
  { type: 'custom:glasshaus-header-card', span: 4, mobile_span: 2, title: 'My home', home_path: `${B}/home`,
    badges: [{ entity: 'sensor.living_room_temperature' }, { entity: 'sensor.power' }, { domain: 'lock', icon: 'mdi:lock-open-variant' }] },
  { type: 'custom:glasshaus-chips-card', span: 4, mobile_span: 2, chips: [
    { name: 'Climate', temperature: ['sensor.living_room_temperature', 'sensor.kitchen_temperature', 'sensor.bedroom_temperature', 'sensor.bathroom_temperature'] },
    { domain: 'light' }, { domain: 'person' }, { domain: 'media_player' }, { domain: 'cover', name: 'Shutters' }] },
  { type: 'custom:glasshaus-weather-card', entity: 'weather.home', span: 2, row_span: 2, show_daily: true, days: 3 },
  graph('sensor.power', { name: 'Consumption', icon: 'mdi:flash', secondary_entity: 'sensor.energy_today', secondary_name: 'Today' }),
  graph('sensor.living_room_temperature', { name: 'Living room', icon: 'mdi:thermometer', secondary_entity: 'sensor.living_room_humidity', secondary_name: 'Humidity' }),
  { type: 'custom:glasshaus-media-card', entity: 'media_player.living_room_speaker', span: 2 },
  tile('light.living_room_lamp', { icon: 'mdi:floor-lamp-outline' }),
  tile('light.tv_strip', { icon: 'mdi:led-strip-variant' }),
  { type: 'custom:glasshaus-room-card', name: 'Living room', icon: 'mdi:sofa-outline', span: 2, temperature: 'sensor.living_room_temperature', humidity: 'sensor.living_room_humidity',
    active_entity: 'binary_sensor.living_room_motion',
    buttons: [{ entity: 'light.living_room_ceiling', icon: 'mdi:ceiling-light-outline' }, { entity: 'light.living_room_lamp', icon: 'mdi:floor-lamp-outline' }, 'media_player.living_room_tv', 'cover.patio_door'] },
  tile('climate.living_room'),
  tile('lock.entrance'),
]);
const livingRoom = layout([
  { type: 'custom:glasshaus-header-card', span: 4, mobile_span: 2, title: 'Living room', subtitle: 'My home', icon: 'mdi:chevron-left', home_path: `${B}/home`,
    badges: [{ entity: 'sensor.living_room_temperature' }] },
  tile('light.living_room_lamp', { icon: 'mdi:floor-lamp-outline' }),
  tile('light.tv_strip', { icon: 'mdi:led-strip-variant' }),
  tile('light.hallway'),
  tile('climate.living_room'),
  { type: 'custom:glasshaus-media-card', entity: 'media_player.living_room_speaker', span: 2 },
  { type: 'custom:glasshaus-room-card', name: 'Living room', icon: 'mdi:sofa-outline', span: 2, temperature: 'sensor.living_room_temperature', humidity: 'sensor.living_room_humidity',
    buttons: [{ entity: 'light.living_room_ceiling', icon: 'mdi:ceiling-light-outline' }, { entity: 'light.living_room_lamp', icon: 'mdi:floor-lamp-outline' }, 'media_player.living_room_tv', 'cover.patio_door'] },
]);
const energy = layout([
  { type: 'custom:glasshaus-header-card', span: 4, mobile_span: 2, title: 'Energy', subtitle: 'My home', icon: 'mdi:chevron-left', home_path: `${B}/home`, badges: [{ entity: 'sensor.power' }] },
  graph('sensor.power', { name: 'Consumption', icon: 'mdi:home-lightning-bolt-outline', secondary_entity: 'sensor.energy_today', secondary_name: 'Today', graph_height: 90 }),
  tile('sensor.home_battery', { icon: 'mdi:home-battery-outline', label: 'Storage', name: 'Home battery' }),
  tile('sensor.car_battery', { icon: 'mdi:ev-station', label: 'Charging', name: 'Electric car' }),
  tile('sensor.grid', { icon: 'mdi:transmission-tower', label: 'Power', name: 'Grid' }),
  tile('sensor.water_today', { icon: 'mdi:water', label: 'Today', name: 'Water' }),
  graph('sensor.bedroom_co2', { name: 'Air quality', icon: 'mdi:molecule-co2' }),
]);

export default { desktop, livingRoom, energy };
