// Info for glasshaus-graph-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 70, group: 'Devices',
  tag: 'glasshaus-graph-card', className: 'GlassGraphCard',
  name: 'Graph',
  summary: 'Value and history: curve, levels, today and yesterday, or bars',
  description: 'Value and history: bars for what is used up (power, energy, water), a curve for what goes up and down (temperature, humidity…), green, orange and red for the air (CO₂, particles…), or today over yesterday. Slide a finger on a curve to read any moment of it',
  example: `type: custom:glasshaus-graph-card
entity: sensor.power
secondary_entity: sensor.energy_today
hours: 24
# graph_style: line, levels, compare, events, usual or bars (chosen from the sensor by default)`,
  notes: 'Curve with levels: the levels of CO₂, particles and the other measures of the air are known; for any other sensor, give `orange_from` and `red_from` (red lower than orange when low values are the bad ones, like a battery). Curve that explains itself: the windows, doors and heating of the room for the air and the temperature, the appliances for the electricity; or your own list, in `events`. It shows what happened when the curve moved, which is not always the cause. Compared with usual: the past four weeks of Home Assistant statistics, working days and weekends apart, from four known days. In the visual editor, a power sensor suggests the energy sensor of the same device, and the other way round.',
  images: [{ file: 'graph', caption: 'Graph', width: 420, tagline: 'A value and its history in bars: consumption, production…' },
    { file: 'graph-curve', caption: 'Graph · curve', width: 420, tagline: 'Temperature on a curve, with its lowest and highest values.', config: { entity: 'sensor.living_room_temperature', name: 'Temperature', icon: 'mdi:thermometer', secondary_entity: 'sensor.living_room_humidity', secondary_name: 'Humidity' } },
    { file: 'graph-levels', caption: 'Graph · levels', width: 420, tagline: 'The line turns orange, then red, when the air gets stale.', config: { entity: 'sensor.office_co2', name: 'CO₂', icon: 'mdi:molecule-co2' } },
    { file: 'graph-compare', caption: 'Graph · today and yesterday', width: 420, tagline: 'The day so far, over the day before.', config: { entity: 'sensor.power', name: 'Consumption', icon: 'mdi:flash', graph_style: 'compare' } },
    { file: 'graph-events', caption: 'Graph · what happened', width: 420, tagline: 'The window opened, the heating started: the curve says it.', config: { entity: 'sensor.bedroom_temperature', name: 'Bedroom', icon: 'mdi:thermometer', graph_style: 'events' } },
    { file: 'graph-usual', caption: 'Graph · compared with usual', width: 420, tagline: 'Orange when the day is out of the ordinary.', config: { entity: 'sensor.power', name: 'Consumption', icon: 'mdi:flash', graph_style: 'usual' } }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ ent, txt, num }) => ({ position: 5, init: { entity: 'sensor.power', secondary_entity: 'sensor.energy_today' }, fields: [
    ent('entity', 'Sensor', ['sensor']), txt('name', 'Name'),
    { n: 'graph_style', label: 'Drawing', k: 'select', opts: [['', 'Chosen from the sensor'], ['line', 'Curve'], ['levels', 'Curve with levels'], ['compare', 'Today and yesterday'], ['events', 'Curve that explains itself'], ['usual', 'Compared with usual'], ['bars', 'Bars']] }, ent('secondary_entity', 'Secondary sensor', ['sensor']), txt('secondary_name', 'Secondary name'),
    num('hours', 'Hours of history', 1, 168), num('bars', 'Number of bars', 6, 96)] }),
} satisfies CardInfo;
