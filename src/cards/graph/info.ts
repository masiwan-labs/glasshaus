// Info for glasshaus-graph-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 70, group: 'Devices',
  tag: 'glasshaus-graph-card', className: 'GlassGraphCard',
  name: 'Graph',
  summary: 'Value and bar history (energy, temperature…)',
  description: 'Value and bar history (consumption, temperature…)',
  example: `type: custom:glasshaus-graph-card
entity: sensor.power
secondary_entity: sensor.energy_today
hours: 24`,
  notes: 'In the visual editor, a power sensor suggests the energy sensor of the same device, and the other way round.',
  images: [{ file: 'graph', caption: 'Graph', width: 420, tagline: 'A value and its bar history: consumption, temperature…' }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ ent, txt, num }) => ({ position: 5, init: { entity: 'sensor.power', secondary_entity: 'sensor.energy_today' }, fields: [
    ent('entity', 'Sensor', ['sensor']), txt('name', 'Name'), ent('secondary_entity', 'Secondary sensor', ['sensor']), txt('secondary_name', 'Secondary name'),
    num('hours', 'Hours of history', 1, 168), num('bars', 'Number of bars', 6, 96)] }),
} satisfies CardInfo;
