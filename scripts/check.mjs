// Vérifications rapides sans navigateur : syntaxe, modules tous assemblés, version présente (après npm run build).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { ORDRE } from './lib/bundle.mjs';

const racine = new URL('../', import.meta.url);
const erreurs = [];

execFileSync(process.execPath, ['--check', new URL('dist/glass-cards.js', racine).pathname], { stdio: 'inherit' });

const lister = (dir, pre = '') => readdirSync(new URL(dir, racine)).flatMap((f) =>
  statSync(new URL(dir + f, racine)).isDirectory() ? lister(`${dir}${f}/`, `${pre}${f}/`) : [pre + f]);
// Les cards (src/cards/<nom>/) sont trouvées toutes seules ; un autre fichier .js de src/ doit être dans le socle (SOCLE ou FIN)
for (const f of lister('src/')) if (f.endsWith('.js') && !ORDRE.includes(f)) erreurs.push(`src/${f} n'est pas assemblé : ajoutez-le au socle (scripts/lib/bundle.mjs) ou mettez-le dans le dossier d'une card`);

const dist = readFileSync(new URL('dist/glass-cards.js', racine), 'utf8');
const pkg = JSON.parse(readFileSync(new URL('package.json', racine), 'utf8'));
if (!dist.includes(`const VERSION = '${pkg.version}';`)) erreurs.push(`La version de dist/glass-cards.js ne correspond pas à package.json (${pkg.version})`);

if (erreurs.length) { erreurs.forEach((e) => console.error(`✗ ${e}`)); process.exit(1); }
console.log('✓ Syntaxe, modules et version vérifiés');
