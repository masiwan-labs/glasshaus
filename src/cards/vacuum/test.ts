// Test cases for glasshaus-vacuum-card (see scripts/test-cards.ts).
import type { TestCase } from '../../types.ts';

export default [
  { name: 'rooms linked to the robot', config: { entity: 'vacuum.robot' }, contains: ['Robot vacuum', 'Docked', '86%', 'Clean everywhere', 'Kitchen', 'Bathroom', 'Several', 'Filter to replace'] },
  { name: 'compact', config: { entity: 'vacuum.robot', compact: true }, contains: ['Docked', '86%', 'Living room'] },
  { name: 'chosen rooms, one with an action', config: { entity: 'vacuum.robot', name: 'Dusty', rooms: ['kitchen', { area: 'living_room', name: 'Lounge' }, { name: 'Under the table', tap_action: { action: 'perform-action', perform_action: 'script.table' } }] }, contains: ['Dusty', 'Kitchen', 'Lounge', 'Under the table'] },
  { name: 'without the rooms', config: { entity: 'vacuum.robot', show_rooms: false }, contains: ['Clean everywhere'] },
  { name: 'map chosen, nothing about care', config: { entity: 'vacuum.robot', map: 'image.robot_map', show_care: false }, contains: ['Docked', 'Clean everywhere'] },
  { name: 'robot not found', config: { entity: 'vacuum.missing', name: 'Old robot' }, contains: ['Old robot', 'Not found'] },
  { name: 'not a vacuum', config: { entity: 'light.kitchen' }, error: 'vacuum' },
  { name: 'rooms not a list', config: { entity: 'vacuum.robot', rooms: 'kitchen' }, error: 'list' },
  { name: 'room without an area', config: { entity: 'vacuum.robot', rooms: [{ name: 'Nowhere' }] }, error: 'Room 1' },
] satisfies TestCase[];
