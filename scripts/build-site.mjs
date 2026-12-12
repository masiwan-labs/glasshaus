// Prépare le site publié (Cloudflare, ou tout hébergeur statique comme GitHub Pages) dans _site/ :
//   /        site vitrine (site/), avec la version courante
//   /demo/   démo autonome (demo/glass-cards-demo.html)
//   /images/ captures du README (docs/images/)
// La galerie et le nombre de cards viennent de src/catalogue.mjs (catalogue.js et {{NB_CARDS}}).
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import catalogue from '../src/catalogue.mjs';
import { imagesVitrine } from './lib/docs.mjs';

const racine = new URL('../', import.meta.url);
const site = new URL('_site/', racine);
const lire = (p) => readFileSync(new URL(p, racine), 'utf8');

rmSync(site, { recursive: true, force: true });
mkdirSync(new URL('demo/', site), { recursive: true });

const version = lire('src/version.js').match(/VERSION = '([^']+)'/)[1];
cpSync(new URL('site/', racine), site, { recursive: true });
writeFileSync(new URL('index.html', site), lire('site/index.html').replaceAll('{{VERSION}}', version).replaceAll('{{NB_CARDS}}', String(catalogue.length)));
const galerie = imagesVitrine().filter((i) => i.vitrine !== false).map((i) => ({
  nom: i.legende, tag: i.card.tag, img: i.fichier, etroit: !!i.etroit, texte: i.accroche || i.card.description, yaml: i.exemple || i.card.exemple,
}));
writeFileSync(new URL('catalogue.js', site), `// Généré par scripts/build-site.mjs depuis src/catalogue.mjs\nwindow.GLASS_CATALOGUE = ${JSON.stringify({ galerie }, null, 1)};\n`);
cpSync(new URL('demo/glass-cards-demo.html', racine), new URL('demo/index.html', site));
cpSync(new URL('docs/images/', racine), new URL('images/', site), {
  recursive: true,
  filter: (src) => !src.endsWith('.txt'),
});
console.log(`_site/ prêt (v${version}) : vitrine (${catalogue.length} cards), démo dans /demo/, images`);
