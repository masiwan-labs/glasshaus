// Fiche de la card glasshaus-header-card : nom, description, exemple, captures… (champs décrits dans src/catalogue.ts)
import type { Fiche } from '../../types.ts';
export default {
  ordre: 10, groupe: 'Accueil',
  tag: 'glasshaus-header-card', classe: 'GlassHeaderCard',
  nom: 'En-tête',
  resume: "Salutation, titre et badges d'alerte",
  description: "Salutation selon l'heure, titre, badges d'alerte",
  exemple: `type: custom:glasshaus-header-card
title: Maison
badges:
  - domain: lock            # nombre de serrures déverrouillées (masqué si 0)
    icon: mdi:lock-open-variant`,
  images: [{ fichier: 'header', legende: 'En-tête', largeur: 400, accroche: 'Salutation selon l’heure, titre et badges d’alerte.' }],
  // Configurateur du site vitrine : réglages proposés et valeurs de départ (voir site/configurateur.js)
  configurateur: ({ txt }) => ({ position: 9, init: { title: 'Maison' }, champs: [
    txt('title', 'Titre'), txt('subtitle', 'Sous-titre (remplace la salutation)', { plein: true }), txt('icon', 'Icône', { ph: 'mdi:home' })] }),
} satisfies Fiche;
