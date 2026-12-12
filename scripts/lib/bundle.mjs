// Assemblage de dist/glass-cards.js, partagé par scripts/build-cards.mjs et les scripts de documentation.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import catalogue from '../../src/catalogue.mjs';

// L'ordre compte : chaque module utilise ce qui est défini avant lui.
// « catalogue » est la liste des cards, générée depuis src/catalogue.mjs.
export const ORDRE = [
  'version.js',
  'socle/police.js',
  'socle/outils.js',
  'socle/styles.js',
  'socle/base.js',
  'cards/header.js',
  'cards/chips.js',
  'cards/weather.js',
  'cards/media.js',
  'cards/tile.js',
  'cards/room.js',
  'cards/scenes.js',
  'cards/graph.js',
  'cards/nav.js',
  'details/historique.js',
  'details/popup.js',
  'cards/layout.js',
  'cards/alerts.js',
  'cards/transport.js',
  'assistant/generateur.js',
  'assistant/assistant.js',
  'socle/editeur.js',
  'catalogue',
  'enregistrement.js',
];

const ENTETE = `/*!
 * Glass Cards for Home Assistant
 * Bibliothèque de cards "glass" élégantes et minimalistes.
 * Un seul fichier, sans dépendance. Thèmes : Glass Midnight, Glass Frost, Glass Pastel.
 * Fichier généré par scripts/build-cards.mjs depuis src/ : ne pas modifier à la main.
 */
(() => {
`;

/* La liste des cards enregistrées dans Home Assistant, écrite depuis le catalogue */
export const listeCards = () => `  /* ------------------------------------------------------------------ */
  /* Liste des cards : générée depuis src/catalogue.mjs                  */
  /* ------------------------------------------------------------------ */
  const CARDS = [
${catalogue.map((c) => `    [${JSON.stringify(c.tag)}, ${c.classe}, ${JSON.stringify(`Glass · ${c.nom}`)}, ${JSON.stringify(c.resume)}${c.apercu === false ? ', false' : ''}],`).join('\n')}
  ];

`;

const lire = (f) => readFileSync(new URL(`../../src/${f}`, import.meta.url), 'utf8');
const corps = () => ORDRE.map((f, i) => (i === 1 ? '\n' : '') + (f === 'catalogue' ? listeCards() : lire(f))).join('');

/* Le fichier dist/glass-cards.js complet */
export const assembler = () => `${ENTETE}${corps()}})();\n`;

/* Charge les cards dans Node, sans navigateur, pour lire leurs éditeurs visuels (schémas, libellés, valeurs par défaut) */
export const chargerCards = () => {
  const definies = new Map();
  const noeud = () => ({ setAttribute() {}, appendChild() {}, addEventListener() {}, style: {}, classList: { add() {} } });
  const ctx = {
    console: { ...console, info() {} }, setTimeout, clearTimeout, navigator: {}, location: {},
    HTMLElement: class {},
    customElements: { define: (t, c) => definies.set(t, c), get: (t) => definies.get(t) },
    document: { getElementById: () => null, createElement: noeud, head: noeud(), documentElement: noeud(), addEventListener() {} },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(`${ENTETE}${corps()};globalThis.__interne = { EDITORS, LABELS, DEFAULTS, CARDS };\n})();`, ctx);
  return { ...ctx.__interne, definies, customCards: ctx.customCards };
};
