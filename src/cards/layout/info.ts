// Info for glasshaus-layout-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 120, group: 'Mise en place',
  tag: 'glasshaus-layout-card', className: 'GlassLayoutCard',
  name: 'Mise en page',
  summary: 'Grille responsive (mobile / desktop) pour composer une vue complète',
  description: 'Grille responsive : 2 colonnes sur mobile, 4 sur grand écran',
  notes: 'Pour une vue complète, préférez une vue en sections de Home Assistant (celle que crée l’assistant) : chaque card s’y déplace et se modifie directement. La Mise en page reste utile pour regrouper quelques cards dans un bloc.',
  preview: false,
  example: `type: custom:glasshaus-layout-card
columns: 4          # grand écran
mobile_columns: 2
cards:
  - type: custom:glasshaus-header-card
    title: Maison
    span: 4         # largeur dans la grille, réglable dans chaque card Glasshaus
    mobile_span: 2`,
  images: [{ file: 'layout', caption: 'Mise en page', width: 420, showcase: false,
    tagline: 'Une grille de cards : 2 colonnes sur mobile, 4 sur grand écran.',
    config: { type: 'custom:glasshaus-layout-card', columns: 2, mobile_columns: 2, cards: [
      { type: 'custom:glasshaus-tile-card', entity: 'light.lampe_salon' }, { type: 'custom:glasshaus-tile-card', entity: 'climate.salon' }] } }],
} satisfies CardInfo;
