// Prépare le site publié (Cloudflare, ou tout hébergeur statique comme GitHub Pages) dans _site/ :
//   /        site vitrine (site/), avec la version courante
//   /demo/   démo autonome (demo/glass-cards-demo.html)
//   /images/ captures du README (docs/images/)
// Aucune dépendance : ne fait que copier des fichiers.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const racine = new URL('../', import.meta.url);
const site = new URL('_site/', racine);
const lire = (p) => readFileSync(new URL(p, racine), 'utf8');

rmSync(site, { recursive: true, force: true });
mkdirSync(new URL('demo/', site), { recursive: true });

const version = lire('src/version.js').match(/VERSION = '([^']+)'/)[1];
// Nombre de cards : celles enregistrées dans la bibliothèque, pour que le site reste juste
const nbCards = [...lire('src/enregistrement.js').matchAll(/^\s*\['glass-[a-z-]+-card'/gm)].length;
cpSync(new URL('site/', racine), site, { recursive: true });
writeFileSync(new URL('index.html', site), lire('site/index.html').replaceAll('{{VERSION}}', version).replaceAll('{{NB_CARDS}}', nbCards));
cpSync(new URL('demo/glass-cards-demo.html', racine), new URL('demo/index.html', site));
cpSync(new URL('docs/images/', racine), new URL('images/', site), {
  recursive: true,
  filter: (src) => !src.endsWith('.txt'),
});
console.log(`_site/ prêt (v${version}, ${nbCards} cards) : vitrine, démo dans /demo/, images`);
