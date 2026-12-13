// Info for glasshaus-transport-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 90, group: 'Accueil',
  tag: 'glasshaus-transport-card', className: 'GlassTransportCard',
  name: 'Transports',
  shortcut: 'lines',
  summary: 'Prochains départs : métro, RER, train, tram et bus (Île-de-France Mobilités)',
  description: 'Prochains départs métro, RER, train, tram, bus (Île-de-France Mobilités), perturbations, temps de marche',
  example: `type: custom:glasshaus-transport-card     # données : intégration « Ile de france Mobilite » (voir docs/INSTALLATION.md)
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
    file: 'transport', caption: 'Transports', width: 420,
    tagline: 'Prochains départs métro, RER, train, tram et bus en Île-de-France, perturbations et temps de marche.',
    example: `type: custom:glasshaus-transport-card
title: Gare de Lyon
walk_minutes: 4
lines:
  - line: "14"
    entity: sensor.idfm_gare_de_lyon_saint_denis_pleyel_0`,
  }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ ent, txt, num }) => ({ position: 8, init: { title: 'Gare de Lyon', line: '14', entity: 'sensor.idfm_gare_de_lyon_saint_denis_pleyel_0', walk_minutes: 4 }, fields: [
    txt('title', 'Titre'), txt('line', 'Ligne', { ph: '14, A, T3a, 91…' }),
    ent('entity', 'Capteur de la ligne (…_0)', ['sensor'], { filterFn: /^sensor\.idfm.*_0$/, full: true }),
    { n: 'mode', label: 'Type de transport', k: 'select', opts: [['', 'Deviné'], ['metro', 'Métro'], ['rer', 'RER'], ['transilien', 'Train Transilien'], ['tram', 'Tram'], ['bus', 'Bus']] },
    ent('traffic', 'Capteur de perturbations', ['binary_sensor'], { filterFn: /idfm/ }),
    num('walk_minutes', 'Temps de marche (min)', 0, 30), num('count', 'Départs par ligne', 1, 5), txt('color', 'Couleur (#RRGGBB)', { ph: '#00A88F' })] }),
} satisfies CardInfo;
