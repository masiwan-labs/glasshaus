// Info for glasshaus-media-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 40, group: 'Appareils',
  tag: 'glasshaus-media-card', className: 'GlassMediaCard',
  name: 'Média',
  summary: 'Lecteur multimédia avec pochette et volume',
  description: 'Lecteur multimédia : titre, pochette, commandes, volume',
  example: `type: custom:glasshaus-media-card
entity: media_player.salon`,
  images: [{ file: 'media', caption: 'Média', width: 420, gesture: { type: 'tap', x: 0.208, y: 0.756 }, tagline: 'Titre, pochette, commandes et volume du lecteur.' }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ ent, txt, yes }) => ({ position: 4, init: { entity: 'media_player.salon' }, fields: [
    ent('entity', 'Lecteur', ['media_player']), txt('name', 'Nom'), yes('large_art', 'Grande pochette')] }),
} satisfies CardInfo;
