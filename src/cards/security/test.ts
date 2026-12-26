// Test cases for glasshaus-security-card (see scripts/test-cards.ts).
import type { TestCase } from '../../types.ts';

const alarm = (state: string, more = {}): [string, string, Record<string, unknown>] => ['alarm_control_panel.home', state, { friendly_name: 'House alarm', supported_features: 7, code_format: 'number', ...more }];
export default [
  { name: 'everything closed', config: {}, states: [['lock.garage', 'locked', { friendly_name: 'Garage door' }]], contains: ['Security', 'Alarm off', 'Everything is closed', 'Home', 'Night', 'Away', 'locks locked'], excludes: ['Lock it'] },
  { name: 'open and unlocked', config: {}, states: [['lock.garage', 'unlocked', { friendly_name: 'Garage door' }], ['binary_sensor.bedroom_window', 'on', { friendly_name: 'Bedroom window', device_class: 'window' }]],
    contains: ['1 open · 1 unlocked', 'Garage door', 'Lock it', 'Bedroom window'], excludes: ['Everything is closed'] },
  { name: 'armed for the night', config: {}, states: [alarm('armed_night')], contains: ['Armed for the night'] },
  { name: 'triggered', config: {}, states: [alarm('triggered')], contains: ['Alarm triggered!', 'Turn the alarm off'], excludes: ['Night'] },
  { name: 'only the modes of the alarm', config: {}, states: [alarm('disarmed', { supported_features: 2 })], contains: ['Away'], excludes: ['Night'] },
  { name: 'chosen modes', config: { modes: ['home', 'away'] }, contains: ['Home', 'Away'], excludes: ['Night'] },
  { name: 'the current mode always shows', config: { modes: ['away'] }, states: [alarm('armed_night')], contains: ['Night', 'Away'] },
  { name: 'silent sensor', config: { entities: ['binary_sensor.shed'] }, states: [['binary_sensor.shed', 'unavailable', { friendly_name: 'Shed', device_class: 'door' }]], contains: ['1 sensor silent', 'Unavailable'], excludes: ['Everything is closed'] },
  { name: 'alarm only', config: { compact: true, title: 'House' }, contains: ['House', 'Alarm off'], excludes: ['locks locked'] },
  { name: 'chosen doors', config: { show_all: true, entities: ['lock.entrance', { entity: 'binary_sensor.kitchen_door', name: 'Back door' }] }, contains: ['Front door', 'Locked', 'Back door', 'Closed'] },
  { name: 'missing entity', config: { entities: ['lock.missing'] }, contains: ['lock.missing', 'Not found'] },
  { name: 'entities not a list', config: { entities: 'lock.entrance' }, error: 'list' },
  { name: 'item without entity', config: { entities: [{ name: 'Nothing' }] }, error: 'entity' },
  { name: 'not an alarm', config: { alarm: 'lock.entrance' }, error: 'alarm' },
] satisfies TestCase[];
