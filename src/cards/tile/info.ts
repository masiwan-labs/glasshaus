// Info for glasshaus-tile-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 50, group: 'Appareils',
  tag: 'glasshaus-tile-card', className: 'GlassTileCard',
  name: 'Tuile',
  summary: 'Lumière, serrure, thermostat, volet, prise ou capteur',
  description: 'Tuile pour lumière, serrure, thermostat, volet, prise, capteur…',
  example: `type: custom:glasshaus-tile-card
entity: climate.salon      # + et − pour régler la consigne
image: /local/appareils/thermostat.png   # optionnel : visuel d'appareil`,
  images: [
    {
      file: 'tile', caption: 'Tuile · lumière', width: 200, narrow: true, gesture: { type: 'drag' },
      config: { type: 'custom:glasshaus-tile-card', entity: 'light.lampe_salon', icon: 'mdi:floor-lamp-outline' },
      tagline: 'Lumière, serrure, volet, prise, capteur : on touche, on glisse.',
      example: `type: custom:glasshaus-tile-card
entity: light.lampe_salon`,
    },
    {
      file: 'tile-thermostat', caption: 'Tuile · thermostat', width: 200, narrow: true,
      config: { type: 'custom:glasshaus-tile-card', entity: 'climate.salon' },
      tagline: 'Consigne réglable avec + et −, état du chauffage.',
      example: `type: custom:glasshaus-tile-card
entity: climate.salon
image: /local/appareils/thermostat.png   # optionnel`,
    },
  ],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ ent, txt, yes, num }) => ({ position: 1, init: { entity: 'light.lampe_salon' }, fields: [
    ent('entity', 'Entité', ['light', 'climate', 'cover', 'lock', 'fan', 'switch', 'media_player', 'sensor', 'binary_sensor'], { full: true }),
    txt('name', 'Nom'), txt('icon', 'Icône', { ph: 'mdi:lamp' }), txt('label', 'Libellé au-dessus du nom'), num('height', 'Hauteur (px)', 90, 300, { step: 5 }),
    yes('slider', 'Glisser pour régler', true), yes('controls', 'Boutons + / −', true)] }),
} satisfies CardInfo;
