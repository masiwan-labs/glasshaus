// Prepares the published site (Cloudflare, or any static host such as GitHub Pages) in _site/:
//   /              showcase site (site/), with the current version
//   /cards/<name>/ one page per card: description, example and all its options (from its info and visual editor)
//   /fr/           the same site in French (site/fr/index.html, fr/catalog.js, fr/cards/<name>/)
//   /demo/         standalone demo (demo/glasshaus-demo.html)
//   /images/       captures (docs/images/)
//   /fonts/        the Manrope font (from @fontsource-variable/manrope, no Google Fonts)
//   /ha/           files downloaded by Home Assistant's "Install version" button (ha/glasshaus.yaml):
//                  glasshaus.zip (the integration), and version.txt (version + commit); glasshaus.js and the themes too
// The gallery, the card list, the configurator and the card count come from the info files (catalog.js and {{NB_CARDS}}).
// `npm run site` runs `npm run build` first: nothing built here is committed.
import { execSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import catalog from '../src/catalog.ts';
import { siteCatalog, generatePages } from './lib/docs.ts';
import { createRequire } from 'node:module';
import { MANROPE_FILES, manropeCss } from '../src/core/font-face.ts';

const require = createRequire(import.meta.url);

const root = new URL('../', import.meta.url);
const site = new URL('_site/', root);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

rmSync(site, { recursive: true, force: true });
mkdirSync(new URL('demo/', site), { recursive: true });

const version = read('src/version.ts').match(/VERSION = '([^']+)'/)[1];
// Weight of the card file as downloaded (gzip), shown in the "Light and self-contained" panel
const sizeKb = String(Math.round(gzipSync(readFileSync(new URL('dist/glasshaus.js', root))).length / 1024));
// Shared files (style, scripts, icons) at the root; the pages and their catalog.js are written per language below
cpSync(new URL('site/', root), site, { recursive: true, filter: (src) => !src.endsWith('.html') && !src.includes('/site/fr') });
for (const [dir, lang] of [['', 'en'], ['fr/', 'fr']] as const) {
  mkdirSync(new URL(dir || '.', site), { recursive: true });
  writeFileSync(new URL(`${dir}index.html`, site), read(`site/${dir}index.html`).replaceAll('{{VERSION}}', version).replaceAll('{{NB_CARDS}}', String(catalog.length)).replaceAll('{{SIZE_KB}}', sizeKb));
  writeFileSync(new URL(`${dir}catalog.js`, site), siteCatalog(lang));
}
const pages = generatePages({ en: read('site/card.html'), fr: read('site/fr/card.html') }, version);
for (const [f, html] of Object.entries(pages)) {
  mkdirSync(new URL('.', new URL(f, site)), { recursive: true });
  writeFileSync(new URL(f, site), html);
}
cpSync(new URL('demo/glasshaus-demo.html', root), new URL('demo/index.html', site));
// The logo (tab icon, menu) and the picture of shared links (og:image) from their single source
cpSync(new URL('docs/brand/', root), new URL('brand/', site), { recursive: true, filter: (src) => !src.endsWith('.txt') });
cpSync(new URL('docs/images/', root), new URL('images/', site), {
  recursive: true,
  filter: (src) => !src.endsWith('.txt'),
});
// The Manrope font, served by the site itself (no Google Fonts): same @font-face rules as the cards
mkdirSync(new URL('fonts/', site), { recursive: true });
for (const f of Object.values(MANROPE_FILES)) cpSync(require.resolve(`@fontsource-variable/manrope/files/${f}`), new URL(`fonts/${f}`, site));
writeFileSync(new URL('fonts/manrope.css', site), `${manropeCss({ latin: MANROPE_FILES.latin, latinExt: MANROPE_FILES.latinExt })}\n`);
// Files for Home Assistant: each PR preview and the main site thus serve their own version.
mkdirSync(new URL('ha/', site), { recursive: true });
cpSync(new URL('dist/glasshaus.js', root), new URL('ha/glasshaus.js', site));
cpSync(new URL('themes/glasshaus-themes.yaml', root), new URL('ha/glasshaus-themes.yaml', site));
cpSync(new URL('dist/glasshaus.zip', root), new URL('ha/glasshaus.zip', site));
cpSync(new URL('ha/glasshaus.yaml', root), new URL('ha/glasshaus.yaml', site));
let commit = process.env.WORKERS_CI_COMMIT_SHA || process.env.GITHUB_SHA || '';
if (!commit) try { commit = execSync('git rev-parse HEAD', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { /* outside a git repository */ }
writeFileSync(new URL('ha/version.txt', site), `${version}${commit ? `+${commit.trim().slice(0, 7)}` : ''}\n`);
console.log(`_site/ ready (v${version}): showcase in English and French (/fr/), ${Object.keys(pages).length} card pages, demo in /demo/, images`);
