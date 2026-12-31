// Test cases for glasshaus-graph-card, rendered in the demo by scripts/test-cards.ts (see CONTRIBUTING.md).
import type { TestCase } from '../../types.ts';

export default [
  { name: 'power in bars', config: { entity: 'sensor.power' }, draws: ['.bars'], hides: ['.plot'] },
  { name: 'temperature on a curve', config: { entity: 'sensor.living_room_temperature' }, contains: ['min', 'max', 'Now'], draws: ['.plot .line', '.plot .bead'], hides: ['.bars'] },
  { name: 'temperature in bars, when asked for', config: { entity: 'sensor.living_room_temperature', graph_style: 'bars' }, draws: ['.bars'], hides: ['.plot'] },
  { name: 'power on a curve, when asked for', config: { entity: 'sensor.power', graph_style: 'line' }, draws: ['.plot'], hides: ['.bars'] },
  { name: 'bars with their hours', config: { entity: 'sensor.power', graph_style: 'bars' }, contains: ['max', 'Now'], draws: ['.bars', '.scale'] },
  { name: 'CO₂ with its levels', config: { entity: 'sensor.office_co2' }, contains: ['Good', 'Fair, from 800', 'Poor, from 1,000'], draws: ['.plot .bead', '#levels'], hides: ['.bars'] },
  { name: 'levels of its own, low values being the bad ones', config: { entity: 'sensor.power', graph_style: 'levels', orange_from: 40, red_from: 20 }, contains: ['Fair, below 40', 'Poor, below 20'], draws: ['#levels'] },
  { name: 'levels asked for but unknown: a plain curve', config: { entity: 'sensor.power', graph_style: 'levels' }, contains: ['min', 'max'], draws: ['.plot .line'], hides: ['#levels'] },
  { name: 'today over yesterday', config: { entity: 'sensor.power', graph_style: 'compare' }, contains: ['Today', 'Yesterday'], draws: ['.line.before', '.bead'] },
  { name: 'the curve says what happened in the room', config: { entity: 'sensor.bedroom_temperature', graph_style: 'events' }, contains: ['Window open', 'Heat'], draws: ['.ev-dot', '.bead'] },
  { name: 'appliances behind the electricity', config: { entity: 'sensor.power', graph_style: 'events' }, contains: ['Dishwasher'], draws: ['.ev-dot'] },
  { name: 'nothing to say about a sensor without a room', config: { entity: 'sensor.solar_power', graph_style: 'events', events: ['light.missing'] }, contains: ['Nothing particular happened'], hides: ['.ev-dot'] },
  { name: 'compared with a usual day', config: { entity: 'sensor.power', graph_style: 'usual' }, contains: ['Today', 'Usual'], draws: ['.band', '.bead'], excludes: ['known'] },
  { name: 'no entity', config: {}, error: 'entity' },
] satisfies TestCase[];
