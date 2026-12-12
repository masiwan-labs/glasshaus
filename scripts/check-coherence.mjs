// Vérifie que la documentation, le site et le code disent la même chose, sans navigateur (quelques secondes).
// Source de vérité : src/catalogue.mjs (la liste des cards) et l'éditeur visuel de chaque card (ses options).
//   1. chaque card du code est au catalogue, et inversement ; chacune a son éditeur visuel ;
//   2. les captures citées existent, et aucune capture n'est orpheline ;
//   3. les exemples YAML n'utilisent que des options qui existent ;
//   4. le configurateur du site ne propose que des options qui existent ;
//   5. README et docs/cards/ sont à jour (sinon : npm run build) ;
//   6. aucun texte ne parle d'une card qui n'existe pas, et les nombres de cards et de vues sont justes ;
//   7. les liens vers des fichiers du dépôt ne sont pas cassés.
// Lancer : npm run coherence (fait aussi partie de npm test).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, normalize, relative } from 'node:path';
import vm from 'node:vm';
import yaml from 'js-yaml';
import catalogue from '../src/catalogue.mjs';
import { chargerCards } from './lib/bundle.mjs';
import { genererDocs, nomsOptions, pageDe, resumeDashboard } from './lib/docs.mjs';

const racine = new URL('../', import.meta.url).pathname;
const lire = (p) => readFileSync(join(racine, p), 'utf8');
const existe = (p) => existsSync(join(racine, p));
const erreurs = [];
const erreur = (quoi, comment) => erreurs.push(`${quoi} : ${comment}`);
const lister = (dir, test = () => true) => (existe(dir) ? readdirSync(join(racine, dir)).flatMap((f) => {
  const p = `${dir}/${f}`;
  return statSync(join(racine, p)).isDirectory() ? lister(p, test) : test(p) ? [p] : [];
}) : []);

const tags = new Set(catalogue.map((c) => c.tag));
const { definies } = chargerCards();
const INTERNES = new Set(['glass-popup', 'glass-card-editor']); // éléments internes, pas des cards

/* 1. Le catalogue et le code */
const vus = new Set();
for (const c of catalogue) {
  const q = `src/catalogue.mjs › ${c.tag || '?'}`;
  if (!/^glass-[a-z0-9-]+-card$/.test(c.tag || '')) erreur(q, 'balise invalide (glass-…-card)');
  if (vus.has(c.tag)) erreur(q, 'card présente deux fois');
  vus.add(c.tag);
  for (const k of ['classe', 'source', 'nom', 'resume', 'description', 'exemple']) if (!c[k]) erreur(q, `champ « ${k} » manquant`);
  if (c.source && !existe(c.source)) erreur(q, `le fichier ${c.source} n'existe pas`);
  else if (c.source && !new RegExp(`class ${c.classe} `).test(lire(c.source))) erreur(q, `la classe ${c.classe} n'est pas dans ${c.source}`);
  const cls = definies.get(c.tag);
  if (!cls) erreur(q, "la card n'est pas enregistrée dans dist/glass-cards.js");
  else if (!cls.getConfigElement) erreur(q, "pas d'éditeur visuel (EDITORS dans src/socle/editeur.js, ou « static get editeur » dans la card)");
}
for (const tag of definies.keys()) if (!INTERNES.has(tag) && !tags.has(tag)) erreur(tag, 'enregistrée dans le code mais absente de src/catalogue.mjs');
const sources = new Set(catalogue.map((c) => c.source));
for (const f of lister('src/cards', (p) => p.endsWith('.js'))) if (!sources.has(f)) erreur(f, 'aucune card du catalogue ne vient de ce fichier');

/* 2. Captures de la galerie */
const images = new Set();
for (const c of catalogue) {
  for (const i of c.images || []) {
    images.add(`${i.fichier}.png`);
    if (!existe(`docs/images/cards/${i.fichier}.png`)) erreur(`src/catalogue.mjs › ${c.tag}`, `capture docs/images/cards/${i.fichier}.png introuvable (npm run images)`);
    if (i.exemple) verifierYaml(c.tag, i.exemple, `capture ${i.fichier}`);
  }
}
for (const f of lister('docs/images/cards', (p) => p.endsWith('.png'))) {
  if (!images.has(f.split('/').pop())) erreur(f, "capture orpheline : aucune card du catalogue ne l'utilise (à supprimer, ou à citer dans src/catalogue.mjs)");
}

/* 3. Exemples YAML : seulement des options connues de l'éditeur visuel */
function verifierYaml(tag, texte, ou) {
  const q = `src/catalogue.mjs › ${tag} (${ou})`;
  let cfg;
  try { cfg = yaml.load(texte); } catch (e) { erreur(q, `YAML invalide : ${e.message.split('\n')[0]}`); return; }
  if (!cfg || cfg.type !== `custom:${tag}`) erreur(q, `le type doit être custom:${tag}`);
  const { noms, listes } = nomsOptions(tag);
  for (const [k, v] of Object.entries(cfg || {})) {
    if (!noms.has(k)) { erreur(q, `option « ${k} » inconnue de l'éditeur visuel`); continue; }
    if (listes[k] && v && typeof v === 'object') {
      for (const el of [].concat(Array.isArray(v) ? v : [v])) {
        if (el && typeof el === 'object') for (const s of Object.keys(el)) if (!listes[k].has(s) && !(k === 'alerts' && s === 'action')) erreur(q, `option « ${k}.${s} » inconnue de l'éditeur visuel`);
      }
    }
  }
}
for (const c of catalogue) if (c.exemple) verifierYaml(c.tag, c.exemple, 'exemple');

/* 4. Configurateur du site */
{
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(lire('site/configurateur.js'), ctx);
  for (const conf of ctx.window.GLASS_CONFIGURATEUR || []) {
    const q = `site/configurateur.js › ${conf.type}`;
    if (!tags.has(conf.type)) { erreur(q, "cette card n'existe pas"); continue; }
    const { noms } = nomsOptions(conf.type);
    const cles = conf.vers ? Object.keys(conf.vers(structuredClone(conf.init))) : [...conf.champs.map((f) => f.n), ...Object.keys(conf.init)];
    for (const k of new Set(cles)) if (!noms.has(k)) erreur(q, `option « ${k} » inconnue de l'éditeur visuel`);
  }
}

/* 5. Documentation générée à jour */
const docs = genererDocs();
for (const [f, contenu] of Object.entries(docs)) {
  if (!existe(f) || lire(f) !== contenu) erreur(f, "pas à jour avec src/catalogue.mjs : lancez « npm run build » et committez");
}
for (const f of lister('docs/cards', (p) => p.endsWith('.md'))) if (!docs[f]) erreur(f, 'page d’une card absente du catalogue (npm run build la supprime)');

/* 6. Les textes : cards citées et nombres */
const TEXTES = [
  'README.md', 'CONTRIBUTING.md', '.github/pull_request_template.md',
  ...lister('docs', (p) => p.endsWith('.md')), ...lister('.github/ISSUE_TEMPLATE'),
  ...lister('site', (p) => /\.(html|js)$/.test(p)), 'dashboard/dashboard.mjs',
  ...lister('demo', (p) => p.endsWith('.js') && !['demo/dashboard.js', 'demo/icons.js', 'demo/themes.js'].includes(p)),
  ...lister('test', (p) => p.endsWith('.mjs')),
];
const dash = resumeDashboard();
for (const f of TEXTES) {
  const texte = lire(f);
  for (const m of new Set(texte.match(/glass-[a-z0-9-]+-card/g) || [])) {
    if (!tags.has(m) && !INTERNES.has(m)) erreur(f, `parle de ${m}, qui n'existe pas`);
  }
  if (!f.endsWith('.md') && !f.endsWith('.html')) continue;
  for (const m of texte.matchAll(/\b(\d+) vues\b/g)) if (Number(m[1]) !== dash.vues) erreur(f, `« ${m[0]} » : le tableau de bord a ${dash.vues} vues`);
  for (const m of texte.matchAll(/\b(\d+) cards\b/g)) {
    if (![catalogue.length, dash.cards].includes(Number(m[1]))) erreur(f, `« ${m[0]} » : il y a ${catalogue.length} cards (et ${dash.cards} dans le tableau de bord)`);
  }
}

/* 7. Liens vers des fichiers du dépôt */
const ancres = (f) => new Set([...lire(f).matchAll(/^#+ (.+)$/gm)].map((m) => m[1].trim().toLowerCase()
  .replace(/[`*_]/g, '').replace(/[^\p{L}\p{N} -]/gu, '').replace(/ /g, '-')));
const verifierLien = (f, cible) => {
  const [chemin, ancre] = cible.split('#');
  const p = chemin ? normalize(join(dirname(f), chemin.split('?')[0])) : f;
  if (p.startsWith('..')) return; // pages GitHub (../../releases, ../../issues…)
  if (!existe(p)) { erreur(f, `lien cassé vers ${cible}`); return; }
  if (ancre && p.endsWith('.md') && !ancres(p).has(decodeURIComponent(ancre))) erreur(f, `lien vers ${cible} : la section #${ancre} n'existe pas`);
};
for (const f of [...lister('docs', (p) => p.endsWith('.md')), 'README.md', 'CONTRIBUTING.md', '.github/pull_request_template.md']) {
  const texte = lire(f).replace(/```[\s\S]*?```/g, '');
  for (const m of texte.matchAll(/\]\(([^)\s]+)\)|\bsrc="([^"]+)"|\bhref="([^"]+)"/g)) {
    const cible = m[1] || m[2] || m[3];
    if (/^(https?:|mailto:)/.test(cible)) continue;
    verifierLien(f, cible);
  }
}
const DEPOT = /https:\/\/github\.com\/masiwanaitahmed-glitch\/ha-glass-cards\/(?:blob|tree)\/main\/([^\s"')#?]+)/g;
for (const f of TEXTES) {
  for (const m of lire(f).matchAll(DEPOT)) if (!existe(m[1])) erreur(f, `lien cassé vers ${m[1]} sur GitHub`);
}

if (erreurs.length) {
  console.error(`✗ Documentation et code ne sont pas d'accord (${erreurs.length}) :`);
  erreurs.forEach((e) => console.error(`  - ${e}`));
  console.error('Source de vérité : src/catalogue.mjs et les éditeurs visuels. Après correction : npm run build && npm run coherence');
  process.exit(1);
}
console.log(`✓ Cohérence : ${catalogue.length} cards, leurs éditeurs, exemples, captures, configurateur, README, docs/cards et liens d'accord`);
