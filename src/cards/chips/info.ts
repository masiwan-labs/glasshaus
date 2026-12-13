// Info for glasshaus-chips-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 20, group: 'Accueil',
  tag: 'glasshaus-chips-card', className: 'GlassChipsCard',
  name: 'Pastilles',
  summary: 'Résumés rapides : lumières allumées, présence, climat…',
  description: 'Pastilles de résumé (lumières allumées, présence, températures…)',
  example: `type: custom:glasshaus-chips-card
chips:
  - temperature: [sensor.temperature_salon, sensor.temperature_chambre]
  - domain: light
  - domain: person
  - entity: sensor.puissance`,
  images: [{ file: 'chips', caption: 'Pastilles', width: 420, tagline: 'Résumé en un coup d’œil : lumières allumées, présence, températures.' }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ yes, multi }) => ({
    position: 6,
    init: { domains: ['light', 'person', 'media_player'], temperatures: ['sensor.temperature_salon', 'sensor.temperature_chambre'] },
    fields: [
      { n: 'domains', label: 'Résumés par type', k: 'checks', full: true, opts: [['light', 'Lumières allumées'], ['person', 'Personnes présentes'],
        ['media_player', 'Médias en lecture'], ['lock', 'Serrures ouvertes'], ['cover', 'Volets ouverts'], ['switch', 'Prises allumées'],
        ['climate', 'Chauffages actifs'], ['fan', 'Ventilateurs en marche']] },
      multi('temperatures', 'Températures (plage min–max)', ['sensor'], { dc: 'temperature' }), yes('scroll', 'Défilement horizontal')],
    toConfig: (v) => {
      const chips = [];
      if (v.temperatures?.length) chips.push({ temperature: v.temperatures });
      (v.domains || []).forEach((d) => chips.push({ domain: d }));
      return { chips, scroll: v.scroll };
    },
  }),
} satisfies CardInfo;
