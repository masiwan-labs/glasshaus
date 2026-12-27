// Info for glasshaus-tile-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 50, group: 'Devices',
  tag: 'glasshaus-tile-card', className: 'GlassTileCard',
  name: 'Tile',
  summary: 'Light, lock, thermostat, shutter, outlet or sensor',
  description: 'Tile for a light, lock, thermostat, shutter, outlet, sensor… A light that is on lights up its tile with its own colour (`light_glow: false` turns it off). A humidity, battery or solar power sensor shows its level on the glass: rippling water, a battery that fills up, a sun that turns with the production (`gauge: none` turns it off). The edge of a thermostat glows softly while it heats or cools.',
  example: `type: custom:glasshaus-tile-card
entity: climate.living_room      # + and − to set the target temperature
image: /local/devices/thermostat.png   # optional: device picture`,
  images: [
    {
      file: 'tile', caption: 'Tile · light', width: 200, narrow: true, gesture: { type: 'drag' },
      config: { type: 'custom:glasshaus-tile-card', entity: 'light.living_room_lamp', icon: 'mdi:floor-lamp-outline' },
      tagline: 'Light, lock, shutter, outlet, sensor: tap it, slide it.',
      example: `type: custom:glasshaus-tile-card
entity: light.living_room_lamp`,
    },
    {
      file: 'tile-thermostat', caption: 'Tile · thermostat', width: 200, narrow: true,
      config: { type: 'custom:glasshaus-tile-card', entity: 'climate.living_room' },
      tagline: 'Target temperature with + and −, heating status.',
      example: `type: custom:glasshaus-tile-card
entity: climate.living_room
image: /local/devices/thermostat.png   # optional`,
    },
    {
      file: 'tile-gauge', caption: 'Tile · gauge', width: 200, narrow: true,
      config: { type: 'custom:glasshaus-tile-card', entity: 'sensor.bathroom_humidity', label: 'Bathroom' },
      tagline: 'Humidity as water, a battery that fills up, a sun for solar power.',
      example: `type: custom:glasshaus-tile-card
entity: sensor.bathroom_humidity
# gauge: water, battery, sun or none (automatic by default)`,
    },
  ],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ ent, txt, yes, num }) => ({ position: 1, init: { entity: 'light.living_room_lamp' }, fields: [
    ent('entity', 'Entity', ['light', 'climate', 'cover', 'lock', 'fan', 'switch', 'media_player', 'sensor', 'binary_sensor'], { full: true }),
    txt('name', 'Name'), txt('icon', 'Icon', { ph: 'mdi:lamp' }), txt('label', 'Label above the name'), num('height', 'Height (px)', 90, 300, { step: 5 }),
    yes('slider', 'Slide to adjust', true), yes('controls', '+ / − buttons', true)] }),
} satisfies CardInfo;
