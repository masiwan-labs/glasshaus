// Crée une nouvelle card d'un coup, dans son propre dossier src/cards/<nom>/ : son code (avec son éditeur visuel),
// sa fiche (d'où viennent sa place dans Home Assistant, sa page et sa vignette sur le site, le configurateur
// et ses fausses entités dans la démo) et ses cas de test. Aucun fichier commun n'est modifié : la card est
// trouvée toute seule au build, et deux pull requests qui ajoutent chacune une card ne se gênent pas.
//
//   npm run nouvelle-card                                    (pose les questions)
//   npm run nouvelle-card -- personnes --nom "Personnes" --description "Qui est à la maison" --domaine person
//   npm run nouvelle-card -- personnes --essai               (montre ce qui serait fait, sans rien écrire)
//   npm run nouvelle-card -- --retirer personnes             (supprime le dossier de la card)
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createInterface } from 'node:readline/promises';

const racine = new URL('../', import.meta.url);
const chemin = (p) => new URL(p, racine);
const lire = (p) => readFileSync(chemin(p), 'utf8');

/* ---------- Arguments ---------- */
const args = process.argv.slice(2);
const opt: Record<string, any> = {};
const libres: string[] = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--essai' || a === '--sans-build') opt[a.slice(2)] = true;
  else if (a.startsWith('--')) opt[a.slice(2)] = args[++i];
  else libres.push(a);
}
if (args.includes('--aide') || args.includes('-h')) {
  console.log(lire('scripts/nouvelle-card.ts').split('\n').slice(0, 9).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
  process.exit(0);
}

const arreter = (msg) => { console.error(`✗ ${msg}`); process.exit(1); };
const versSlug = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
  .replace(/^(custom:)?glass-/, '').replace(/-card$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const q = (s) => `'${String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
const pascal = (slug) => slug.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join('');
const dossierDe = (slug) => `src/cards/${slug}/`;

/* Galerie des cards du README : une case par card, avec un lien vers sa page du site */
const MARQUE_GALERIE = '<!-- galerie des cards';
const pageSite = (slug) => `https://ha-glass-cards.masiwan-aitahmed.workers.dev/cards/${slug}/`;
const html = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ajouterAGalerie = (slug, nom, description) => {
  const readme = lire('README.md');
  const debut = readme.indexOf(MARQUE_GALERIE);
  const fin = debut < 0 ? -1 : readme.indexOf('</table>', debut);
  if (fin < 0) return console.log('  ⚠ galerie du README introuvable : ajoutez la card à la main');
  const ligne = `<tr><td colspan="2" valign="top"><a href="${pageSite(slug)}"><b>${html(nom)}</b></a> : ${html(description)}</td></tr>\n`;
  writeFileSync(chemin('README.md'), readme.slice(0, fin) + ligne + readme.slice(fin));
};
const retirerDeGalerie = (slug) => {
  const lignes = lire('README.md').split('\n');
  const reste = lignes.filter((l) => !(l.startsWith('<tr>') && l.endsWith('</tr>') && l.includes(pageSite(slug))));
  if (reste.length === lignes.length) {
    if (lignes.some((l) => l.includes(pageSite(slug)))) console.log('  ⚠ retirez sa case de la galerie du README à la main');
    return;
  }
  writeFileSync(chemin('README.md'), reste.join('\n'));
  console.log('  modifié  README.md (galerie des cards)');
};

const construire = () => {
  console.log('\nReconstruction (npm run build)…');
  for (const s of ['build-cards', 'build-themes', 'build-dashboard', 'build-demo']) {
    execFileSync(process.execPath, [new URL(`${s}.ts`, import.meta.url).pathname], { stdio: 'inherit', cwd: racine });
  }
};

/* ---------- Retirer une card : supprimer son dossier ---------- */
if (opt.retirer) {
  const slug = versSlug(opt.retirer);
  const dossier = dossierDe(slug);
  if (!existsSync(chemin(`${dossier}fiche.ts`))) arreter(`${dossier} n'est pas le dossier d'une card`);
  rmSync(chemin(dossier), { recursive: true, force: true });
  console.log(`  supprimé  ${dossier}`);
  retirerDeGalerie(slug);
  if (!opt['sans-build']) construire();
  console.log(`\n✓ glass-${slug}-card retirée.`);
  process.exit(0);
}

/* ---------- Questions (si on lance la commande sans arguments) ---------- */
const rl = process.stdin.isTTY ? createInterface({ input: process.stdin, output: process.stdout }) : null;
const demander = async (question: string, defaut?: string) => {
  if (!rl) return defaut;
  const r = (await rl.question(`${question}${defaut ? ` (${defaut})` : ''} : `)).trim();
  return r || defaut;
};

const slug = versSlug(libres[0] || await demander('Nom technique de la card, en minuscules (ex. personnes, poubelles)'));
if (!slug) arreter('Donnez un nom : npm run nouvelle-card -- personnes');
if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(slug)) arreter(`« ${slug} » : lettres, chiffres et tirets seulement, en commençant par une lettre`);
const tag = `glass-${slug}-card`;
const dossier = dossierDe(slug);
if (existsSync(chemin(dossier))) arreter(`${tag} existe déjà (${dossier})`);
const tagsExistants = readdirSync(chemin('src/cards/')).map((d) => existsSync(chemin(`src/cards/${d}/fiche.ts`)) && lire(`src/cards/${d}/fiche.ts`)).filter(Boolean);
if (tagsExistants.some((t) => t.includes(`'${tag}'`)) || lire('src/socle/editeur.ts').includes(`'${tag}'`)) arreter(`${tag} existe déjà`);

const nomDefaut = slug.split('-').join(' ').replace(/^./, (x) => x.toUpperCase());
const nom = opt.nom || await demander('Nom affiché (« Glass · … »)', nomDefaut);
const description = opt.description || await demander('Description en une phrase', 'À décrire');
const domaine = versSlug(opt.domaine || await demander("Type d'entité principal (light, sensor, person, switch…)", 'light')).replace(/-/g, '_');
if (rl) rl.close();

/* Une fausse entité de ce type dans la démo, ou on en déclare une dans la fiche (champ « demo ») */
const trouvee = lire('demo/demo.js').match(new RegExp(`^ *(?:add|sensor)\\('(${domaine}\\.[a-z0-9_]+)'.*$`, 'm'));
const entite = trouvee ? trouvee[1] : `${domaine}.exemple`;
const nomTrouve = trouvee && (trouvee[0].match(/friendly_name: (['"])(.*?)\1/) || trouvee[0].match(/^ *sensor\(.*(['"])(.*?)\1\);/));
const entiteNom = nomTrouve ? nomTrouve[2] : `Exemple ${domaine}`;
const demo = trouvee ? '' : `
  // Fausses entités ajoutées à la démo pour cette card : [entity_id, état, attributs]
  demo: [['${entite}', 'on', { friendly_name: ${q(entiteNom)} }]],`;

const c = { slug, tag, nom, description, domaine, entite, entiteNom, classe: `Glass${pascal(slug)}Card` };
const remplir = (txt) => txt.replace(/__([A-Z_]+)__/g, (m, k) => ({
  NOM: c.nom, TAG: c.tag, SLUG: c.slug, CLASSE: c.classe, DESCRIPTION: c.description, DOMAINE: c.domaine, ENTITE: c.entite,
  ENTITE_NOM: q(c.entiteNom), NOM_Q: q(c.nom), DESCRIPTION_Q: q(c.description), DEMO: demo,
}[k] ?? m));

/* ---------- Les fichiers du dossier de la card ---------- */
const ecrits = [
  [`${dossier}${slug}.ts`, 'scripts/gabarit/card.ts'],
  [`${dossier}fiche.ts`, 'scripts/gabarit/fiche.ts'],
  [`${dossier}test.ts`, 'scripts/gabarit/test.ts'],
].map(([dest, modele]) => [dest, remplir(lire(modele))]);

console.log(`\n${opt.essai ? 'Essai, rien n\'est écrit' : 'Nouvelle card'} : ${tag} · « Glass · ${nom} » · entité ${domaine} (démo : ${entite})\n`);
for (const [f, contenu] of ecrits) {
  if (!opt.essai) {
    mkdirSync(new URL('.', chemin(f)), { recursive: true });
    writeFileSync(chemin(f), contenu);
  }
  console.log(`  créé     ${f}`);
}
if (!opt.essai) ajouterAGalerie(slug, nom, description);
console.log('  modifié  README.md (galerie des cards)');
if (opt.essai) process.exit(0);
if (!opt['sans-build']) construire();

console.log(`
✓ ${tag} est prête et fonctionne déjà, tout est dans ${dossier}. Ensuite :
  1. Dessinez-la dans ${dossier}${slug}.ts (les endroits à revoir sont marqués « À FAIRE »).
  2. Ouvrez demo/index.html après « npm run build », ou le site (npm run site) : elle est dans le configurateur.
  3. Complétez ses cas de test dans ${dossier}test.ts, puis : npm test
  4. Complétez sa fiche ${dossier}fiche.ts (description, exemple, notes, capture, place dans les listes) :
     sa page et sa vignette sur le site en sont générées ; ses options viennent toutes seules de son éditeur visuel.
  5. Ajoutez sa capture dans la galerie du README (case ajoutée en bas, sans image) : déclarez-la dans « images » de
     sa fiche, lancez « npm run images », puis placez <img src="docs/images/cards/${slug}.png"> dans sa case.
  6. Facultatif : placez-la dans le tableau de bord « Maison » (dashboard/dashboard.ts).
Vous vous êtes trompé ? npm run nouvelle-card -- --retirer ${slug}`);
