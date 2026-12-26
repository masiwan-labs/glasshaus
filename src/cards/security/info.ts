// Info for the glasshaus-security-card card (fields described in src/catalog.ts).
// Its place in Home Assistant ("Add card"), its page and its thumbnail on the site come from it.
import type { CardInfo } from '../../types.ts';
export default {
  order: 74, group: 'Home',
  tag: 'glasshaus-security-card', className: 'GlasshausSecurityCard',
  name: 'Security',
  summary: 'The alarm, and what is still open',
  description: 'The alarm and its modes, and what is still open: doors, windows, locks and garage',
  example: `type: custom:glasshaus-security-card
alarm: alarm_control_panel.home   # optional: the first one when left out
entities:                         # optional: every door, window, lock and garage when left out
  - lock.entrance
  - entity: binary_sensor.kitchen_door
    name: Back door
modes: [home, away]               # optional: every mode the alarm knows when left out
exclude:                          # never shown, when the list is left out
  - binary_sensor.shed_door`,
  notes: `Without \`entities\`, the card shows every door, window, lock and garage of Home Assistant. What is open comes first, with a button to lock or close it;
what is closed is summed up in one line that unfolds with a tap (\`show_all: true\` always shows it).

**The alarm.** Only the modes your alarm knows are offered. If it needs a code, the card shows a keypad, or a text field for a code with letters;
a default code saved in the alarm's settings in Home Assistant is used without typing it; turning the alarm off then asks for a confirmation. When a door or a window is still open, the card says so before turning the alarm on.
Without an alarm, the card shows only the doors, windows and locks.

**Safety.** The card locks and closes, but never unlocks or opens: tap a lock to open its details panel. A sensor that no longer answers is shown, so that "Everything is closed" is always true.

\`compact: true\` keeps only the alarm and the summary.`,
  images: [{
    file: 'security', caption: 'Security', width: 420,
    tagline: 'The alarm in one tap, and what is still open.',
    config: { type: 'custom:glasshaus-security-card' },
    example: 'type: custom:glasshaus-security-card',
  }],
  /* Entities of the online demo */
  demo: [
    ['alarm_control_panel.home', 'disarmed', { friendly_name: 'House alarm', supported_features: 7, code_format: 'number', code_arm_required: false }],
    ['binary_sensor.kitchen_door', 'off', { friendly_name: 'Kitchen door', device_class: 'door' }],
    ['binary_sensor.living_room_window', 'off', { friendly_name: 'Living room window', device_class: 'window' }],
    ['binary_sensor.office_window', 'off', { friendly_name: 'Office window', device_class: 'window' }],
    ['binary_sensor.bathroom_window', 'off', { friendly_name: 'Bathroom window', device_class: 'window' }],
  ],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ multi, txt, yes }) => ({
    position: 9,
    init: { title: 'Security', entities: [] },
    fields: [txt('title', 'Title'), multi('entities', 'Doors, windows and locks (all if empty)', ['lock', 'binary_sensor', 'cover']), yes('compact', 'Alarm only, without the doors and windows'), yes('show_all', 'Always show what is closed too')],
  }),
} satisfies CardInfo;
