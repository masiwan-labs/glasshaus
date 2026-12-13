// Assemble les modules TypeScript de src/ en un seul fichier dist/glasshaus.js, sans dépendance (esbuild).
// Le point d'entrée est écrit par scripts/lib/bundle.ts ; les cards sont trouvées dans src/cards/<nom>/ (src/catalogue.ts).
// dist/ n'est pas committé : la release joint ce fichier, et « npm run build » le produit en local.
import { mkdirSync, writeFileSync } from 'node:fs';
import { assembler, modulesAssembles } from './lib/bundle.ts';

mkdirSync(new URL('../dist/', import.meta.url), { recursive: true });
writeFileSync(new URL('../dist/glasshaus.js', import.meta.url), assembler());
console.log(`dist/glasshaus.js : ${modulesAssembles().length} modules assemblés`);
