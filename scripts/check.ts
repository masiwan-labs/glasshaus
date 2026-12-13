// Quick checks without a browser: syntax, all modules bundled, version present (after npm run build).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { bundledModules } from './lib/bundle.ts';
import { NOT_CODE } from '../src/catalog.ts';

const root = new URL('../', import.meta.url);
const errors: string[] = [];

execFileSync(process.execPath, ['--check', new URL('dist/glasshaus.js', root).pathname], { stdio: 'inherit' });
// The plain browser scripts too (site, demo, Home Assistant loader): an error there blanks the page without failing the build
for (const dir of ['site/', 'demo/', 'ha/']) {
  for (const f of readdirSync(new URL(dir, root)).filter((x) => x.endsWith('.js'))) {
    try { execFileSync(process.execPath, ['--check', new URL(dir + f, root).pathname], { stdio: 'pipe' }); } catch (e) { errors.push(`${dir}${f}: ${String(e.stderr).split('\n').slice(0, 5).join(' ')}`); }
  }
}

const listAll = (dir: string, pre = ''): string[] => readdirSync(new URL(dir, root)).flatMap((f) =>
  statSync(new URL(dir + f, root)).isDirectory() ? listAll(`${dir}${f}/`, `${pre}${f}/`) : [pre + f]);
// Every .ts file in src/ must end up in glasshaus.js (imported by a card or by the core),
// except the cards' info files and test cases, the catalog and the types (read at build time, or only by TypeScript).
const bundled = new Set(bundledModules());
const outsideBundle = (f: string) => NOT_CODE.includes(f.split('/').pop()!) || ['catalog.ts', 'types.ts'].includes(f);
for (const f of listAll('src/')) {
  if (f.endsWith('.js')) errors.push(`src/${f}: code is written in TypeScript (.ts)`);
  else if (f.endsWith('.ts') && !outsideBundle(f) && !bundled.has(f)) errors.push(`src/${f} is not bundled: import it from the module that uses it`);
}

const dist = readFileSync(new URL('dist/glasshaus.js', root), 'utf8');
const pkg = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));
if (!new RegExp(`VERSION = ["']${pkg.version.replace(/\./g, '\\.')}["']`).test(dist)) errors.push(`The version of dist/glasshaus.js doesn't match package.json (${pkg.version})`);

if (errors.length) { errors.forEach((e) => console.error(`✗ ${e}`)); process.exit(1); }
console.log('✓ Syntax, modules and version checked');
