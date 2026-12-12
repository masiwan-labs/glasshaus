// Assemble les modules de src/ en un seul fichier dist/glass-cards.js, sans dépendance.
// Le socle est listé dans scripts/lib/bundle.mjs ; les cards sont trouvées dans src/cards/<nom>/ (src/catalogue.mjs).
// dist/ n'est pas committé : la release joint ce fichier, et « npm run build » le produit en local.
import { mkdirSync, writeFileSync } from 'node:fs';
import { ORDRE, assembler } from './lib/bundle.mjs';

mkdirSync(new URL('../dist/', import.meta.url), { recursive: true });
writeFileSync(new URL('../dist/glass-cards.js', import.meta.url), assembler());
console.log(`dist/glass-cards.js : ${ORDRE.length} modules assemblés`);
