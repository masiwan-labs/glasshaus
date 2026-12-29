// Info for glasshaus-alerts-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 80, group: 'Home',
  tag: 'glasshaus-alerts-card', className: 'GlassAlertsCard',
  name: 'Alerts',
  summary: 'Alert banner: leaks, smoke, open doors, low batteries, silent devices…',
  description: 'Alert banner: leaks, smoke, doors left open, unlocked locks, low batteries, devices that no longer answer, your own rules',
  example: `type: custom:glasshaus-alerts-card
open_minutes: 10          # door/window open or lock unlocked for 10 min
battery_threshold: 20     # batteries below 20%
exclude: [binary_sensor.cellar_door]
alerts:                   # your own rules
  - entity: binary_sensor.bedroom_window
    state: "on"
    condition_entity: climate.bedroom
    condition_state: heat
    message: Window open while the heating is on
    action:
      label: Turn off
      action: perform-action
      perform_action: climate.set_hvac_mode
      target: { entity_id: climate.bedroom }
      data: { hvac_mode: "off" }`,
  notes: '**Already in the Header card?** With `show_alerts: true`, the Header card shows these same alerts itself, above the summary of the day: this card is then not needed on that page.\n\n**A room that needs air** is an alert too, when a CO₂, particle or VOC sensor says so (see the Air quality card); `air: false` turns it off.\n\n**Low batteries** and **devices that no longer answer** (for an hour at least) take one line each, however many there are; a tap opens the *Check-up* tab of the Glasshaus panel, which names them all. Phones, robots and cars are left out: they charge. `batteries: false` and `silent: false` turn them off.\n\nThe button of a custom alert is written `action: { label, action, … }` in YAML; the visual editor shows it as two fields (label and action).\n\n**Why it matters now**: with the summary of the day on the same page (Header card), an open window or an unlocked door says why: "It is raining", "Nobody is home", "The heating is on".\n\n`one_line: true` gathers the alerts on one line, which a tap unfolds. A critical alert (leak, smoke) keeps its own words on that line.',
  images: [{
    file: 'alerts', caption: 'Alerts', width: 420, tagline: 'Leaks, smoke, doors left open, low batteries, your own rules.',
    example: `type: custom:glasshaus-alerts-card
open_minutes: 10
battery_threshold: 20
alerts:
  - entity: binary_sensor.bedroom_window
    state: "on"
    message: Window open while the heating is on`,
  }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ yes, num }) => ({ position: 7, init: { show_empty: true }, fields: [
    num('open_minutes', 'Open alert after (min)', 0, 240), num('battery_threshold', 'Low battery threshold (%)', 5, 50, { step: 5 }),
    yes('auto', 'Automatic detection', true), yes('batteries', 'Watch batteries', true), yes('silent', 'Say when a device no longer answers', true),
    yes('one_line', 'One line'), yes('show_empty', '"All good" when there is no alert'), num('max', 'Visible alerts', 1, 10)] }),
} satisfies CardInfo;
