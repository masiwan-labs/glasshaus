// Info for glasshaus-energy-flow-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 75, group: 'Home',
  tag: 'glasshaus-energy-flow-card', className: 'GlasshausEnergyFlowCard',
  name: 'Energy flow',
  summary: 'Solar, grid, battery and home power at a glance',
  description: 'Live power between solar panels, grid, battery and home, with slowly flowing dots and self-sufficiency',
  example: `type: custom:glasshaus-energy-flow-card
solar: sensor.pv_power          # W or kW
grid: sensor.grid_power         # + taken from the grid, − sent to it
battery: sensor.battery_power   # optional: + discharging, − charging
battery_level: sensor.home_battery   # optional: %
home: sensor.home_power         # optional: worked out from the others when missing`,
  notes: `Signs follow Home Assistant's energy dashboard. Your inverter counts the other way round? \`invert_grid: true\` or \`invert_battery: true\`.
One sensor per direction? Use \`grid_import\` / \`grid_export\` and \`battery_discharge\` / \`battery_charge\` instead of \`grid\` and \`battery\`.
Without solar or battery, their bubble and lines disappear. Flows under 10 W are ignored (\`idle_below\`).
Tapping a bubble opens the details panel of its sensor, with its history.`,
  images: [{
    file: 'energy-flow', caption: 'Energy flow', width: 420,
    tagline: 'Solar, grid, battery and home, with the power flowing slowly between them.',
    example: `type: custom:glasshaus-energy-flow-card
solar: sensor.pv_power
grid: sensor.grid_power
battery: sensor.battery_power
battery_level: sensor.home_battery`,
  }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ ent, txt, yes }) => ({
    position: 6,
    init: { solar: 'sensor.pv_power', grid: 'sensor.grid_power', battery: 'sensor.battery_power', battery_level: 'sensor.home_battery', home: 'sensor.power' },
    fields: [txt('title', 'Title'), ent('solar', 'Solar power', ['sensor']), ent('grid', 'Grid power', ['sensor']),
      ent('battery', 'Battery power', ['sensor']), ent('battery_level', 'Battery level (%)', ['sensor']), ent('home', 'Home consumption', ['sensor']),
      yes('show_self_sufficiency', 'Show self-sufficiency', true)],
  }),
  // Demo: a sunny moment, the panels feed the home, charge the battery and send the rest to the grid
  demo: [
    ['sensor.pv_power', '3.2', { unit_of_measurement: 'kW', device_class: 'power', state_class: 'measurement', friendly_name: 'Solar power' }],
    ['sensor.grid_power', '-810', { unit_of_measurement: 'W', device_class: 'power', state_class: 'measurement', friendly_name: 'Grid power' }],
    ['sensor.battery_power', '-1150', { unit_of_measurement: 'W', device_class: 'power', state_class: 'measurement', friendly_name: 'Battery power' }],
  ],
} satisfies CardInfo;
