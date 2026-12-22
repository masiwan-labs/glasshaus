// Test cases for glasshaus-room-card, rendered in the demo by scripts/test-cards.ts (see CONTRIBUTING.md).
import type { TestCase } from '../../types.ts';

export default [
  { name: 'lights on, presence as a dot', config: { name: 'Living room', temperature: 'sensor.living_room_temperature', active_entity: 'binary_sensor.living_room_motion', buttons: ['light.living_room_lamp', 'light.living_room_ceiling'] }, contains: ['Living room', '21.4°'] },
  { name: 'every light of the area', config: { name: 'Living room', area: 'living_room', buttons: ['fan.living_room'] }, contains: ['Living room'] },
  { name: 'chosen lights', config: { name: 'Hall', lights: ['light.hallway', 'light.missing'] }, contains: ['Hall'] },
  { name: 'glow off, presence tint', config: { name: 'Living room', light_glow: false, active_entity: 'binary_sensor.living_room_motion', buttons: ['light.living_room_lamp'] }, contains: ['Living room'] },
  { name: 'no name', config: {}, error: 'name' },
] satisfies TestCase[];
