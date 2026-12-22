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

**The map** is folded: its button opens it in the card, and a tap on it shows it full screen. It is there to look at: rooms are cleaned with their buttons.
It is found on the robot's device (an image, or a camera with "map" in its name), or set with \`map\`.

**During a cleaning**, the card says the surface done and the time spent, with a thin bar when the robot gives a percentage.

**Care** shows up only when something needs you: an empty or full tank, a full dust bin, a filter or a brush to replace (under 5 %, or no time left).
The robot's details panel has the rest: suction, mop settings, last cleaning and wear of each part. Each of these appears only if the robot provides it.

The battery is the ring around the robot. \`compact: true\` keeps it all in two lines. \`show_rooms\`, \`show_map\` and \`show_care: false\` hide what you don't want.`,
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
    fields: [ent('entity', 'Robot vacuum', ['vacuum']), txt('name', 'Name'), yes('compact', 'Compact version'), yes('show_rooms', 'Show the rooms', true), yes('show_map', 'Map button', true)],
  }),
} satisfies CardInfo;
