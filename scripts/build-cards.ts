// Bundles the TypeScript modules of src/ into a single file, dist/glasshaus.js, with no dependency (esbuild).
// The entry point is written by scripts/lib/bundle.ts; cards are found in src/cards/<name>/ (src/catalog.ts).
// dist/ is not committed: the release attaches this file, and `npm run build` produces it locally.
import { mkdirSync, writeFileSync } from 'node:fs';
import { bundleAll, bundledModules } from './lib/bundle.ts';

mkdirSync(new URL('../dist/', import.meta.url), { recursive: true });
writeFileSync(new URL('../dist/glasshaus.js', import.meta.url), bundleAll());
console.log(`dist/glasshaus.js: ${bundledModules().length} modules bundled`);
