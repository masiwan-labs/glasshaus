// First page of the example dashboard and of the demo: a sections view, arranged like the showcase images of the READMEs.
// The first screen is the living part of the house (weather, rooms, energy, music); below it, the cards that look after it.
// Columns end at the same height on a large screen thanks to `height`: check them after changing a card's size.
const B = '/my-home';
const card = (type: string, o = {}) => ({ type: `custom:glasshaus-${type}-card`, ...o });
const wide = (columns: number | 'full', c: object) => ({ ...c, grid_options: { columns } });
const full = (type: string, o = {}) => wide('full', card(type, o));
const tile = (entity: string, o = {}) => wide(6, card('tile', { entity, height: 150, ...o }));
const section = (span: number, ...cards: object[]) => ({ type: 'grid', column_span: span, cards });
const room = (id: string, name: string, icon: string, buttons: unknown[], o = {}) => wide(12, card('room', {
  name, icon, temperature: `sensor.${id}_temperature`, humidity: `sensor.${id}_humidity`, navigation_path: `${B}/${id.replace('_', '-')}`, buttons, ...o }));

export default {
  title: 'Home', path: 'home', icon: 'mdi:home', type: 'sections', max_columns: 3,
  sections: [
    section(3,
      full('header', { title: 'My home', home_path: `${B}/home`, summary: true, badges: [{ entity: 'sensor.outdoor_temperature' }], chips: [
        { name: 'Climate', temperature: ['living_room', 'kitchen', 'bedroom', 'bathroom'].map((r) => `sensor.${r}_temperature`) },
        { domain: 'light', tap_action: { action: 'navigate', navigation_path: `${B}/living-room` } }, { domain: 'person' }, { domain: 'media_player' }, { domain: 'cover', name: 'Shutters' }] }),
      full('alerts', { open_minutes: 10, battery_threshold: 20, alerts: [{ entity: 'binary_sensor.bedroom_window', state: 'on', condition_entity: 'climate.bedroom', condition_state: 'heat', severity: 'warning',
        icon: 'mdi:radiator-off', message: 'Bedroom window open while the heating is on',
        action: { label: 'Turn off', action: 'perform-action', perform_action: 'climate.set_hvac_mode', target: { entity_id: 'climate.bedroom' }, data: { hvac_mode: 'off' } } }] })),
    section(2,
      full('weather', { entity: 'weather.home', scene: 'house', height: 395, show_daily: true, days: 4, hours: 7 }),
      room('living_room', 'Living room', 'mdi:sofa-outline', [{ entity: 'light.living_room_ceiling', icon: 'mdi:ceiling-light-outline' }, { entity: 'light.living_room_lamp', icon: 'mdi:floor-lamp-outline' }, 'media_player.living_room_tv', 'cover.patio_door'],
        { active_entity: 'binary_sensor.living_room_motion' }),
      room('kitchen', 'Kitchen', 'mdi:silverware-fork-knife', ['light.kitchen', { entity: 'light.kitchen_island', icon: 'mdi:light-recessed' }, { entity: 'switch.coffee_maker', icon: 'mdi:coffee-maker-outline' }]),
      tile('light.living_room_lamp', { icon: 'mdi:floor-lamp-outline' }), tile('light.kitchen_island', { icon: 'mdi:light-recessed' }), tile('cover.patio_door'), tile('climate.living_room', { name: 'Thermostat' })),
    section(1,
      full('energy-flow', { solar: 'sensor.pv_power', grid: 'sensor.grid_power', battery: 'sensor.battery_power', battery_level: 'sensor.home_battery', home: 'sensor.power' }),
      full('media', { entity: 'media_player.living_room_speaker' }),
      tile('sensor.home_battery', { label: 'Storage', name: 'Battery', height: 100 }), tile('lock.entrance', { height: 100 })),
    section(1, full('heating')),
    section(1, full('security'), full('appliances', { compact: true, appliances: [{ entity: 'sensor.washing_machine', name: 'Washer' }, 'sensor.dryer', 'sensor.dishwasher'] })),
    section(1, full('calendar', { title: 'Coming up', content: 'calendar', calendars: ['calendar.family', 'calendar.work'], max_events: 3 }),
      full('vacuum', { entity: 'vacuum.robot', compact: true, rooms: ['living_room', 'kitchen', 'bedroom'] })),
  ],
};
