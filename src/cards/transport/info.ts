// Info for glasshaus-transport-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 90, group: 'Home',
  tag: 'glasshaus-transport-card', className: 'GlassTransportCard',
  name: 'Transport',
  shortcut: 'lines',
  summary: 'Next departures: metro, RER, train, tram and bus (Île-de-France Mobilités)',
  description: 'Next metro, RER, train, tram and bus departures (Île-de-France Mobilités), disruptions, walking time',
  example: `type: custom:glasshaus-transport-card     # data: "Ile de france Mobilite" integration (see docs/INSTALLATION.md)
title: Gare de Lyon
walk_minutes: 4         # optional: walking time, "Leave in 2 min" and greyed-out departures you can no longer catch
lines:
  - line: "14"          # badge colour and shape found automatically (metro, RER, Transilien)
    entity: sensor.idfm_gare_de_lyon_saint_denis_pleyel_0   # the first sensor is enough: _1, _2… are found
    traffic: binary_sensor.idfm_14_gare_de_lyon             # optional: disruptions
  - line: "87"
    mode: bus           # metro, rer, transilien, tram or bus (guessed when missing)
    color: "#00A88F"    # optional, handy for trams and buses
    entity: sensor.idfm_gare_de_lyon_diderot_champ_de_mars_0`,
  notes: `Only one line? Its options can also go straight into the card (\`line\`, \`entity\`…),
which is what the visual editor offers. One direction with several terminuses: \`exclude_destinations: [Pontoise, Montigny]\`
hides the departures to those destinations (\`destinations\` does the opposite: keeps only those). Tapping a line expands the next departures and the disruption message.
Setting up the data source: [installation guide, section 7](docs/INSTALLATION.md).`,
  images: [{
    file: 'transport', caption: 'Transport', width: 420,
    tagline: 'Next metro, RER, train, tram and bus departures in Île-de-France, disruptions and walking time.',
    example: `type: custom:glasshaus-transport-card
title: Gare de Lyon
walk_minutes: 4
lines:
  - line: "14"
    entity: sensor.idfm_gare_de_lyon_saint_denis_pleyel_0`,
  }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ ent, txt, num }) => ({ position: 8, init: { title: 'Gare de Lyon', line: '14', entity: 'sensor.idfm_gare_de_lyon_saint_denis_pleyel_0', walk_minutes: 4 }, fields: [
    txt('title', 'Title'), txt('line', 'Line', { ph: '14, A, T3a, 91…' }),
    ent('entity', 'Line sensor (…_0)', ['sensor'], { filterFn: /^sensor\.idfm.*_0$/, full: true }),
    { n: 'mode', label: 'Kind of transport', k: 'select', opts: [['', 'Guessed'], ['metro', 'Metro'], ['rer', 'RER'], ['transilien', 'Transilien train'], ['tram', 'Tram'], ['bus', 'Bus']] },
    ent('traffic', 'Disruption sensor', ['binary_sensor'], { filterFn: /idfm/ }),
    num('walk_minutes', 'Walking time (min)', 0, 30), num('count', 'Departures per line', 1, 5), txt('color', 'Colour (#RRGGBB)', { ph: '#00A88F' })] }),
} satisfies CardInfo;
