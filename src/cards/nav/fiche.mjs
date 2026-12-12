// Fiche de la card glass-nav-card : nom, description, exemple, captures… (champs décrits dans src/catalogue.mjs)
export default {
  ordre: 100,
  tag: 'glass-nav-card', classe: 'GlassNavCard',
  nom: 'Navigation',
  resume: 'Barre de navigation flottante entre les vues',
  description: 'Barre de navigation flottante entre les vues',
  exemple: `type: custom:glass-nav-card
items:
  - { icon: mdi:home, path: /maison/accueil, name: Accueil }
  - { icon: mdi:sofa-outline, path: /maison/salon, name: Salon }`,
  images: [{ fichier: 'nav', legende: 'Navigation', largeur: 420, config: { floating: false }, accroche: 'Barre flottante pour passer d’une vue à l’autre.' }],
};
