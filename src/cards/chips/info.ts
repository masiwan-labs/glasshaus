// Info for glasshaus-chips-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 20, group: 'Home',
  tag: 'glasshaus-chips-card', className: 'GlassChipsCard',
  name: 'Chips',
  summary: 'Quick summaries: lights on, presence, climate…',
  description: 'Summary chips (lights on, presence, temperatures…)',
  example: `type: custom:glasshaus-chips-card
chips:
  - temperature: [sensor.living_room_temperature, sensor.bedroom_temperature]
  - domain: light
  - domain: person
  - entity: sensor.power
  - icon: mdi:movie-open    # a button: an icon, a name if you like, and what a tap does
    tap_action:
      action: perform-action
      perform_action: script.movie_night`,
  images: [{ file: 'chips', caption: 'Chips', width: 420, tagline: 'Everything at a glance: lights on, presence, temperatures.' }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ yes, multi }) => ({
    position: 6,
    init: { domains: ['light', 'person', 'media_player'], temperatures: ['sensor.living_room_temperature', 'sensor.bedroom_temperature'] },
    fields: [
      { n: 'domains', label: 'Summaries by type', k: 'checks', full: true, opts: [['light', 'Lights on'], ['person', 'People at home'],
        ['media_player', 'Media playing'], ['lock', 'Unlocked locks'], ['cover', 'Open shutters'], ['switch', 'Outlets on'],
        ['climate', 'Heating on'], ['fan', 'Fans running']] },
      multi('temperatures', 'Temperatures (min–max range)', ['sensor'], { dc: 'temperature' }), yes('scroll', 'Horizontal scrolling')],
    toConfig: (v) => {
      const chips = [];
      if (v.temperatures?.length) chips.push({ temperature: v.temperatures });
      (v.domains || []).forEach((d) => chips.push({ domain: d }));
      return { chips, scroll: v.scroll };
    },
  }),
} satisfies CardInfo;
