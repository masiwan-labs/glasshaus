// Fiche de la card __TAG__, créée par « npm run nouvelle-card » (champs décrits dans src/catalogue.ts).
// D'elle viennent sa place dans Home Assistant (« Ajouter une carte »), sa page et sa vignette sur le site.
import type { Fiche } from '../../types.ts';
export default {
  // Place dans les listes : sans « ordre », la card vient après les autres, par ordre alphabétique
  tag: '__TAG__', classe: '__CLASSE__',
  nom: __NOM_Q__,
  resume: __DESCRIPTION_Q__,
  description: __DESCRIPTION_Q__,
  exemple: `type: custom:__TAG__
entity: __ENTITE__`,
  // À FAIRE : une capture de la galerie du site (npm run images), par exemple
  // [{ fichier: '__SLUG__', legende: __NOM_Q__, largeur: 420, accroche: 'Une phrase pour le site.' }]
  images: [],
  // Configurateur du site vitrine : réglages proposés et valeurs de départ (voir site/configurateur.js)
  configurateur: ({ ent, txt }) => ({
    init: { entity: '__ENTITE__' },
    champs: [ent('entity', 'Entité', ['__DOMAINE__'], { plein: true }), txt('name', 'Nom'), txt('icon', 'Icône', { ph: 'mdi:star' })],
  }),__DEMO__
} satisfies Fiche;
