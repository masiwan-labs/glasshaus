// Assemble les modules de src/ en un seul fichier dist/glass-cards.js, sans dépendance.
// L'ordre compte : chaque module utilise ce qui est défini avant lui.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const ORDRE = [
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

const lire = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const corps = ORDRE.map((f, i) => (i === 1 ? '\n' : '') + lire(f)).join('');
mkdirSync(new URL('../dist/', import.meta.url), { recursive: true });
writeFileSync(new URL('../dist/glass-cards.js', import.meta.url), `${ENTETE}${corps}})();\n`);
console.log(`dist/glass-cards.js : ${ORDRE.length} modules assemblés`);
