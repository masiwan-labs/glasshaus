// Info for glasshaus-alerts-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 80, group: 'Accueil',
  tag: 'glasshaus-alerts-card', className: 'GlassAlertsCard',
  name: 'Alertes',
  summary: "Bandeau d'alertes : fuites, fumée, portes ouvertes, batteries faibles…",
  description: "Bandeau d'alertes : fuites, fumée, portes ouvertes trop longtemps, serrures, batteries faibles, règles perso",
  example: `type: custom:glasshaus-alerts-card
open_minutes: 10          # porte/fenêtre ouverte ou serrure déverrouillée depuis 10 min
battery_threshold: 20     # batteries sous 20 %
exclude: [binary_sensor.porte_cave]
alerts:                   # règles personnalisées
  - entity: binary_sensor.fenetre_chambre
    state: "on"
    condition_entity: climate.chambre
    condition_state: heat
    message: Fenêtre ouverte, chauffage allumé
    action:
      label: Couper
      action: perform-action
      perform_action: climate.set_hvac_mode
      target: { entity_id: climate.chambre }
      data: { hvac_mode: "off" }`,
  notes: 'Le bouton d’une alerte personnalisée s’écrit `action: { label, action, … }` en YAML ; l’éditeur visuel le présente en deux champs (libellé et action).',
  images: [{
    file: 'alerts', caption: 'Alertes', width: 420, tagline: 'Fuites, fumée, ouvertures oubliées, batteries faibles, règles perso.',
    example: `type: custom:glasshaus-alerts-card
open_minutes: 10
battery_threshold: 20
alerts:
  - entity: binary_sensor.fenetre_chambre
    state: "on"
    message: Fenêtre ouverte, chauffage allumé`,
  }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ yes, num }) => ({ position: 7, init: { show_empty: true }, fields: [
    num('open_minutes', 'Alerte ouverture après (min)', 0, 240), num('battery_threshold', 'Seuil batterie faible (%)', 5, 50, { step: 5 }),
    yes('auto', 'Détection automatique', true), yes('batteries', 'Surveiller les batteries', true),
    yes('show_empty', '« Tout va bien » sans alerte'), num('max', 'Alertes visibles', 1, 10)] }),
} satisfies CardInfo;
