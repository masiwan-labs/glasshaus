// Régénère la documentation depuis src/catalogue.mjs et les éditeurs visuels des cards :
// les blocs « généré » du README et docs/cards/<card>.md (une page par card, les autres sont supprimées).
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { genererDocs } from './lib/docs.mjs';

const racine = new URL('../', import.meta.url);
const docs = genererDocs();
mkdirSync(new URL('docs/cards/', racine), { recursive: true });
for (const f of readdirSync(new URL('docs/cards/', racine))) {
  if (!docs[`docs/cards/${f}`]) { rmSync(new URL(`docs/cards/${f}`, racine)); console.log(`  supprimé docs/cards/${f} (card absente du catalogue)`); }
}
let n = 0;
for (const [f, contenu] of Object.entries(docs)) {
  const u = new URL(f, racine);
  if (existsSync(u) && readFileSync(u, 'utf8') === contenu) continue;
  writeFileSync(u, contenu);
  n += 1;
}
console.log(`Documentation : README et ${Object.keys(docs).length - 1} pages de cards (${n} mise(s) à jour)`);
