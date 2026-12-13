// Fiche de la card glasshaus-transport-card : nom, description, exemple, captures… (champs décrits dans src/catalogue.ts)
import type { Fiche } from '../../types.ts';
export default {
  ordre: 90, groupe: 'Accueil',
  tag: 'glasshaus-transport-card', classe: 'GlassTransportCard',
  nom: 'Transports',
  raccourci: 'lines',
  resume: 'Prochains départs : métro, RER, train, tram et bus (Île-de-France Mobilités)',
  description: 'Prochains départs métro, RER, train, tram, bus (Île-de-France Mobilités), perturbations, temps de marche',
  exemple: `type: custom:glasshaus-transport-card     # données : intégration « Ile de france Mobilite » (voir docs/INSTALLATION.md)
title: Gare de Lyon
walk_minutes: 4         # facultatif : temps de marche, « Partir dans 2 min » et départs « trop tard » grisés
lines:
  - line: "14"          # couleur et forme du badge trouvées toutes seules (métro, RER, Transilien)
    entity: sensor.idfm_gare_de_lyon_saint_denis_pleyel_0   # le premier capteur suffit : _1, _2… sont trouvés
    traffic: binary_sensor.idfm_14_gare_de_lyon             # facultatif : perturbations
  - line: "87"
    mode: bus           # metro, rer, transilien, tram ou bus (deviné si absent)
    color: "#00A88F"    # facultatif, utile pour les trams et bus
    entity: sensor.idfm_gare_de_lyon_diderot_champ_de_mars_0`,
  notes: `Une seule ligne ? Les options de la ligne peuvent aussi se mettre directement dans la carte (\`line\`, \`entity\`…),
c'est ce que propose l'éditeur visuel. Un seul sens avec plusieurs terminus : \`exclude_destinations: [Pontoise, Montigny]\`
cache les départs vers ces destinations (\`destinations\` fait l'inverse : garde seulement celles-ci). Toucher une ligne déplie les départs suivants et le message de perturbation.
Installer la source des données : [guide d'installation, section 7](docs/INSTALLATION.md).`,
  images: [{
    fichier: 'transport', legende: 'Transports', largeur: 420,
    accroche: 'Prochains départs métro, RER, train, tram et bus en Île-de-France, perturbations et temps de marche.',
    exemple: `type: custom:glasshaus-transport-card
title: Gare de Lyon
walk_minutes: 4
lines:
  - line: "14"
    entity: sensor.idfm_gare_de_lyon_saint_denis_pleyel_0`,
  }],
  // Configurateur du site vitrine : réglages proposés et valeurs de départ (voir site/configurateur.js)
  configurateur: ({ ent, txt, nb }) => ({ position: 8, init: { title: 'Gare de Lyon', line: '14', entity: 'sensor.idfm_gare_de_lyon_saint_denis_pleyel_0', walk_minutes: 4 }, champs: [
    txt('title', 'Titre'), txt('line', 'Ligne', { ph: '14, A, T3a, 91…' }),
    ent('entity', 'Capteur de la ligne (…_0)', ['sensor'], { filtre: /^sensor\.idfm.*_0$/, plein: true }),
    { n: 'mode', label: 'Type de transport', k: 'select', opts: [['', 'Deviné'], ['metro', 'Métro'], ['rer', 'RER'], ['transilien', 'Train Transilien'], ['tram', 'Tram'], ['bus', 'Bus']] },
    ent('traffic', 'Capteur de perturbations', ['binary_sensor'], { filtre: /idfm/ }),
    nb('walk_minutes', 'Temps de marche (min)', 0, 30), nb('count', 'Départs par ligne', 1, 5), txt('color', 'Couleur (#RRGGBB)', { ph: '#00A88F' })] }),
} satisfies Fiche;
