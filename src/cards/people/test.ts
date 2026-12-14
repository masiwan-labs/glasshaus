// Test cases for glasshaus-people-card.
// scripts/test-cards.ts renders each case in the demo (in English), in the 3 themes, and checks:
// no JavaScript error, a non-empty render, and the presence of the "contains" texts.
// "error": the configuration must be rejected with a message containing this text.
// Available entities: the fake entities of demo/demo.js, and those of the info's "demo" field.
import type { TestCase } from '../../types.ts';

export default [
  { name: 'everyone (no list)', config: {}, contains: ['People', 'Alex', 'Sam', 'Jordan', 'Guest'] },
  { name: 'at home, battery found from the phone, charging', config: { entities: ['person.alex'] }, contains: ['Alex', 'Home', '82%'] },
  { name: 'in a zone, low battery', config: { entities: ['person.sam'] }, contains: ['Sam', 'Work', '14%', 'Nobody home'] },
  { name: 'away with distance', config: { entities: [{ entity: 'person.jordan', distance: 'sensor.home_jordan_distance' }] }, contains: ['Jordan', 'Away', '12 km', 'heading home'] },
  { name: 'summary', config: { entities: ['person.alex', 'person.sam', 'person.jordan'] }, contains: ['1 of 3 home'] },
  { name: 'custom name, title and battery', config: { title: 'Family', entities: [{ entity: 'person.guest', name: 'Grandma', battery: 'sensor.jordan_phone_battery_level' }] }, contains: ['Family', 'Grandma', '57%'] },
  { name: 'avatars side by side', config: { compact: true }, contains: ['Alex', 'Work'] },
  { name: 'person not found', config: { entities: ['person.missing'] }, contains: ['not found'] },
  { name: 'entities not a list', config: { entities: 'person.alex' }, error: 'list' },
  { name: 'item without entity', config: { entities: [{ name: 'Nobody' }] }, error: 'entity' },
] satisfies TestCase[];
