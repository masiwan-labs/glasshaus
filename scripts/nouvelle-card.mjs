// Crée une nouvelle card d'un coup : le module, son éditeur visuel, son test, sa fiche au catalogue
// (src/catalogue.mjs, d'où sont générés README, docs/cards et site), sa place dans la démo et le configurateur du site,
// puis reconstruit dist/ et la documentation.
//
//   npm run nouvelle-card                                    (pose les questions)
//   npm run nouvelle-card -- personnes --nom "Personnes" --description "Qui est à la maison" --domaine person
//   npm run nouvelle-card -- personnes --essai               (montre ce qui serait fait, sans rien écrire)
//   npm run nouvelle-card -- --retirer personnes             (défait tout ce que la commande a fait)
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createInterface } from 'node:readline/promises';

const racine = new URL('../', import.meta.url);
const chemin = (p) => new URL(p, racine);
const lire = (p) => readFileSync(chemin(p), 'utf8');

/* ---------- Arguments ---------- */
const args = process.argv.slice(2);
const opt = {};
const libres = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--essai' || a === '--sans-build') opt[a.slice(2)] = true;
  else if (a.startsWith('--')) opt[a.slice(2)] = args[++i];
  else libres.push(a);
}
if (args.includes('--aide') || args.includes('-h')) {
  console.log(lire('scripts/nouvelle-card.mjs').split('\n').slice(0, 7).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
  process.exit(0);
}

const arreter = (msg) => { console.error(`✗ ${msg}`); process.exit(1); };
const versSlug = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
  .replace(/^(custom:)?glass-/, '').replace(/-card$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const q = (s) => `'${String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
const pascal = (slug) => slug.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join('');

/* ---------- Les endroits modifiés : chaque ajout tient sur une ligne qui contient la balise ---------- */
const INSERTIONS = [
  { fichier: 'scripts/lib/bundle.mjs', avant: /^ *'socle\/editeur\.js',$/m, ligne: (c) => `  'cards/${c.slug}.js',`, marque: (c) => `'cards/${c.slug}.js'` },
  { fichier: 'src/catalogue.mjs', avant: /^\];\s*$/m, ligne: (c) => `  { tag: '${c.tag}', classe: '${c.classe}', source: 'src/cards/${c.slug}.js', nom: ${q(c.nom)}, resume: ${q(c.description)}, description: ${q(c.description)}, exemple: ${q(`type: custom:${c.tag}\nentity: ${c.entite}`).replace(/\n/g, '\\n')}, images: [] },` },
  { fichier: 'site/configurateur.js', apres: /window\.GLASS_CONFIGURATEUR = \[[\s\S]*?\n(?=\s*\];)/, ligne: (c) => `    { type: '${c.tag}', nom: ${q(c.nom)}, init: { entity: '${c.entite}' }, champs: [ent('entity', 'Entité', ['${c.domaine}'], { plein: true }), txt('name', 'Nom'), txt('icon', 'Icône', { ph: 'mdi:star' })] },` },
];
const FICHIERS = (c) => [
  [`src/cards/${c.slug}.js`, 'scripts/gabarit/card.js'],
  [`test/cards/${c.slug}.mjs`, 'scripts/gabarit/test.mjs'],
];
const DEMO = 'demo/demo.js';
const marqueDemo = (c) => `// nouvelle-card: ${c.tag}`;

const construire = () => {
  console.log('\nReconstruction (npm run build)…');
  for (const s of ['build-cards', 'build-themes', 'build-dashboard', 'build-demo', 'build-docs']) {
    execFileSync(process.execPath, [new URL(`${s}.mjs`, import.meta.url).pathname], { stdio: 'inherit', cwd: racine });
  }
};

/* ---------- Retirer une card créée par cette commande ---------- */
if (opt.retirer) {
  const slug = versSlug(opt.retirer);
  const c = { slug, tag: `glass-${slug}-card` };
  if (!existsSync(chemin(`src/cards/${slug}.js`))) arreter(`src/cards/${slug}.js n'existe pas`);
  for (const [dest] of FICHIERS(c)) if (existsSync(chemin(dest))) { rmSync(chemin(dest)); console.log(`  supprimé  ${dest}`); }
  for (const f of [...INSERTIONS.map((x) => x.fichier), DEMO]) {
    const avant = lire(f);
    const ins = INSERTIONS.find((x) => x.fichier === f);
    const marque = ins && ins.marque ? ins.marque(c) : f === DEMO ? marqueDemo(c) : c.tag;
    const apres = avant.split('\n').filter((l) => !l.includes(marque)).join('\n');
    if (apres !== avant) { writeFileSync(chemin(f), apres); console.log(`  nettoyé   ${f}`); }
  }
  if (!opt['sans-build']) construire();
  console.log(`\n✓ ${c.tag} retirée.`);
  process.exit(0);
}

/* ---------- Questions (si on lance la commande sans arguments) ---------- */
const rl = process.stdin.isTTY ? createInterface({ input: process.stdin, output: process.stdout }) : null;
const demander = async (question, defaut) => {
  if (!rl) return defaut;
  const r = (await rl.question(`${question}${defaut ? ` (${defaut})` : ''} : `)).trim();
  return r || defaut;
};

const slug = versSlug(libres[0] || await demander('Nom technique de la card, en minuscules (ex. personnes, poubelles)'));
if (!slug) arreter('Donnez un nom : npm run nouvelle-card -- personnes');
if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(slug)) arreter(`« ${slug} » : lettres, chiffres et tirets seulement, en commençant par une lettre`);
const tag = `glass-${slug}-card`;
if (existsSync(chemin(`src/cards/${slug}.js`)) || lire('src/enregistrement.js').includes(`'${tag}'`)) arreter(`${tag} existe déjà`);

const nomDefaut = slug.split('-').join(' ').replace(/^./, (x) => x.toUpperCase());
const nom = opt.nom || await demander('Nom affiché (« Glass · … »)', nomDefaut);
const description = opt.description || await demander('Description en une phrase', 'À décrire');
const domaine = versSlug(opt.domaine || await demander("Type d'entité principal (light, sensor, person, switch…)", 'light')).replace(/-/g, '_');
if (rl) rl.close();

/* Une fausse entité de ce type dans la démo, ou on en ajoute une */
const demo = lire(DEMO);
const trouvee = demo.match(new RegExp(`^ *(?:add|sensor)\\('(${domaine}\\.[a-z0-9_]+)'.*$`, 'm'));
const entite = trouvee ? trouvee[1] : `${domaine}.exemple`;
const nomTrouve = trouvee && (trouvee[0].match(/friendly_name: (['"])(.*?)\1/) || trouvee[0].match(/^ *sensor\(.*(['"])(.*?)\1\);/));
const entiteNom = nomTrouve ? nomTrouve[2] : `Exemple ${domaine}`;

const c = { slug, tag, nom, description, domaine, entite, entiteNom, classe: `Glass${pascal(slug)}Card` };
const remplir = (txt) => txt.replace(/__([A-Z_]+)__/g, (m, k) => ({
  NOM: c.nom, TAG: c.tag, SLUG: c.slug, CLASSE: c.classe, DESCRIPTION: c.description, DOMAINE: c.domaine, ENTITE: c.entite, ENTITE_NOM: q(c.entiteNom),
}[k] ?? m));

/* ---------- Préparer toutes les modifications avant d'écrire quoi que ce soit ---------- */
const ecrits = [];
for (const [dest, modele] of FICHIERS(c)) {
  if (existsSync(chemin(dest))) arreter(`${dest} existe déjà`);
  ecrits.push([dest, remplir(lire(modele)), 'créé    ']);
}
for (const ins of INSERTIONS) {
  const txt = lire(ins.fichier);
  const m = txt.match(ins.avant || ins.apres);
  if (!m) arreter(`Repère introuvable dans ${ins.fichier} : la commande doit être mise à jour (scripts/nouvelle-card.mjs)`);
  const pos = ins.avant ? m.index : m.index + m[0].length;
  ecrits.push([ins.fichier, `${txt.slice(0, pos)}${ins.ligne(c)}\n${txt.slice(pos)}`, 'modifié ']);
}
if (!trouvee) {
  const m = demo.match(/^ *let H = hass\(\);$/m);
  if (!m) arreter(`Repère introuvable dans ${DEMO}`);
  const ligne = `  add('${entite}', 'on', { friendly_name: ${q(entiteNom)} }); ${marqueDemo(c)}\n`;
  ecrits.push([DEMO, demo.slice(0, m.index) + ligne + demo.slice(m.index), 'modifié ']);
}

console.log(`\n${opt.essai ? 'Essai, rien n\'est écrit' : 'Nouvelle card'} : ${tag} · « Glass · ${nom} » · entité ${domaine} (démo : ${entite})\n`);
for (const [f, contenu, quoi] of ecrits) {
  if (!opt.essai) {
    mkdirSync(new URL('.', chemin(f)), { recursive: true });
    writeFileSync(chemin(f), contenu);
  }
  console.log(`  ${quoi} ${f}`);
}
if (opt.essai) process.exit(0);
if (!opt['sans-build']) construire();

console.log(`
✓ ${tag} est prête et fonctionne déjà. Ensuite :
  1. Dessinez-la dans src/cards/${slug}.js (les endroits à revoir sont marqués « À FAIRE »).
  2. Ouvrez demo/index.html, ou la page du site (npm run site) : elle est dans le configurateur.
  3. Complétez ses cas de test dans test/cards/${slug}.mjs, puis : npm run build && npm test
  4. Complétez sa fiche dans src/catalogue.mjs (description, exemple, notes, capture) : README, docs/cards/${slug}.md
     et site en sont générés ; ses options viennent toutes seules de son éditeur visuel.
  5. Facultatif : placez-la dans le tableau de bord « Maison » (dashboard/dashboard.mjs).
Vous vous êtes trompé ? npm run nouvelle-card -- --retirer ${slug}`);
