// Test cases for glasshaus-heating-card (see scripts/test-cards.ts). Its actions, on real thermostats: scripts/lib/real-ha/heating.ts.
import type { TestCase } from '../../types.ts';

export default [
  { name: 'every thermostat', config: {}, contains: ['Home heating', '1 heating', 'Comfort', 'Eco', 'Away', 'Living room', 'Kitchen', 'Bedroom', 'Bathroom', 'Turn everything off'] },
  { name: 'chosen thermostats', config: { title: 'Upstairs', thermostats: ['climate.bedroom', { entity: 'climate.bathroom', name: 'Shower room', icon: 'mdi:shower-head' }] }, contains: ['Upstairs', 'Shower room', '18.5°'] },
  { name: 'modes only', config: { compact: true }, contains: ['1 heating', 'Comfort'] },
  { name: 'without the off button', config: { all_off: false, title: '' }, contains: ['Living room'] },
  { name: 'thermostat not found', config: { thermostats: ['climate.missing'] }, contains: ['climate.missing', 'Not found'] },
  { name: 'thermostats not a list', config: { thermostats: 'climate.bedroom' }, error: 'list' },
  { name: 'item without entity', config: { thermostats: [{ name: 'Nothing' }] }, error: 'entity' },
  { name: 'mode without a temperature', config: { eco: 'low' }, error: 'temperature' },
] satisfies TestCase[];
