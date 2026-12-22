// Info for the glasshaus-vacuum-card card (fields described in src/catalog.ts).
// Its place in Home Assistant ("Add card"), its page and its thumbnail on the site come from it.
import type { CardInfo } from '../../types.ts';
export default {
  order: 55, group: 'Devices',
  tag: 'glasshaus-vacuum-card', className: 'GlasshausVacuumCard',
  name: 'Robot vacuum',
  summary: 'Robot vacuum: state, battery, and a tap to clean one room',
  description: 'Robot vacuum: what it is doing, its battery, and a tap on a room to clean only that one',
  example: `type: custom:glasshaus-vacuum-card
entity: vacuum.robot
rooms:                    # optional: the rooms linked to the robot when left out
  - kitchen               # a Home Assistant area
  - area: living_room
    name: Lounge
    icon: mdi:sofa-outline`,
  notes: `**Rooms.** The card shows the areas linked to the robot, whatever its brand: open the robot in Home Assistant, then its settings,
and match the rooms of its map with your areas. It needs an integration that supports cleaning by area (\`vacuum.clean_area\`).
Tap a room to clean only that one. Press and hold a room, or tap *Several*, to pick more than one and clean them together.

**A robot without this link** still has its state, battery and commands. If it has scripts or buttons for its rooms, give each room a \`tap_action\`:

\`\`\`yaml
rooms:
  - name: Kitchen
    icon: mdi:silverware-fork-knife
    tap_action:
      action: perform-action
      perform_action: script.clean_kitchen
\`\`\`

**The room being cleaned** is highlighted when the robot has a "current room" sensor (found on the same device, or set with \`current_room\`).
Otherwise, the card highlights the rooms asked from the same page.

The battery is the ring around the robot. \`compact: true\` keeps it all in two lines, and \`show_rooms: false\` hides the rooms.`,
  images: [{
    file: 'vacuum', caption: 'Robot vacuum', width: 420,
    tagline: 'State, battery, and a tap to clean just the kitchen.',
    config: { type: 'custom:glasshaus-vacuum-card', entity: 'vacuum.robot', rooms: ['living_room', 'kitchen', 'bedroom'] },
    example: `type: custom:glasshaus-vacuum-card
entity: vacuum.robot
rooms:            # optional: every room linked to the robot when left out
  - living_room
  - kitchen
  - bedroom`,
  }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ ent, txt, yes }) => ({
    position: 5,
    init: { entity: 'vacuum.robot' },
    fields: [ent('entity', 'Robot vacuum', ['vacuum']), txt('name', 'Name'), yes('compact', 'Compact version'), yes('show_rooms', 'Show the rooms', true)],
  }),
} satisfies CardInfo;
