// Assemble les modules de src/ en un seul fichier dist/glass-cards.js, sans dépendance.
// L'ordre des modules est dans scripts/lib/bundle.mjs ; la liste des cards vient de src/catalogue.mjs.
import { mkdirSync, writeFileSync } from 'node:fs';
import { ORDRE, assembler } from './lib/bundle.mjs';

mkdirSync(new URL('../dist/', import.meta.url), { recursive: true });
writeFileSync(new URL('../dist/glass-cards.js', import.meta.url), assembler());
console.log(`dist/glass-cards.js : ${ORDRE.length} modules assemblés`);
