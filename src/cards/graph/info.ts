// Info for glasshaus-graph-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 70, group: 'Appareils',
  tag: 'glasshaus-graph-card', className: 'GlassGraphCard',
  name: 'Graphique',
  summary: 'Valeur et historique en barres (énergie, température…)',
  description: 'Valeur + historique en barres (consommation, température…)',
  example: `type: custom:glasshaus-graph-card
entity: sensor.puissance
secondary_entity: sensor.energie_jour
hours: 24`,
  notes: 'Dans l’éditeur visuel, un capteur de puissance propose l’énergie du même appareil, et inversement.',
  images: [{ file: 'graph', caption: 'Graphique', width: 420, tagline: 'Une valeur et son historique en barres : consommation, température…' }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ ent, txt, num }) => ({ position: 5, init: { entity: 'sensor.puissance', secondary_entity: 'sensor.energie_jour' }, fields: [
    ent('entity', 'Capteur', ['sensor']), txt('name', 'Nom'), ent('secondary_entity', 'Capteur secondaire', ['sensor']), txt('secondary_name', 'Nom secondaire'),
    num('hours', 'Heures d’historique', 1, 168), num('bars', 'Nombre de barres', 6, 96)] }),
} satisfies CardInfo;
