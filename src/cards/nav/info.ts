// Info for glasshaus-nav-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 100, group: 'Accueil',
  tag: 'glasshaus-nav-card', className: 'GlassNavCard',
  name: 'Navigation',
  summary: 'Barre de navigation flottante entre les vues',
  description: 'Barre de navigation flottante entre les vues',
  notes: 'Dans une vue en sections, placez-la dans le pied de page de la vue (*Ajouter un pied de page*) avec `floating: false` : elle reste visible en bas de l’écran, comme dans les tableaux de bord créés par l’assistant.',
  example: `type: custom:glasshaus-nav-card
items:
  - { icon: mdi:home, path: /maison/accueil, name: Accueil }
  - { icon: mdi:sofa-outline, path: /maison/salon, name: Salon }`,
  images: [{ file: 'nav', caption: 'Navigation', width: 420, config: { floating: false }, tagline: 'Barre flottante pour passer d’une vue à l’autre.' }],
} satisfies CardInfo;
