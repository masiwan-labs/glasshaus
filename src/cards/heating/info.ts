// Info for the glasshaus-heating-card card (fields described in src/catalog.ts).
// Its place in Home Assistant ("Add card"), its page and its thumbnail on the site come from it.
import type { CardInfo } from '../../types.ts';
export default {
  order: 72, group: 'Home',
  tag: 'glasshaus-heating-card', className: 'GlasshausHeatingCard',
  name: 'Home heating',
  summary: 'Every thermostat, one mode for the whole house',
  description: 'Every thermostat of the house on one card: comfort, eco or away for all of them, each room\'s temperature, and everything off in one tap',
  example: `type: custom:glasshaus-heating-card
thermostats:              # optional: every thermostat when left out
  - climate.living_room
  - entity: climate.bedroom
    name: Bedroom
    comfort: 19           # optional: this room's own temperature for a mode
comfort: 20               # for the thermostats without these modes
eco: 18
away: 16`,
  notes: `Without \`thermostats\`, the card shows every thermostat of Home Assistant that can heat, named after its room.

**Comfort, Eco and Away** act on all of them. A thermostat that has the mode among its presets is put in it, with the temperature it is set to.
The others get the card's temperature: 20°, 18° and 16° unless you change \`comfort\`, \`eco\` and \`away\`. Set on one thermostat of the list,
they give that room its own temperature, even if it has presets. A mode is lit when every thermostat that is on is in it.
Tapping a mode also turns back on the thermostats that are off. An air conditioner that is cooling never receives these temperatures.

**Turn everything off** turns off all the thermostats; the button then turns them back on as they were (heating, on their schedule…).
\`all_off: false\` removes it.

\`compact: true\` keeps only the modes, without the rooms. Tapping a room opens its details panel.`,
  images: [{
    file: 'heating', caption: 'Home heating', width: 420,
    tagline: 'One mode for the whole house, and each room\'s temperature.',
    config: { type: 'custom:glasshaus-heating-card' },
    example: 'type: custom:glasshaus-heating-card',
  }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ multi, txt, yes }) => ({
    position: 8,
    init: { title: 'Home heating', thermostats: ['climate.living_room', 'climate.kitchen', 'climate.bedroom', 'climate.bathroom'] },
    fields: [txt('title', 'Title'), multi('thermostats', 'Thermostats (all if empty)', ['climate']), yes('compact', 'Modes only, without the rooms')],
  }),
} satisfies CardInfo;
