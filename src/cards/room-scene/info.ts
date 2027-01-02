// Info for glasshaus-room-scene-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 58, group: 'Devices',
  tag: 'glasshaus-room-scene-card', className: 'GlassRoomSceneCard',
  name: 'Drawn room',
  summary: 'The room as a picture, lit by its real lamps',
  description: 'Drawn room: pick an area, and its lamps, shutters and television take their place in a picture that lights up with the real ones',
  example: `type: custom:glasshaus-room-scene-card
area: living_room
devices:                         # optional: only what needs correcting
  - entity: light.sideboard
    as: table                    # drawn as a table lamp
  - entity: light.cupboard
    as: hidden                   # not drawn`,
  notes: `**Only the area is needed.** Each lamp becomes an object, guessed from its icon or its name in English, French, German or Spanish: ceiling light, pendant, floor lamp, bedside lamp, wall lamp, strip or spot.
Its glow has the lamp's real colour and brightness. Tap an object to use the device, press and hold for its details. The round buttons do the same.
The compact version with a \`navigation_path\` opens that page wherever you tap the picture: only its round buttons act.

**What your home does not have is not drawn.** No television: a picture hangs in its place. A lamp too many becomes a ceiling spot, and when the buttons no longer hold on one row, *+3* unfolds the others.

**Something is not right?** Add the device to \`devices\` and say what it is with \`as\`: \`ceiling\`, \`pendant\`, \`floor\`, \`table\`, \`wall\`, \`strip\`, \`spot\`, \`roller\`, \`curtain\`, \`window\`, \`tv\`, \`speaker\`, \`radiator\`, \`ac\`, \`fan\`, \`purifier\`, \`hood\`, \`extractor\`, \`coffee\`, \`towel\`, \`robot\`, or \`hidden\`.
The same list adds a device of another area, or a lamp on a smart plug.

**Shutters and curtains.** Each has its own window, at its real height, up to four in a living room and two elsewhere. Tap a window for one shutter, the round button for all of them, drawn or not.
A shutter that does not say where it is shows a question mark. A window sensor opens its window. \`show_window: false\` is for a room without a window.

**The drawing** comes from the name of the area: living room, kitchen, bedroom, bathroom or outside. Any other room gets a neutral one, without furniture that would not be yours. \`drawing\` picks another.
For a kitchen open to the living room, \`more_areas\` brings their devices together.

**In the same room twice:** a group and its lamps count once, the group is a button. So does a television with two players.

A garage door, a gate or an awning is never drawn: nothing that opens the home hides in a picture.`,
  images: [{
    file: 'room-scene', caption: 'Drawn room', width: 420, gesture: { type: 'tap', x: 0.585, y: 0.4 }, tagline: 'Your room as a picture, lit by your real lamps. Tap one.',
    config: { type: 'custom:glasshaus-room-scene-card', area: 'living_room', navigation_path: '/my-home/living-room' },
    example: `type: custom:glasshaus-room-scene-card
area: living_room`,
  }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ txt, yes }) => ({ position: 2.5, init: { area: 'living_room' }, fields: [
    txt('area', 'Home Assistant area', { ph: 'living_room' }), txt('name', 'Name'), yes('compact', 'Compact version'), yes('show_buttons', 'Round buttons', true), yes('show_window', 'The room has a window', true)] }),
} satisfies CardInfo;
