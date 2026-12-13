// Fiche de la card glasshaus-tile-card : nom, description, exemple, captures… (champs décrits dans src/catalogue.ts)
import type { Fiche } from '../../types.ts';
export default {
  ordre: 50, groupe: 'Appareils',
  tag: 'glasshaus-tile-card', classe: 'GlassTileCard',
  nom: 'Tuile',
  resume: 'Lumière, serrure, thermostat, volet, prise ou capteur',
  description: 'Tuile pour lumière, serrure, thermostat, volet, prise, capteur…',
  exemple: `type: custom:glasshaus-tile-card
entity: climate.salon      # + et − pour régler la consigne
image: /local/appareils/thermostat.png   # optionnel : visuel d'appareil`,
  images: [
    {
      fichier: 'tile', legende: 'Tuile · lumière', largeur: 200, etroit: true, geste: { type: 'glisser' },
      config: { type: 'custom:glasshaus-tile-card', entity: 'light.lampe_salon', icon: 'mdi:floor-lamp-outline' },
      accroche: 'Lumière, serrure, volet, prise, capteur : on touche, on glisse.',
      exemple: `type: custom:glasshaus-tile-card
entity: light.lampe_salon`,
    },
    {
      fichier: 'tile-thermostat', legende: 'Tuile · thermostat', largeur: 200, etroit: true,
      config: { type: 'custom:glasshaus-tile-card', entity: 'climate.salon' },
      accroche: 'Consigne réglable avec + et −, état du chauffage.',
      exemple: `type: custom:glasshaus-tile-card
entity: climate.salon
image: /local/appareils/thermostat.png   # optionnel`,
    },
  ],
  // Configurateur du site vitrine : réglages proposés et valeurs de départ (voir site/configurateur.js)
  configurateur: ({ ent, txt, oui, nb }) => ({ position: 1, init: { entity: 'light.lampe_salon' }, champs: [
    ent('entity', 'Entité', ['light', 'climate', 'cover', 'lock', 'fan', 'switch', 'media_player', 'sensor', 'binary_sensor'], { plein: true }),
    txt('name', 'Nom'), txt('icon', 'Icône', { ph: 'mdi:lamp' }), txt('label', 'Libellé au-dessus du nom'), nb('height', 'Hauteur (px)', 90, 300, { step: 5 }),
    oui('slider', 'Glisser pour régler', true), oui('controls', 'Boutons + / −', true)] }),
} satisfies Fiche;
