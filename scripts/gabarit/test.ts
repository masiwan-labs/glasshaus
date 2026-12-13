// Cas de test de __TAG__, créés par « npm run nouvelle-card ».
// scripts/test-cards.ts affiche chaque cas dans la démo, dans les 3 thèmes, et vérifie :
// aucune erreur JavaScript, un rendu non vide, et la présence des textes de « contient ».
// « erreur » : la configuration doit être refusée avec un message contenant ce texte.
// Entités disponibles : les fausses entités de demo/demo.js, et celles du champ « demo » de la fiche.
// À FAIRE : un cas par option importante de la card.
import type { CasDeTest } from '../../types.ts';

export default [
  { nom: 'entité de la démo', config: { entity: '__ENTITE__' }, contient: [__ENTITE_NOM__] },
  { nom: 'nom et icône personnalisés', config: { entity: '__ENTITE__', name: 'Mon appareil', icon: 'mdi:star' }, contient: ['Mon appareil'] },
  { nom: 'entité introuvable', config: { entity: '__DOMAINE__.inexistante' }, contient: ['introuvable'] },
  { nom: 'sans entité', config: {}, erreur: 'entité' },
] satisfies CasDeTest[];
