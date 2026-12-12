// Prépare le site publié (Cloudflare, ou tout hébergeur statique comme GitHub Pages) dans _site/ :
//   /              site vitrine (site/), avec la version courante
//   /cards/<nom>/  une page par card : description, exemple et toutes ses options (depuis sa fiche et son éditeur visuel)
//   /demo/         démo autonome (demo/glass-cards-demo.html)
//   /images/       captures (docs/images/)
// La galerie, la liste des cards, le configurateur et le nombre de cards viennent des fiches (catalogue.js et {{NB_CARDS}}).
// « npm run site » lance d'abord « npm run build » : rien de ce qui est construit ici n'est committé.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import catalogue from '../src/catalogue.mjs';
import { catalogueSite, genererPages } from './lib/docs.mjs';

const racine = new URL('../', import.meta.url);
const site = new URL('_site/', racine);
const lire = (p) => readFileSync(new URL(p, racine), 'utf8');

rmSync(site, { recursive: true, force: true });
mkdirSync(new URL('demo/', site), { recursive: true });

const version = lire('src/version.js').match(/VERSION = '([^']+)'/)[1];
cpSync(new URL('site/', racine), site, { recursive: true, filter: (src) => !src.endsWith('/card.html') });
writeFileSync(new URL('index.html', site), lire('site/index.html').replaceAll('{{VERSION}}', version).replaceAll('{{NB_CARDS}}', String(catalogue.length)));
writeFileSync(new URL('catalogue.js', site), catalogueSite());
const pages = genererPages(lire('site/card.html'), version);
for (const [f, html] of Object.entries(pages)) {
  mkdirSync(new URL('.', new URL(f, site)), { recursive: true });
  writeFileSync(new URL(f, site), html);
}
cpSync(new URL('demo/glass-cards-demo.html', racine), new URL('demo/index.html', site));
cpSync(new URL('docs/images/', racine), new URL('images/', site), {
  recursive: true,
  filter: (src) => !src.endsWith('.txt'),
});
console.log(`_site/ prêt (v${version}) : vitrine et ${Object.keys(pages).length} pages de cards, démo dans /demo/, images`);
