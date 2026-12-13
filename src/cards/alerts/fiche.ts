// Fiche de la card glasshaus-alerts-card : nom, description, exemple, captures… (champs décrits dans src/catalogue.ts)
import type { Fiche } from '../../types.ts';
export default {
  ordre: 80, groupe: 'Accueil',
  tag: 'glasshaus-alerts-card', classe: 'GlassAlertsCard',
  nom: 'Alertes',
  resume: "Bandeau d'alertes : fuites, fumée, portes ouvertes, batteries faibles…",
  description: "Bandeau d'alertes : fuites, fumée, portes ouvertes trop longtemps, serrures, batteries faibles, règles perso",
  exemple: `type: custom:glasshaus-alerts-card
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
    fichier: 'alerts', legende: 'Alertes', largeur: 420, accroche: 'Fuites, fumée, ouvertures oubliées, batteries faibles, règles perso.',
    exemple: `type: custom:glasshaus-alerts-card
open_minutes: 10
battery_threshold: 20
alerts:
  - entity: binary_sensor.fenetre_chambre
    state: "on"
    message: Fenêtre ouverte, chauffage allumé`,
  }],
  // Configurateur du site vitrine : réglages proposés et valeurs de départ (voir site/configurateur.js)
  configurateur: ({ oui, nb }) => ({ position: 7, init: { show_empty: true }, champs: [
    nb('open_minutes', 'Alerte ouverture après (min)', 0, 240), nb('battery_threshold', 'Seuil batterie faible (%)', 5, 50, { step: 5 }),
    oui('auto', 'Détection automatique', true), oui('batteries', 'Surveiller les batteries', true),
    oui('show_empty', '« Tout va bien » sans alerte'), nb('max', 'Alertes visibles', 1, 10)] }),
} satisfies Fiche;
