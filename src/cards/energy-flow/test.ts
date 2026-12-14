// Test cases for glasshaus-energy-flow-card (entities from demo/demo.js and from the "demo" field of info.ts).
import type { TestCase } from '../../types.ts';

const full = { solar: 'sensor.pv_power', grid: 'sensor.grid_power', battery: 'sensor.battery_power', battery_level: 'sensor.home_battery', home: 'sensor.power' };
export default [
  { name: 'solar, grid, battery and home', config: full, contains: ['3.2 kW', '810 W', 'Sent to the grid', 'Charging', '62%', '1.2 kW', 'Self-sufficiency', '100%'] },
  { name: 'home worked out', config: { ...full, home: undefined }, contains: ['1.2 kW'] },
  { name: 'inverted signs', config: { ...full, invert_grid: true, invert_battery: true }, contains: ['From the grid', 'Discharging'] },
  { name: 'two grid sensors', config: { solar: 'sensor.pv_power', grid_import: 'sensor.power', grid_export: 'sensor.solar_power' }, contains: ['From the grid', '1.2 kW'] },
  { name: 'grid only', config: { grid: 'sensor.grid' }, contains: ['From the grid', 'Home'] },
  { name: 'title, no self-sufficiency', config: { ...full, title: 'My power', show_self_sufficiency: false }, contains: ['My power'] },
  { name: 'nothing to show', config: {}, error: 'solar' },
] satisfies TestCase[];
