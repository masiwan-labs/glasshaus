// Fiche de la card glasshaus-chips-card : nom, description, exemple, captures… (champs décrits dans src/catalogue.ts)
import type { Fiche } from '../../types.ts';
export default {
  ordre: 20, groupe: 'Accueil',
  tag: 'glasshaus-chips-card', classe: 'GlassChipsCard',
  nom: 'Pastilles',
  resume: 'Résumés rapides : lumières allumées, présence, climat…',
  description: 'Pastilles de résumé (lumières allumées, présence, températures…)',
  exemple: `type: custom:glasshaus-chips-card
chips:
  - temperature: [sensor.temperature_salon, sensor.temperature_chambre]
  - domain: light
  - domain: person
  - entity: sensor.puissance`,
  images: [{ fichier: 'chips', legende: 'Pastilles', largeur: 420, accroche: 'Résumé en un coup d’œil : lumières allumées, présence, températures.' }],
  // Configurateur du site vitrine : réglages proposés et valeurs de départ (voir site/configurateur.js)
  configurateur: ({ oui, multi }) => ({
    position: 6,
    init: { domains: ['light', 'person', 'media_player'], temps: ['sensor.temperature_salon', 'sensor.temperature_chambre'] },
    champs: [
      { n: 'domains', label: 'Résumés par type', k: 'checks', plein: true, opts: [['light', 'Lumières allumées'], ['person', 'Personnes présentes'],
        ['media_player', 'Médias en lecture'], ['lock', 'Serrures ouvertes'], ['cover', 'Volets ouverts'], ['switch', 'Prises allumées'],
        ['climate', 'Chauffages actifs'], ['fan', 'Ventilateurs en marche']] },
      multi('temps', 'Températures (plage min–max)', ['sensor'], { dc: 'temperature' }), oui('scroll', 'Défilement horizontal')],
    vers: (v) => {
      const chips = [];
      if (v.temps?.length) chips.push({ temperature: v.temps });
      (v.domains || []).forEach((d) => chips.push({ domain: d }));
      return { chips, scroll: v.scroll };
    },
  }),
} satisfies Fiche;
