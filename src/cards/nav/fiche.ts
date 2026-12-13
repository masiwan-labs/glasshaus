// Fiche de la card glass-nav-card : nom, description, exemple, captures… (champs décrits dans src/catalogue.ts)
import type { Fiche } from '../../types.ts';
export default {
  ordre: 100, groupe: 'Mise en place',
  tag: 'glass-nav-card', classe: 'GlassNavCard',
  nom: 'Navigation',
  resume: 'Barre de navigation flottante entre les vues',
  description: 'Barre de navigation flottante entre les vues',
  notes: 'Dans une vue en sections, placez-la dans le pied de page de la vue (*Ajouter un pied de page*) avec `floating: false` : elle reste visible en bas de l’écran, comme dans les tableaux de bord créés par l’assistant.',
  exemple: `type: custom:glass-nav-card
items:
  - { icon: mdi:home, path: /maison/accueil, name: Accueil }
  - { icon: mdi:sofa-outline, path: /maison/salon, name: Salon }`,
  images: [{ fichier: 'nav', legende: 'Navigation', largeur: 420, config: { floating: false }, accroche: 'Barre flottante pour passer d’une vue à l’autre.' }],
} satisfies Fiche;
