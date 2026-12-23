// Test cases for glasshaus-air-quality-card (see scripts/test-cards.ts). The advice itself: scripts/test-air.ts.
import type { TestCase } from '../../types.ts';

export default [
  { name: 'every room', config: {}, contains: ['Air quality', '1 room to watch', 'Open the window', 'Office · CO₂ 1,240 ppm · 5 minutes are enough', 'Living room', 'Bedroom', 'PM2.5 6 µg/m³', 'Outside: Good'] },
  { name: 'one area', config: { rooms: ['living_room'], title: 'Air' }, contains: ['Living room · Good', 'CO₂', '640 ppm · Good', 'Humidity'] },
  { name: 'every measure', config: { details: true, show_outside: false }, contains: ['820 ppm · Fair', '1,240 ppm · Poor'] },
  { name: 'chosen sensors', config: { rooms: [{ name: 'Cellar', sensors: ['sensor.bathroom_humidity'] }] }, contains: ['Cellar · Fair', '68%'] },
  { name: 'room without a measure', config: { rooms: [{ name: 'Attic', sensors: ['sensor.missing'] }] }, contains: ['Attic', 'No measure'] },
  { name: 'rooms not a list', config: { rooms: 'bedroom' }, error: 'list' },
  { name: 'item without area or sensors', config: { rooms: [{ name: 'Nothing' }] }, error: 'sensors' },
] satisfies TestCase[];
