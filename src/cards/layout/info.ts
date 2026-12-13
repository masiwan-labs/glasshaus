// Info for glasshaus-layout-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 120, group: 'Setup',
  tag: 'glasshaus-layout-card', className: 'GlassLayoutCard',
  name: 'Layout',
  summary: 'Responsive grid (mobile / desktop) to build a full view',
  description: 'Responsive grid: 2 columns on mobile, 4 on a large screen',
  notes: 'For a full view, prefer a Home Assistant sections view (the kind the setup wizard creates): each card can be moved and edited right there. Layout is still handy to group a few cards in one block.',
  preview: false,
  example: `type: custom:glasshaus-layout-card
columns: 4          # large screen
mobile_columns: 2
cards:
  - type: custom:glasshaus-header-card
    title: My home
    span: 4         # width in the grid, available in every Glasshaus card
    mobile_span: 2`,
  images: [{ file: 'layout', caption: 'Layout', width: 420, showcase: false,
    tagline: 'A grid of cards: 2 columns on mobile, 4 on a large screen.',
    config: { type: 'custom:glasshaus-layout-card', columns: 2, mobile_columns: 2, cards: [
      { type: 'custom:glasshaus-tile-card', entity: 'light.living_room_lamp' }, { type: 'custom:glasshaus-tile-card', entity: 'climate.living_room' }] } }],
} satisfies CardInfo;
