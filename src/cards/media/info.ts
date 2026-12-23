// Info for glasshaus-media-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 40, group: 'Devices',
  tag: 'glasshaus-media-card', className: 'GlassMediaCard',
  name: 'Media',
  summary: 'Media player with artwork and volume',
  description: 'Media player: title, artwork, controls, volume',
  example: `type: custom:glasshaus-media-card
entity: media_player.living_room_speaker`,
  notes: 'A TV often has two players in Home Assistant: one only knows the open app, the other (Google Cast…) the title of the video. The card, the tile and the details panel read the title and the artwork from the second when both belong to the same device; otherwise, name it in `title_entity`.',
  images: [{ file: 'media', caption: 'Media', width: 420, gesture: { type: 'tap', x: 0.208, y: 0.756 }, tagline: 'Title, artwork, controls and volume of the player.' }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ ent, txt, yes }) => ({ position: 4, init: { entity: 'media_player.living_room_speaker' }, fields: [
    ent('entity', 'Player', ['media_player']), txt('name', 'Name'), yes('large_art', 'Large artwork')] }),
} satisfies CardInfo;
