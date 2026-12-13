// Fiche de la card glasshaus-layout-card : nom, description, exemple, captures… (champs décrits dans src/catalogue.ts)
import type { Fiche } from '../../types.ts';
export default {
  ordre: 120, groupe: 'Mise en place',
  tag: 'glasshaus-layout-card', classe: 'GlassLayoutCard',
  nom: 'Mise en page',
  resume: 'Grille responsive (mobile / desktop) pour composer une vue complète',
  description: 'Grille responsive : 2 colonnes sur mobile, 4 sur grand écran',
  notes: 'Pour une vue complète, préférez une vue en sections de Home Assistant (celle que crée l’assistant) : chaque card s’y déplace et se modifie directement. La Mise en page reste utile pour regrouper quelques cards dans un bloc.',
  apercu: false,
  exemple: `type: custom:glasshaus-layout-card
columns: 4          # grand écran
mobile_columns: 2
cards:
  - type: custom:glasshaus-header-card
    title: Maison
    span: 4         # largeur dans la grille, réglable dans chaque card Glasshaus
    mobile_span: 2`,
  images: [{ fichier: 'layout', legende: 'Mise en page', largeur: 420, vitrine: false,
    accroche: 'Une grille de cards : 2 colonnes sur mobile, 4 sur grand écran.',
    config: { type: 'custom:glasshaus-layout-card', columns: 2, mobile_columns: 2, cards: [
      { type: 'custom:glasshaus-tile-card', entity: 'light.lampe_salon' }, { type: 'custom:glasshaus-tile-card', entity: 'climate.salon' }] } }],
} satisfies Fiche;
