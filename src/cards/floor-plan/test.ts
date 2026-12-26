// Test cases for glasshaus-floor-plan-card (see scripts/test-cards.ts).
import type { TestCase } from '../../types.ts';

export default [
  { name: 'every area, by itself', config: {}, contains: ['Living room', 'Kitchen', 'Entrance', 'Ground floor', 'Upstairs'], excludes: ['Bathroom', 'NaN', 'undefined'] },
  { name: 'another floor first', config: { floor: 'upstairs', title: 'My home' }, contains: ['My home', 'Bedroom', 'Bathroom', 'Office'], excludes: ['Kitchen'] },
  { name: 'a floor that is gone', config: { floor: 'attic' }, contains: ['Living room'] },
  { name: 'drawn rooms only', config: { rooms: [{ area: 'kitchen', x: 0, y: 0, w: 4, h: 3 }, { area: 'living_room', name: 'Lounge', x: 4, y: 0, w: 5, h: 3 }] }, contains: ['Kitchen', 'Lounge'], excludes: ['Entrance', 'Upstairs'] },
  { name: 'a room without an area', config: { rooms: [{ name: 'Pantry', kind: 'closet', entities: ['light.kitchen', 'light.missing'] }] }, contains: ['Pantry'], excludes: ['NaN'] },
  { name: 'an area that is gone', config: { rooms: [{ area: 'cellar' }] }, contains: ['cellar'] },
  { name: 'sizes that make no sense', config: { rooms: [{ area: 'kitchen', x: 1e9, y: -1e9, w: 1e9, h: -4 }, { area: 'entrance', x: 'left', y: null, w: 2, h: 2 }] }, contains: ['Kitchen', 'Entrance'], excludes: ['NaN'] },
  { name: 'names are never HTML', config: { rooms: [{ name: '<img src=x onerror=alert(1)>', x: 0, y: 0, w: 20, h: 3 }] }, contains: ['<img src=x'] },
  { name: 'rooms not a list', config: { rooms: 'kitchen' }, error: 'list' },
  { name: 'room without area or name', config: { rooms: [{ x: 0 }] }, error: 'area' },
] satisfies TestCase[];
