// Info for the glasshaus-people-card card (fields described in src/catalog.ts).
// Its place in Home Assistant ("Add card"), its page and its thumbnail on the site come from it.
import type { CardInfo } from '../../types.ts';
export default {
  order: 25, group: 'Home',
  tag: 'glasshaus-people-card', className: 'GlasshausPeopleCard',
  name: 'People',
  summary: 'Who is home: zone, time there and phone battery',
  description: 'Who is home: presence, zone, time since arriving and phone battery',
  example: `type: custom:glasshaus-people-card
entities:                 # optional: everyone when left out
  - person.alex
  - entity: person.sam
    battery: sensor.sam_phone_battery_level   # optional: found automatically from the phone
  - entity: person.jordan
    distance: sensor.home_jordan_distance     # optional: Proximity integration`,
  notes: `Without \`entities\`, the card shows every person of Home Assistant. The phone battery is found automatically
when the person is tracked by their phone (Companion app): its battery sensor on the same device, and the charging state next to it.
\`distance\` takes a sensor from the [Proximity](https://www.home-assistant.io/integrations/proximity/) integration and
adds "12 km · heading home" when the person is away. \`compact: true\` puts the avatars side by side, handy for a wall tablet.
Tapping someone opens their details panel. Pictures come from the person's profile in Home Assistant; without one, their initial is shown.`,
  images: [{
    file: 'people', caption: 'People', width: 420,
    tagline: 'Who is home at a glance: zone, time there, phone battery and distance.',
    config: { type: 'custom:glasshaus-people-card', entities: ['person.alex', 'person.sam', { entity: 'person.jordan', distance: 'sensor.home_jordan_distance' }] },
  }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ multi, txt, yes }) => ({
    position: 10,
    init: { title: 'People', entities: ['person.alex', 'person.sam', 'person.jordan'] },
    fields: [txt('title', 'Title'), multi('entities', 'People (everyone if empty)', ['person']), yes('compact', 'Avatars side by side')],
  }),
  // Fake entities added to the demo for this card: [entity_id, state, attributes]
  demo: [
    ['person.sam', 'Work', { friendly_name: 'Sam', source: 'device_tracker.sam_phone' }],
    ['person.jordan', 'not_home', { friendly_name: 'Jordan', source: 'device_tracker.jordan_phone' }],
    ['zone.work', '1', { friendly_name: 'Work', icon: 'mdi:map-marker', latitude: 48.87, longitude: 2.33, radius: 150 }],
    ['device_tracker.sam_phone', 'Work', { friendly_name: 'Sam’s phone', source_type: 'gps' }],
    ['device_tracker.jordan_phone', 'not_home', { friendly_name: 'Jordan’s phone', source_type: 'gps' }],
    ['sensor.alex_phone_battery_level', '82', { friendly_name: 'Alex’s phone battery', unit_of_measurement: '%', device_class: 'battery' }],
    ['sensor.alex_phone_battery_state', 'Charging', { friendly_name: 'Alex’s phone battery state' }],
    ['sensor.sam_phone_battery_level', '14', { friendly_name: 'Sam’s phone battery', unit_of_measurement: '%', device_class: 'battery' }],
    ['sensor.jordan_phone_battery_level', '57', { friendly_name: 'Jordan’s phone battery', unit_of_measurement: '%', device_class: 'battery' }],
    ['sensor.home_jordan_distance', '12.4', { friendly_name: 'Jordan distance', unit_of_measurement: 'km', device_class: 'distance' }],
    ['sensor.home_jordan_direction_of_travel', 'towards', { friendly_name: 'Jordan direction of travel' }],
  ],
} satisfies CardInfo;
