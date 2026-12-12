// Fiche de la card glass-layout-card : nom, description, exemple, captures… (champs décrits dans src/catalogue.mjs)
export default {
  ordre: 120,
  tag: 'glass-layout-card', classe: 'GlassLayoutCard',
  nom: 'Mise en page',
  resume: 'Grille responsive (mobile / desktop) pour composer une vue complète',
  description: 'Grille responsive : 2 colonnes sur mobile, 4 sur grand écran',
  apercu: false,
  exemple: `type: custom:glass-layout-card
columns: 4          # grand écran
mobile_columns: 2
cards:
  - type: custom:glass-header-card
    title: Maison
    span: 4         # largeur dans la grille, réglable dans chaque card Glass
    mobile_span: 2`,
  images: [],
};
