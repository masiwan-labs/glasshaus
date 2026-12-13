// Prepares the published site (Cloudflare, or any static host such as GitHub Pages) in _site/:
//   /              showcase site (site/), with the current version
//   /cards/<name>/ one page per card: description, example and all its options (from its info and visual editor)
//   /demo/         standalone demo (demo/glasshaus-demo.html)
//   /images/       captures (docs/images/)
//   /ha/           files downloaded by Home Assistant's "Install version" button (ha/glasshaus.yaml):
//                  glasshaus.js, glasshaus-themes.yaml, the loader, and version.txt (version + commit)
// The gallery, the card list, the configurator and the card count come from the info files (catalog.js and {{NB_CARDS}}).
// `npm run site` runs `npm run build` first: nothing built here is committed.
import { execSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import catalog from '../src/catalog.ts';
import { siteCatalog, generatePages } from './lib/docs.ts';

const root = new URL('../', import.meta.url);
const site = new URL('_site/', root);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

rmSync(site, { recursive: true, force: true });
mkdirSync(new URL('demo/', site), { recursive: true });

const version = read('src/version.ts').match(/VERSION = '([^']+)'/)[1];
cpSync(new URL('site/', root), site, { recursive: true, filter: (src) => !src.endsWith('/card.html') });
writeFileSync(new URL('index.html', site), read('site/index.html').replaceAll('{{VERSION}}', version).replaceAll('{{NB_CARDS}}', String(catalog.length)));
writeFileSync(new URL('catalog.js', site), siteCatalog());
const pages = generatePages(read('site/card.html'), version);
for (const [f, html] of Object.entries(pages)) {
  mkdirSync(new URL('.', new URL(f, site)), { recursive: true });
  writeFileSync(new URL(f, site), html);
}
cpSync(new URL('demo/glasshaus-demo.html', root), new URL('demo/index.html', site));
cpSync(new URL('docs/images/', root), new URL('images/', site), {
  recursive: true,
  filter: (src) => !src.endsWith('.txt'),
});
// Files for Home Assistant: each PR preview and the main site thus serve their own version.
mkdirSync(new URL('ha/', site), { recursive: true });
cpSync(new URL('dist/glasshaus.js', root), new URL('ha/glasshaus.js', site));
cpSync(new URL('themes/glasshaus-themes.yaml', root), new URL('ha/glasshaus-themes.yaml', site));
cpSync(new URL('ha/glasshaus-loader.js', root), new URL('ha/glasshaus-loader.js', site));
cpSync(new URL('ha/glasshaus.yaml', root), new URL('ha/glasshaus.yaml', site));
let commit = process.env.WORKERS_CI_COMMIT_SHA || process.env.GITHUB_SHA || '';
if (!commit) try { commit = execSync('git rev-parse HEAD', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { /* outside a git repository */ }
writeFileSync(new URL('ha/version.txt', site), `${version}${commit ? `+${commit.trim().slice(0, 7)}` : ''}\n`);
console.log(`_site/ ready (v${version}): showcase and ${Object.keys(pages).length} card pages, demo in /demo/, images`);
