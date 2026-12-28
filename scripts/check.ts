// Quick checks without a browser: syntax, all modules bundled, version present, every text translated (after npm run build).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { bundledModules } from './lib/bundle.ts';
import { NOT_CODE } from '../src/catalog.ts';
import { DICTIONARIES } from '../src/core/i18n.ts';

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
// except the cards' info files and test cases, the catalog and the types (read at build time, or only by TypeScript: types.ts and the .d.ts declarations).
const bundled = new Set(bundledModules());
const outsideBundle = (f: string) => NOT_CODE.includes(f.split('/').pop()!) || ['catalog.ts', 'types.ts'].includes(f) || f.endsWith('.d.ts');
for (const f of listAll('src/')) {
  if (f.endsWith('.js')) errors.push(`src/${f}: code is written in TypeScript (.ts)`);
  else if (f.endsWith('.ts') && !outsideBundle(f) && !bundled.has(f)) errors.push(`src/${f} is not bundled: import it from the module that uses it`);
}

const dist = readFileSync(new URL('dist/glasshaus.js', root), 'utf8');
const pkg = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));
if (!new RegExp(`VERSION = ["']${pkg.version.replace(/\./g, '\\.')}["']`).test(dist)) errors.push(`The version of dist/glasshaus.js doesn't match package.json (${pkg.version})`);

// Every English text of the cards has its version in each language: t('…') and plural(n, '…', '…')
const quoted = String.raw`'((?:[^'\\\n]|\\.)*)'`;
const texts = new Set<string>();
for (const f of listAll('src/').filter((x) => x.endsWith('.ts') && !x.startsWith('core/i18n'))) {
  const code = readFileSync(new URL(`src/${f}`, root), 'utf8');
  for (const m of code.matchAll(new RegExp(String.raw`\bt\(` + quoted, 'g'))) texts.add(m[1].replace(/\\'/g, "'"));
  for (const m of code.matchAll(new RegExp(String.raw`\bplural\([^,]+,\s*` + quoted + String.raw`,\s*` + quoted, 'g'))) { texts.add(m[1]); texts.add(m[2]); }
}
const everywhere = new Set([...texts, ...Object.values(DICTIONARIES).flatMap((d) => Object.keys(d))]);
for (const [lang, words] of Object.entries(DICTIONARIES)) {
  const untranslated = [...everywhere].filter((x) => !(x in words));
  if (untranslated.length) errors.push(`Texts missing from src/core/i18n-${lang}.ts: ${untranslated.map((x) => JSON.stringify(x)).join(', ')}`);
}

// A text written straight into the markup never goes through t(): it would show in one language whatever the choice
const WRITTEN = [/[>}]\s*([A-ZÀ-Ý][a-zà-ÿ]{2,}[^<>${}`;]*)<\//g, /\s(?:aria-label|title|placeholder|alt)="([A-Za-zÀ-ÿ][^"$]*)"/g, /\$\{[^{}`]*\?\s*'([A-ZÀ-Ý][a-zà-ÿ][^']*)'\s*:[^{}`]*\}/g];
for (const f of listAll('src/').filter((x) => x.endsWith('.ts') && !outsideBundle(x) && !x.startsWith('core/i18n'))) {
  const code = readFileSync(new URL(`src/${f}`, root), 'utf8');
  for (const m of WRITTEN.flatMap((r) => [...code.matchAll(r)])) if (m[1].trim() !== 'Glasshaus') errors.push(`src/${f}: "${m[1].trim()}" is written without t(), so it is never translated`);
}

if (errors.length) { errors.forEach((e) => console.error(`✗ ${e}`)); process.exit(1); }
console.log(`✓ Syntax, modules and version checked, ${texts.size} texts translated`);
