// Fiche de la card glasshaus-graph-card : nom, description, exemple, captures… (champs décrits dans src/catalogue.ts)
import type { Fiche } from '../../types.ts';
export default {
  ordre: 70, groupe: 'Appareils',
  tag: 'glasshaus-graph-card', classe: 'GlassGraphCard',
  nom: 'Graphique',
  resume: 'Valeur et historique en barres (énergie, température…)',
  description: 'Valeur + historique en barres (consommation, température…)',
  exemple: `type: custom:glasshaus-graph-card
entity: sensor.puissance
secondary_entity: sensor.energie_jour
hours: 24`,
  notes: 'Dans l’éditeur visuel, un capteur de puissance propose l’énergie du même appareil, et inversement.',
  images: [{ fichier: 'graph', legende: 'Graphique', largeur: 420, accroche: 'Une valeur et son historique en barres : consommation, température…' }],
  // Configurateur du site vitrine : réglages proposés et valeurs de départ (voir site/configurateur.js)
  configurateur: ({ ent, txt, nb }) => ({ position: 5, init: { entity: 'sensor.puissance', secondary_entity: 'sensor.energie_jour' }, champs: [
    ent('entity', 'Capteur', ['sensor']), txt('name', 'Nom'), ent('secondary_entity', 'Capteur secondaire', ['sensor']), txt('secondary_name', 'Nom secondaire'),
    nb('hours', 'Heures d’historique', 1, 168), nb('bars', 'Nombre de barres', 6, 96)] }),
} satisfies Fiche;
