// Info for glasshaus-room-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 60, group: 'Devices',
  tag: 'glasshaus-room-card', className: 'GlassRoomCard',
  name: 'Room',
  summary: 'Room with temperature, humidity and quick buttons',
  description: 'Room: temperature, humidity and quick buttons, on a glass that takes the colour of the lights that are on',
  example: `type: custom:glasshaus-room-card
name: Living room
icon: mdi:sofa-outline
temperature: sensor.living_room_temperature
humidity: sensor.living_room_humidity
active_entity: binary_sensor.living_room_motion   # tints the card while it is on
navigation_path: /my-home/living-room
buttons:
  - entity: light.living_room_lamp
    icon: mdi:floor-lamp-outline
  - media_player.living_room_tv
  - fan.living_room`,
  notes: 'In the visual editor, picking the Home Assistant area (`area`) fills in the name, icon, temperature and humidity sensors, presence and buttons.\n'
    + 'The glass takes the real colour of the lights that are on, as strongly as they are bright: those of the buttons and of the area, or the ones in `lights`. '
    + '`light_glow: false` turns it off. While a light is on, presence (`active_entity`) shows as a dot on the icon.',
  images: [{
    file: 'room', caption: 'Room', width: 420, gesture: { type: 'tap', x: 0.087, y: 0.72 }, tagline: 'Temperature, humidity and quick buttons, on a glass lit by the room’s lights.',
    example: `type: custom:glasshaus-room-card
name: Living room
icon: mdi:sofa-outline
temperature: sensor.living_room_temperature
humidity: sensor.living_room_humidity
navigation_path: /my-home/living-room
buttons:
  - light.living_room_lamp
  - media_player.living_room_tv
  - fan.living_room`,
  }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ ent, txt, multi, yes }) => ({ position: 2, init: { name: 'Living room', icon: 'mdi:sofa-outline', temperature: 'sensor.living_room_temperature', humidity: 'sensor.living_room_humidity',
    active_entity: 'binary_sensor.living_room_motion', buttons: ['light.living_room_lamp', 'media_player.living_room_tv', 'fan.living_room'] }, fields: [
    txt('name', 'Name'), txt('icon', 'Icon', { ph: 'mdi:sofa-outline' }),
    ent('temperature', 'Temperature sensor', ['sensor'], { dc: 'temperature' }), ent('humidity', 'Humidity sensor', ['sensor'], { dc: 'humidity' }),
    ent('active_entity', 'Entity that tints the card', ['binary_sensor']), txt('navigation_path', 'Room view', { ph: '/my-home/living-room' }),
    multi('buttons', 'Quick buttons', ['light', 'fan', 'media_player', 'cover', 'switch', 'lock']), yes('light_glow', 'Glass coloured by the lights', true)] }),
} satisfies CardInfo;
