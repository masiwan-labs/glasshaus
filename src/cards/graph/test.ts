// Test cases for glasshaus-graph-card, rendered in the demo by scripts/test-cards.ts (see CONTRIBUTING.md).
import type { TestCase } from '../../types.ts';

export default [
  { name: 'power in bars', config: { entity: 'sensor.power' }, draws: ['.bars'], hides: ['.plot'] },
  { name: 'temperature on a curve', config: { entity: 'sensor.living_room_temperature' }, contains: ['min', 'max', 'Now'], draws: ['.plot .line', '.plot i'], hides: ['.bars'] },
  { name: 'temperature in bars, when asked for', config: { entity: 'sensor.living_room_temperature', graph_style: 'bars' }, draws: ['.bars'], hides: ['.plot'] },
  { name: 'power on a curve, when asked for', config: { entity: 'sensor.power', graph_style: 'line' }, draws: ['.plot'], hides: ['.bars'] },
  { name: 'no entity', config: {}, error: 'entity' },
] satisfies TestCase[];
