// Info for the glasshaus-air-quality-card card (fields described in src/catalog.ts).
// Its place in Home Assistant ("Add card"), its page and its thumbnail on the site come from it.
import type { CardInfo } from '../../types.ts';
export default {
  order: 74, group: 'Home',
  tag: 'glasshaus-air-quality-card', className: 'GlasshausAirQualityCard',
  name: 'Air quality',
  summary: 'The air of each room, and when to open the windows',
  description: 'The air of each room, and what to do about it: open the window, close it, turn on the purifier',
  example: `type: custom:glasshaus-air-quality-card
rooms:                    # optional: every room with an air sensor when left out
  - bedroom               # an area: its sensors, windows and purifier are found
  - name: Study
    sensors: [sensor.study_co2, sensor.study_humidity]
    windows: [binary_sensor.study_window]
    purifier: fan.study_purifier`,
  notes: `Without \`rooms\`, the card shows every room that has a CO₂, particle (PM2.5, PM10), VOC, NO₂, radon or carbon monoxide sensor,
with its humidity. Without any of these sensors, it goes by humidity alone.

**The advice** comes first, one line for all the rooms it concerns:

- *Open the window* when the air is stale (CO₂ from 1000 ppm, VOC, NO₂, radon), dusty or damp, with how long: 5 minutes in the cold, 10 otherwise.
- *5 minutes at most*, or *close the window*, when the air outside is polluted. A damp room is only aired if the air outside would dry it.
- *Turn on the air purifier*, with its button, for particles in a room that has one.
- *You can close the window* once the air is good again and it is cold or very hot outside.

**The four levels** (good, fair, poor, bad) follow the World Health Organization for particles, NO₂ and carbon monoxide.
The air outside comes from your outdoor sensors or an air quality integration, its temperature and humidity from the weather.

**Alerts:** the Alerts card repeats the advice, and a glass notification shows it on every open screen (*Glasshaus › Home Assistant › Glass notifications*).
Humidity alone never alerts: every shower would. The card is no substitute for a carbon monoxide alarm.

\`details: true\` shows every measure with its scale. Tapping a room opens the history of its worst measure.`,
  images: [{
    file: 'air-quality', caption: 'Air quality', width: 420,
    tagline: 'The air of each room, and when to open the windows.',
    config: { type: 'custom:glasshaus-air-quality-card' },
    example: 'type: custom:glasshaus-air-quality-card',
  }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ txt, yes }) => ({
    position: 9,
    init: { title: 'Air quality' },
    fields: [txt('title', 'Title'), yes('details', 'Every measure, with its scale'), yes('show_outside', 'Show the air outside', true)],
  }),
  // Fake entities added to the demo for this card: [entity_id, state, attributes]
  demo: [
    ['sensor.office_co2', '1240', { friendly_name: 'Office CO₂', device_class: 'carbon_dioxide', unit_of_measurement: 'ppm', state_class: 'measurement' }],
    ['sensor.living_room_pm25', '6', { friendly_name: 'Living room PM2.5', device_class: 'pm25', unit_of_measurement: 'µg/m³', state_class: 'measurement' }],
    ['sensor.outdoor_pm25', '9', { friendly_name: 'Outdoor PM2.5', device_class: 'pm25', unit_of_measurement: 'µg/m³', state_class: 'measurement' }],
  ],
} satisfies CardInfo;
