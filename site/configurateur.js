// Configurateur du site vitrine : les réglages proposés pour chaque card.
// Ils sont écrits dans la fiche de chaque card (champ « configurateur » de src/cards/<nom>/fiche.mjs) ;
// scripts/build-site.mjs les rassemble dans catalogue.js (GLASS_CONFIGURATEUR_CARDS), chargé juste avant ce fichier.
// Mêmes noms d'options que l'éditeur visuel de Home Assistant : « npm test » (scripts/check-coherence.mjs) vérifie
// que chaque réglage existe bien dans l'éditeur de la card.
{
  const ent = (n, label, dom, extra = {}) => ({ n, label, k: 'entity', dom, ...extra });
  const txt = (n, label, extra = {}) => ({ n, label, k: 'text', ...extra });
  const oui = (n, label, def = false) => ({ n, label, k: 'bool', def });
  const nb = (n, label, min, max, extra = {}) => ({ n, label, k: 'num', min, max, ...extra });
  const multi = (n, label, dom, extra = {}) => ({ n, label, k: 'multi', dom, plein: true, ...extra });
  const aides = { ent, txt, oui, nb, multi };
  // Ordre d'affichage : « position » de chaque fiche, puis les autres cards
  window.GLASS_CONFIGURATEUR = (window.GLASS_CONFIGURATEUR_CARDS || [])
    .map(([type, nom, reglages]) => ({ type, nom, ...reglages(aides) }))
    .sort((a, b) => (a.position ?? Infinity) - (b.position ?? Infinity));
}
