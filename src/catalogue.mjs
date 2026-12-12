// Catalogue des cards : LA source de vérité de la documentation.
//
// Il n'y a pas de liste centrale : chaque card vit dans son propre dossier, src/cards/<nom>/, avec
//   - son code : les fichiers .js du dossier, assemblés dans glass-cards.js ;
//   - sa fiche : fiche.mjs (les champs ci-dessous) ;
//   - facultatif, ses cas de test : test.mjs (lancés par npm test).
// Ce module trouve tout seul les dossiers au moment du build : ajouter une card, c'est ajouter un dossier,
// sans toucher aucun fichier commun. Deux pull requests qui ajoutent chacune une card ne se gênent donc pas.
//
// Tout ce qui décrit les cards est généré à partir des fiches (npm run build et npm run site) :
//   - la liste des cards proposées dans Home Assistant (« Ajouter une carte »), dans glass-cards.js ;
//   - une page par card sur le site, avec le tableau de ses options tiré de son éditeur visuel ;
//   - la galerie, le configurateur et le nombre de cards du site vitrine ;
//   - les fausses entités propres à la card dans la démo ;
//   - la liste des captures de la galerie (npm run images).
// Les options, elles, viennent de l'éditeur visuel de chaque card (src/socle/editeur.js, ou « static get editeur »).
// « npm test » vérifie que ces fiches, le code, la documentation et le site restent d'accord.
//
// Champs d'une fiche :
//   tag, classe               balise et classe JavaScript de la card (la classe est dans un des .js du dossier)
//   ordre                     place dans les listes (README, site, Home Assistant) : les plus petits d'abord ;
//                             sans ordre, la card vient après les autres, par ordre alphabétique
//   modules                   facultatif : ordre d'assemblage des .js du dossier (sinon, ordre alphabétique)
//   nom                       nom affiché (« Glass · <nom> » dans Home Assistant)
//   resume                    une ligne, dans la liste « Ajouter une carte » de Home Assistant
//   description               une phrase plus complète, pour la page de la card
//   exemple                   YAML d'exemple (page de la card, site)
//   notes                     facultatif : texte Markdown en plus sur la page de la card
//   images                    captures de la galerie du site, dans docs/images/cards/<fichier>.png :
//                             { fichier, legende, accroche (texte du site), largeur (px de la capture),
//                               config (configuration capturée : complète si elle a un « type », sinon ajoutée à
//                               la première card de ce type du tableau de bord), exemple (YAML du site), etroit }
//   apercu: false             pas d'aperçu dans la liste de Home Assistant
//   raccourci                 nom d'une liste dont un seul élément peut s'écrire directement dans la card (lines)
//   configurateur             facultatif : ({ ent, txt, oui, nb, multi }) => ({ position, init, champs, vers })
//                             réglages proposés par le configurateur du site (voir site/configurateur.js)
//   demo                      facultatif : fausses entités ajoutées à la démo pour cette card,
//                             [[entity_id, état, attributs], …]
import { existsSync, readdirSync } from 'node:fs';

const dossierCards = new URL('./cards/', import.meta.url);

const fiches = [];
for (const nom of readdirSync(dossierCards, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
  const dossier = new URL(`${nom}/`, dossierCards);
  if (!existsSync(new URL('fiche.mjs', dossier))) throw new Error(`src/cards/${nom}/ n'a pas de fiche.mjs (voir src/catalogue.mjs)`);
  const fiche = (await import(new URL('fiche.mjs', dossier))).default;
  const js = readdirSync(dossier).filter((f) => f.endsWith('.js')).sort();
  const modules = fiche.modules || js;
  for (const f of js) if (!modules.includes(f)) throw new Error(`src/cards/${nom}/${f} manque dans « modules » de sa fiche`);
  fiches.push({
    ...fiche,
    dossier: `src/cards/${nom}`,
    modules: modules.map((f) => `cards/${nom}/${f}`),
    test: existsSync(new URL('test.mjs', dossier)) ? `src/cards/${nom}/test.mjs` : null,
  });
}

const rang = (c) => (typeof c.ordre === 'number' ? c.ordre : Infinity);
fiches.sort((a, b) => rang(a) - rang(b) || a.tag.localeCompare(b.tag));

export default fiches;
