// Info for the glasshaus-appliances-card card (fields described in src/catalog.ts).
// Its place in Home Assistant ("Add card"), its page and its thumbnail on the site come from it.
import type { CardInfo } from '../../types.ts';
export default {
  order: 78, group: 'Home',
  tag: 'glasshaus-appliances-card', className: 'GlasshausAppliancesCard',
  name: 'Appliances',
  summary: 'Washing machine, dryer, dishwasher: time left and a reminder when done',
  description: 'Washing machine, dryer and dishwasher: time left, program, and a notification when it is done',
  example: `type: custom:glasshaus-appliances-card
appliances:               # optional: found automatically when left out
  - sensor.dishwasher     # a connected appliance: its time left and program are found on the same device
  - entity: sensor.washing_machine_plug_power   # or the power of a simple smart plug
    name: Washing machine
    threshold: 5          # running above 5 W…
    off_minutes: 5        # …finished after 5 min below`,
  notes: `Without \`appliances\`, the card finds the washing machines, dryers and dishwashers of the house from the names of your devices,
in English or in French. It works with connected appliances (Home Connect, Miele, LG, SmartThings, Whirlpool…): their state is enough,
\`remaining\`, \`program\` and \`progress\` are found on the same device or can be set by hand.

**On a simple smart plug**, pick the plug's power sensor: the machine runs above \`threshold\` and is done once it stayed below for \`off_minutes\`.
After two cycles, the time left is estimated from the usual length of the last ones.

**The bell** ("Notify me when it's done") asks Home Assistant to send one notification, for this cycle only, to the phones of the person who
tapped it (Companion app), even with the page closed. Without a phone, it becomes a Home Assistant notification. It is not there for someone who already
hears of every machine (Glasshaus panel, For me, Alerts on your phone).

\`hide_idle: true\` only shows the machines that are running or just finished, \`compact: true\` puts them side by side,
\`one_line: true\` keeps the machines that are running or done on one line, with their time left, and \`image\` replaces the drawing with your own picture.`,
  images: [{
    file: 'appliances', caption: 'Appliances', width: 420,
    tagline: 'Time left, program, and a notification when the machine is done.',
    config: { type: 'custom:glasshaus-appliances-card' },
    example: `type: custom:glasshaus-appliances-card
appliances:
  - sensor.dishwasher
  - sensor.washing_machine
  - sensor.dryer`,
  }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ multi, txt, yes }) => ({
    position: 5,
    init: { title: 'Appliances', appliances: ['sensor.dishwasher', 'sensor.washing_machine', 'sensor.dryer'] },
    fields: [txt('title', 'Title'), multi('appliances', 'Appliances (found automatically if empty)', ['sensor']),
      yes('compact', 'Side by side'), yes('one_line', 'One line'), yes('hide_idle', 'Hide the ones that are off')],
  }),
  // Fake entities added to the demo for this card: [entity_id, state, attributes]
  demo: [
    ['sensor.dishwasher_program', 'Eco 50°', { friendly_name: 'Dishwasher program' }],
    ['sensor.dishwasher_progress', '64', { friendly_name: 'Dishwasher progress', unit_of_measurement: '%' }],
    ['sensor.dryer_program', 'Cotton', { friendly_name: 'Dryer program' }],
    ['sensor.dryer_progress', '55', { friendly_name: 'Dryer progress', unit_of_measurement: '%' }],
  ],
} satisfies CardInfo;
