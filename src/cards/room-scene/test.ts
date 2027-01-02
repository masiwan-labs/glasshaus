// Test cases for glasshaus-room-scene-card, rendered in the demo by scripts/test-cards.ts (see CONTRIBUTING.md).
// Which device becomes which object is tested apart, in scripts/test-room-scene.ts.
import type { TestCase } from '../../types.ts';
const type = (entity: string, as?: string) => ({ entity, ...(as ? { as } : {}) });
export default [
  { name: 'living room', config: { area: 'living_room' }, contains: ['Living room', '2 lights on', '°'], draws: ['.hot', '.rb.on'] },
  { name: 'kitchen', config: { area: 'kitchen' }, contains: ['Kitchen', '1 light on'] },
  { name: 'bedroom', config: { area: 'bedroom', back_path: '/my-home/home' }, contains: ['Bedroom', 'Lights off'], draws: ['[aria-label="Back"]'] },
  { name: 'bathroom', config: { area: 'bathroom' }, contains: ['Bathroom'], draws: ['.turn'] },
  { name: 'outside', config: { area: 'outside' }, contains: ['Outside', '1 light on'] },
  { name: 'any other room', config: { area: 'office' }, contains: ['Office'], excludes: ['Lights off'] },
  { name: 'compact, without buttons', config: { area: 'living_room', compact: true, show_buttons: false }, contains: ['Living room'], hides: ['.rb'] },
  { name: 'compact, opens its page', config: { area: 'living_room', compact: true, navigation_path: '/my-home/living-room' }, contains: ['Living room'], draws: ['.open', '.rb.on'] },
  { name: 'open kitchen', config: { area: 'living_room', more_areas: ['kitchen'], name: 'Downstairs' }, contains: ['Downstairs', '3 lights on'] },
  { name: 'a room without a window', config: { area: 'living_room', show_window: false }, contains: ['Living room'] },
  { name: 'difficult devices', config: { name: 'Studio', drawing: 'living', devices: [type('light.gone', 'floor'), type('light.one'), type('cover.radio'), type('cover.street'), type('binary_sensor.street_window'), type('climate.cold'), type('fan.tall'), type('vacuum.robot')] },
    states: [['light.gone', 'unavailable', {}], ['light.one', 'on', {}], ['cover.radio', 'unknown', {}], ['cover.street', 'open', { current_position: 40, friendly_name: 'Street shutter' }], ['binary_sensor.street_window', 'on', { device_class: 'window', friendly_name: 'Street window' }], ['climate.cold', 'cool', { hvac_modes: ['off', 'cool'] }], ['fan.tall', 'on', {}]],
    contains: ['Studio', '1 light on', '?'], draws: ['.hot.lost', '.rb.lost', '.turn', '[aria-label="All the shutters"]'] },
  { name: 'ten lamps', config: { name: 'Hall', devices: Array.from({ length: 10 }, (_, i) => `light.hall_${i}`) }, states: Array.from({ length: 10 }, (_, i) => [`light.hall_${i}`, 'on', {}] as [string, string, Record<string, any>]), contains: ['Hall', '10 lights on', '+5'] },
  { name: 'all seven kinds of lamp in every drawing', config: { name: 'Bath', drawing: 'bathroom', devices: ['ceiling', 'pendant', 'floor', 'table', 'wall', 'strip', 'spot'].map((as) => type(`light.${as}`, as)) }, states: ['ceiling', 'pendant', 'floor', 'table', 'wall', 'strip', 'spot'].map((x) => [`light.${x}`, 'on', {}] as [string, string, Record<string, any>]), contains: ['7 lights on'] },
  { name: 'nothing in the room', config: { name: 'Empty', area: 'nowhere' }, contains: ['Empty'], hides: ['.rb'] },
  { name: 'no area', config: {}, error: 'area' },
] satisfies TestCase[];
