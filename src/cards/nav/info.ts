// Info for glasshaus-nav-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 100, group: 'Home',
  tag: 'glasshaus-nav-card', className: 'GlassNavCard',
  name: 'Navigation',
  summary: 'Floating navigation bar between views',
  description: 'Floating navigation bar between views',
  notes: 'In a sections view, put it in the view footer (*Add footer*) with `floating: false`: it stays visible at the bottom of the screen, like in the dashboards created by the setup wizard.',
  example: `type: custom:glasshaus-nav-card
items:
  - { icon: mdi:home, path: /my-home/home, name: Home }
  - { icon: mdi:sofa-outline, path: /my-home/living-room, name: Living room }`,
  images: [{ file: 'nav', caption: 'Navigation', width: 420, config: { floating: false }, tagline: 'A floating bar to move from one view to another.' }],
} satisfies CardInfo;
