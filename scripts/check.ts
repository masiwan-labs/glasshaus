// Vérifications rapides sans navigateur : syntaxe, modules tous assemblés, version présente (après npm run build).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { modulesAssembles } from './lib/bundle.ts';
import { HORS_CODE } from '../src/catalogue.ts';

const racine = new URL('../', import.meta.url);
const erreurs: string[] = [];

execFileSync(process.execPath, ['--check', new URL('dist/glass-cards.js', racine).pathname], { stdio: 'inherit' });

const lister = (dir: string, pre = ''): string[] => readdirSync(new URL(dir, racine)).flatMap((f) =>
  statSync(new URL(dir + f, racine)).isDirectory() ? lister(`${dir}${f}/`, `${pre}${f}/`) : [pre + f]);
// Chaque fichier .ts de src/ doit finir dans glass-cards.js (importé par une card ou par le socle),
// sauf les fiches et cas de test des cards, le catalogue et les types (lus au build, ou seulement par TypeScript).
const assembles = new Set(modulesAssembles());
const horsBundle = (f: string) => HORS_CODE.includes(f.split('/').pop()!) || ['catalogue.ts', 'types.ts'].includes(f);
for (const f of lister('src/')) {
  if (f.endsWith('.js')) erreurs.push(`src/${f} : le code s'écrit en TypeScript (.ts)`);
  else if (f.endsWith('.ts') && !horsBundle(f) && !assembles.has(f)) erreurs.push(`src/${f} n'est pas assemblé : importez-le depuis le module qui s'en sert`);
}

const dist = readFileSync(new URL('dist/glass-cards.js', racine), 'utf8');
const pkg = JSON.parse(readFileSync(new URL('package.json', racine), 'utf8'));
if (!new RegExp(`VERSION = ["']${pkg.version.replace(/\./g, '\\.')}["']`).test(dist)) erreurs.push(`La version de dist/glass-cards.js ne correspond pas à package.json (${pkg.version})`);

if (erreurs.length) { erreurs.forEach((e) => console.error(`✗ ${e}`)); process.exit(1); }
console.log('✓ Syntaxe, modules et version vérifiés');
