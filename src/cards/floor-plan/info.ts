// Info for the glasshaus-floor-plan-card card (fields described in src/catalog.ts).
// Its place in Home Assistant ("Add card"), its page and its thumbnail on the site come from it.
import type { CardInfo } from '../../types.ts';
export default {
  order: 76, group: 'Home',
  tag: 'glasshaus-floor-plan-card', className: 'GlasshausFloorPlanCard',
  name: 'Floor plan',
  summary: 'Your house with glass walls, lit by its lights',
  description: 'The plan of the house with glass walls: each room lit by its lights, its temperature, open doors and windows',
  example: `type: custom:glasshaus-floor-plan-card
title: My home                 # optional
floor: ground                  # optional: the floor shown first (the ground floor when left out)
rooms:                         # optional: written by the visual editor; every area, arranged by itself, when left out
  - area: living_room          # a Home Assistant area: its lights, sensors and devices follow
    x: 0                       # place and size on the grid, in squares (about a metre)
    y: 0
    w: 6
    h: 5
    places:                    # where things are in the room
      light.living_room_lamp: [0.2, 0.3]        # from the left and from the back, 0 to 1
      binary_sensor.living_room_window: [w, 0.5]  # side (n, e, s or w) and place along it
    navigation_path: /home/living-room
  - area: kitchen
    x: 6
    y: 0
    w: 4
    h: 5
  - name: Pantry               # a room that is not an area
    kind: closet
    x: 10
    y: 0
    w: 2
    h: 5
    entities: [light.pantry]`,
  notes: `Works as soon as it is added: the rooms are your Home Assistant areas, on their floors, arranged by themselves. Then draw your real plan in the visual editor.

**On the plan.** Each room is lit by its real lights, with their colour and brightness, and shows its temperature. An open door or window turns orange, a green dot means someone is there.
Tap a room for its controls, press and hold to turn its lights on or off (with an *Undo* button), drag sideways to turn the house. With several floors, choose one at the top; a wide card can show them all.

**Drawing the plan.** In the visual editor, drag a room to its place, or onto another one to swap them; drag a wall and the neighbouring rooms follow. In the chosen room, drag the yellow dots (lights) and the orange squares (doors and windows).
A photo of your plan can lie under the grid while you draw: it stays on your screen and is never saved. *Undo* and *Redo* go back and forth.

**What it uses.** Lights, doors and windows come from the area of each device in Home Assistant: a light added later shows up by itself. The temperature is the one chosen in the area's settings, otherwise the best sensor found.
The furniture only follows the kind of room, since Home Assistant doesn't know yours: \`furniture: false\` removes it.`,
  images: [{
    file: 'floor-plan', caption: 'Floor plan', width: 420,
    tagline: 'Your house with glass walls, lit by its lights.',
    config: { type: 'custom:glasshaus-floor-plan-card', title: 'My home', rooms: [
      { area: 'living_room', x: 0, y: 0, w: 6, h: 5, places: { 'light.living_room_lamp': [0.14, 0.2], 'light.tv_strip': [0.93, 0.5], 'light.living_room_ceiling': [0.5, 0.35], 'binary_sensor.living_room_window': ['n', 0.45] } },
      { area: 'kitchen', x: 6, y: 0, w: 4, h: 3, places: { 'binary_sensor.kitchen_door': ['e', 0.5] } }, { area: 'entrance', x: 6, y: 3, w: 4, h: 2 }, { area: 'outside', name: 'Terrace', x: 0, y: 5, w: 6, h: 2 },
      { area: 'bedroom', x: 0, y: 0, w: 5, h: 4 }, { area: 'bathroom', x: 5, y: 0, w: 3, h: 4 }, { area: 'office', x: 0, y: 4, w: 5, h: 3 },
    ] },
    example: 'type: custom:glasshaus-floor-plan-card',
  }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ txt, yes, num }) => ({
    position: 10,
    init: { title: 'My home', furniture: true },
    fields: [txt('title', 'Title'), yes('furniture', 'Simple furniture in the rooms', true), num('rotation', 'Turn the house (°)', -180, 180, { step: 15 })],
  }),
} satisfies CardInfo;
