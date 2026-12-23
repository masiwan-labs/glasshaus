// Test cases for glasshaus-appliances-card (see scripts/test-cards.ts).
import type { TestCase } from '../../types.ts';

export default [
  { name: 'found automatically', config: {}, contains: ['Appliances', 'Washing machine', 'Dryer', 'Dishwasher', '42 min left', '2 running', 'Done'] },
  { name: 'program and bell', config: { appliances: ['sensor.dishwasher'] }, contains: ['Dishwasher', 'Eco 50°', '42 min left'] },
  { name: 'side by side', config: { compact: true }, contains: ['Dryer', '25 min left'] },
  { name: 'one line', config: { one_line: true }, contains: ['Dryer', '25 min', 'Done'] },
  { name: 'one line, everything off', config: { one_line: true, appliances: ['sensor.oven'] }, contains: ['All the machines are off'] },
  { name: 'only the running ones', config: { hide_idle: true, appliances: ['sensor.oven', 'sensor.dryer'] }, contains: ['25 min left'] },
  { name: 'everything off', config: { hide_idle: true, appliances: ['sensor.oven'] }, contains: ['All the machines are off'] },
  { name: 'smart plug, custom name, own picture', config: { appliances: [{ entity: 'sensor.power', name: 'Washer in the cellar', kind: 'washer', threshold: 10, off_minutes: 3, image: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22/%3E' }] }, contains: ['Washer in the cellar', '1 running'] },
  { name: 'without the bell or a title', config: { notify: false, title: '', appliances: ['sensor.dryer'] }, contains: ['Dryer', 'Cotton'] },
  { name: 'appliance not found', config: { appliances: [{ entity: 'sensor.missing', name: 'Old washer' }] }, contains: ['Old washer', 'Unavailable'] },
  { name: 'appliances not a list', config: { appliances: 'sensor.dryer' }, error: 'list' },
  { name: 'item without entity', config: { appliances: [{ name: 'Nothing' }] }, error: 'entity' },
] satisfies TestCase[];
