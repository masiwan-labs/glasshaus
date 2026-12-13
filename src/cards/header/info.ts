// Info for glasshaus-header-card: name, description, example, screenshots… (fields described in src/catalog.ts)
import type { CardInfo } from '../../types.ts';
export default {
  order: 10, group: 'Accueil',
  tag: 'glasshaus-header-card', className: 'GlassHeaderCard',
  name: 'En-tête',
  summary: "Salutation, titre et badges d'alerte",
  description: "Salutation selon l'heure, titre, badges d'alerte",
  example: `type: custom:glasshaus-header-card
title: Maison
badges:
  - domain: lock            # nombre de serrures déverrouillées (masqué si 0)
    icon: mdi:lock-open-variant`,
  images: [{ file: 'header', caption: 'En-tête', width: 400, tagline: 'Salutation selon l’heure, titre et badges d’alerte.' }],
  // Showcase site configurator: offered settings and starting values (see site/configurator.js)
  configurator: ({ txt }) => ({ position: 9, init: { title: 'Maison' }, fields: [
    txt('title', 'Titre'), txt('subtitle', 'Sous-titre (remplace la salutation)', { full: true }), txt('icon', 'Icône', { ph: 'mdi:home' })] }),
} satisfies CardInfo;
