// Vérifie que la documentation, le site et le code disent la même chose, sans navigateur (quelques secondes).
// Source de vérité : la fiche de chaque card (src/cards/<nom>/fiche.ts) et son éditeur visuel (ses options).
//   1. chaque card du code a sa fiche, et inversement ; chacune a son éditeur visuel ;
//   2. les captures citées existent, et aucune capture n'est orpheline ;
//   3. les exemples YAML n'utilisent que des options qui existent ;
//   4. le configurateur du site ne propose que des options qui existent ;
//   5. les liens des fiches mènent quelque part ;
//   6. aucun texte ne parle d'une card qui n'existe pas, et les nombres de cards et de vues sont justes ;
//   7. les liens vers des fichiers du dépôt ne sont pas cassés, et ne visent pas un fichier généré (absent de GitHub) ;
//   8. la galerie des cards du README a une case par card (lien vers sa page du site), avec sa capture si elle en a une.
// Rien ici ne dépend de fichiers générés : pas besoin de « npm run build » avant.
// Lancer : npm run coherence (fait aussi partie de npm test).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, normalize, relative } from 'node:path';
import vm from 'node:vm';
import yaml from 'js-yaml';
import catalogue from '../src/catalogue.ts';
import { chargerCards } from './lib/bundle.ts';
import { catalogueSite, liensNotes, nomsOptions, resumeDashboard, slugDe } from './lib/docs.ts';

const racine = new URL('../', import.meta.url).pathname;
const lire = (p) => readFileSync(join(racine, p), 'utf8');
const existe = (p) => existsSync(join(racine, p));
const erreurs: string[] = [];
const erreur = (quoi, comment) => erreurs.push(`${quoi} : ${comment}`);
const lister = (dir: string, test: (p: string) => boolean = () => true): string[] => (existe(dir) ? readdirSync(join(racine, dir)).flatMap((f) => {
  const p = `${dir}/${f}`;
  return statSync(join(racine, p)).isDirectory() ? lister(p, test) : test(p) ? [p] : [];
}) : []);

/* Fichiers générés (ignorés par git) : ils n'existent pas sur GitHub */
const genere = (p) => { try { execFileSync('git', ['check-ignore', '-q', p], { cwd: racine, stdio: 'ignore' }); return true; } catch { return false; } };

const tags = new Set(catalogue.map((c) => c.tag));
const { definies } = chargerCards();
const INTERNES = new Set(['glass-popup', 'glass-card-editor']); // éléments internes, pas des cards

const fiche = (c) => `${c.dossier}/fiche.ts`;

/* 1. Les fiches et le code */
const vus = new Set();
for (const c of catalogue) {
  const q = `${fiche(c)} › ${c.tag || '?'}`;
  if (!/^glass-[a-z0-9-]+-card$/.test(c.tag || '')) erreur(q, 'balise invalide (glass-…-card)');
  else if (c.tag !== `glass-${c.dossier.split('/').pop()}-card`) erreur(q, `le dossier doit s'appeler src/cards/${c.tag.replace(/^glass-|-card$/g, '')}/`);
  if (vus.has(c.tag)) erreur(q, 'card présente deux fois');
  vus.add(c.tag);
  for (const k of ['classe', 'nom', 'resume', 'description', 'exemple']) if (!c[k]) erreur(q, `champ « ${k} » manquant`);
  if (c.ordre !== undefined && typeof c.ordre !== 'number') erreur(q, '« ordre » doit être un nombre');
  if (!c.modules.length) erreur(q, `aucun fichier .ts dans ${c.dossier}/`);
  if (c.classe && !c.modules.some((m) => existe(`src/${m}`) && new RegExp(`^export class ${c.classe}\\b`, 'm').test(lire(`src/${m}`)))) erreur(q, `« export class ${c.classe} » n'est dans aucun fichier .ts de ${c.dossier}/`);
  const cls = definies.get(c.tag);
  if (!cls) erreur(q, "la card n'est pas enregistrée dans glass-cards.js");
  else if (!cls.getConfigElement) erreur(q, "pas d'éditeur visuel (EDITORS dans src/socle/editeur.ts, ou « static get editeur » dans la card)");
  for (const e of c.demo || []) if (!Array.isArray(e) || !/^[a-z_]+\.[a-z0-9_]+$/.test(e[0] || '') || typeof e[1] !== 'string') erreur(q, `entité de démo invalide : ${JSON.stringify(e)} (attendu : ['domaine.nom', 'état', { attributs }])`);
}
for (const tag of definies.keys()) if (!INTERNES.has(tag) && !tags.has(tag)) erreur(tag, "enregistrée dans le code mais sans fiche (src/cards/<nom>/fiche.ts)");

/* 2. Captures de la galerie */
const images = new Set();
for (const c of catalogue) {
  for (const i of c.images || []) {
    images.add(`${i.fichier}.png`);
    if (!existe(`docs/images/cards/${i.fichier}.png`)) erreur(`${fiche(c)}`, `capture docs/images/cards/${i.fichier}.png introuvable (npm run images)`);
    if (i.exemple) verifierYaml(c.tag, i.exemple, `capture ${i.fichier}`);
  }
}
for (const f of lister('docs/images/cards', (p) => p.endsWith('.png'))) {
  if (!images.has(f.split('/').pop())) erreur(f, "capture orpheline : aucune card du catalogue ne l'utilise (à supprimer, ou à citer dans la fiche d'une card)");
}

/* 3. Exemples YAML : seulement des options connues de l'éditeur visuel */
function verifierYaml(tag, texte, ou) {
  const q = `${fiche(catalogue.find((c) => c.tag === tag))} (${ou})`;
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
  const ctx: { window: Record<string, any> } = { window: {} };
  vm.createContext(ctx);
  try {
    vm.runInContext(catalogueSite(), ctx);
    vm.runInContext(lire('site/configurateur.js'), ctx);
  } catch (e) { erreur('configurateur du site', `ne se charge pas : ${e.message}`); }
  for (const conf of ctx.window.GLASS_CONFIGURATEUR || []) {
    const q = `${fiche(catalogue.find((c) => c.tag === conf.type))} › configurateur`;
    if (!Array.isArray(conf.champs)) { erreur(q, '« champs » doit être une liste'); continue; }
    const { noms } = nomsOptions(conf.type);
    const cles = conf.vers ? Object.keys(conf.vers(structuredClone(conf.init))) : [...conf.champs.map((f) => f.n), ...Object.keys(conf.init)];
    for (const k of new Set(cles)) if (!noms.has(k)) erreur(q, `option « ${k} » inconnue de l'éditeur visuel`);
  }
}

/* 5. Liens des fiches (notes) : « /… » pour une page du site, sinon un fichier du dépôt */
const PAGES_SITE = /^\/(demo\/|cards\/|$|#)/;
for (const c of catalogue) {
  for (const cible of liensNotes(c.notes)) {
    if (/^(https?:|mailto:|#)/.test(cible)) continue;
    if (cible.startsWith('/')) { if (!PAGES_SITE.test(cible)) erreur(fiche(c), `lien ${cible} : page du site inconnue`); continue; }
    if (!existe(cible.split('#')[0])) erreur(fiche(c), `lien cassé vers ${cible} (chemin depuis la racine du dépôt)`);
  }
}

/* 6. Les textes : cards citées et nombres */
const TEXTES = [
  'README.md', 'CONTRIBUTING.md', '.github/pull_request_template.md',
  ...lister('docs', (p) => p.endsWith('.md')), ...lister('.github/ISSUE_TEMPLATE'),
  ...lister('site', (p) => /\.(html|js)$/.test(p)), 'dashboard/dashboard.ts',
  ...lister('demo', (p) => p.endsWith('.js') && !genere(p)),
  ...lister('src/cards', (p) => p.endsWith('.ts')),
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

/* 8. La galerie des cards du README : une case par card, avec sa capture si sa fiche en déclare une */
{
  const readme = lire('README.md');
  const liees = new Set([...readme.matchAll(/workers\.dev\/cards\/([a-z0-9-]+)\//g)].map((m) => m[1]));
  const imgs = new Set([...readme.matchAll(/docs\/images\/cards\/([a-z0-9-]+)\.png/g)].map((m) => m[1]));
  const slugs = new Set(catalogue.map((c) => slugDe(c.tag)));
  for (const c of catalogue) {
    const slug = slugDe(c.tag);
    if (!liees.has(slug)) erreur('README.md', `la galerie des cards n'a pas « ${c.nom} » : ajoutez sa case, avec un lien vers …/cards/${slug}/`);
    else if ((c.images || []).length && !(c.images || []).some((i) => imgs.has(i.fichier))) {
      erreur('README.md', `galerie : ajoutez la capture de « ${c.nom} » dans sa case (docs/images/cards/${c.images[0].fichier}.png)`);
    }
  }
  for (const s of liees) if (!slugs.has(s)) erreur('README.md', `la galerie parle de la card « ${s} », qui n'existe pas`);
}

/* 7. Liens vers des fichiers du dépôt */
const ancres = (f) => new Set([...lire(f).matchAll(/^#+ (.+)$/gm)].map((m) => m[1].trim().toLowerCase()
  .replace(/[`*_]/g, '').replace(/[^\p{L}\p{N} -]/gu, '').replace(/ /g, '-')));
const verifierLien = (f, cible) => {
  const [chemin, ancre] = cible.split('#');
  const p = chemin ? normalize(join(dirname(f), chemin.split('?')[0])) : f;
  if (p.startsWith('..')) return; // pages GitHub (../../releases, ../../issues…)
  if (!existe(p)) { erreur(f, `lien cassé vers ${cible}`); return; }
  if (genere(p)) { erreur(f, `lien vers ${cible} : fichier généré, absent de GitHub (pointer vers la release ou le site)`); return; }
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
  for (const m of lire(f).matchAll(DEPOT)) if (!existe(m[1]) || genere(m[1])) erreur(f, `lien cassé vers ${m[1]} sur GitHub`);
}

if (erreurs.length) {
  console.error(`✗ Documentation et code ne sont pas d'accord (${erreurs.length}) :`);
  erreurs.forEach((e) => console.error(`  - ${e}`));
  console.error('Source de vérité : les fiches src/cards/<nom>/fiche.ts et les éditeurs visuels. Après correction : npm run coherence');
  process.exit(1);
}
console.log(`✓ Cohérence : ${catalogue.length} cards, leurs fiches, éditeurs, exemples, captures, configurateur et liens d'accord`);
