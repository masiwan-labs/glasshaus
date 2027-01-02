// First page of the example dashboard and of the demo: the house in one card, the weather, the rooms as pictures lit by their real lamps, then what looks after the house.
// Columns end at the same height on a large screen thanks to `height`: check them after changing a card's size.
import { BASE, CALENDARS, MACHINES, card, full, heading, section, tile, view, wide } from './parts.ts';
const ROOMS = ['living_room', 'kitchen', 'bedroom', 'bathroom'];
const room = (area: string) => wide(12, card('room-scene', { area, compact: true, navigation_path: `${BASE}/${area.replace('_', '-')}` }));

export default view('home', 'Home', 'mdi:home', [
  section(3, full('header', { title: 'My home', home_path: `${BASE}/home`, summary: true, show_alerts: true, chips_icons: true,
    chips: [{ name: 'Climate', temperature: ROOMS.map((r) => `sensor.${r}_temperature`) }, { domain: 'light' }, { domain: 'person' }, { domain: 'media_player' }, { domain: 'cover', name: 'Shutters' }],
    alerts: [{ entity: 'binary_sensor.bedroom_window', state: 'on', condition_entity: 'climate.bedroom', condition_state: 'heat', severity: 'warning',
      icon: 'mdi:radiator-off', message: 'Bedroom window open while the heating is on',
      action: { label: 'Turn off', action: 'perform-action', perform_action: 'climate.set_hvac_mode', target: { entity_id: 'climate.bedroom' }, data: { hvac_mode: 'off' } } }] })),
  section(1, heading('Outside', 'mdi:weather-partly-cloudy'), full('weather', { entity: 'weather.home', scene: 'house', height: 400, show_daily: true, days: 4, hours: 6 })),
  section(2, heading('Rooms', 'mdi:floor-plan'), ...ROOMS.map(room)),
  section(1, heading('Calendar', 'mdi:calendar-blank-outline'), full('calendar', { title: 'Coming up', content: 'calendar', calendars: CALENDARS, max_events: 2 }), full('media', { entity: 'media_player.living_room_speaker' })),
  section(1, heading('Comfort and security', 'mdi:shield-home-outline'), full('heating', { compact: true, all_off: false }), full('security', { compact: true }), tile('lock.entrance', { height: 163 }), tile('light.hallway', { height: 163 })),
  section(1, heading('Housework', 'mdi:washing-machine'), full('appliances', { compact: true, appliances: MACHINES }), full('vacuum', { entity: 'vacuum.robot', compact: true, rooms: ['living_room', 'kitchen', 'bedroom', 'bathroom', 'entrance'] })),
]);
