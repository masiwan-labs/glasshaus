// Creates a new card in one go, in its own folder src/cards/<name>/: its code (with its visual editor),
// its info (where its place in Home Assistant, its page and thumbnail on the site, the configurator
// and its fake demo entities come from) and its test cases. No shared file is modified: the card is
// found automatically at build time, and two pull requests that each add a card don't conflict.
//
//   npm run new-card                                    (asks the questions)
//   npm run new-card -- people --name "People" --description "Who is home" --domain person
//   npm run new-card -- people --trial                 (shows what would be done, without writing anything)
//   npm run new-card -- --remove people                 (deletes the card's folder)
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createInterface } from 'node:readline/promises';

const root = new URL('../', import.meta.url);
const path = (p) => new URL(p, root);
const read = (p) => readFileSync(path(p), 'utf8');

/* ---------- Arguments ---------- */
const args = process.argv.slice(2);
const opt: Record<string, any> = {};
const free: string[] = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--trial' || a === '--no-build') opt[a.slice(2)] = true;
  else if (a.startsWith('--')) opt[a.slice(2)] = args[++i];
  else free.push(a);
}
if (args.includes('--help') || args.includes('-h')) {
  console.log(read('scripts/new-card.ts').split('\n').slice(0, 9).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
  process.exit(0);
}

const stopAll = (msg) => { console.error(`✗ ${msg}`); process.exit(1); };
const toSlug = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
  .replace(/^(custom:)?glasshaus-/, '').replace(/-card$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const q = (s) => `'${String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
const pascal = (slug) => slug.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join('');
const folderOf = (slug) => `src/cards/${slug}/`;

const build = () => {
  console.log('\nReconstruction (npm run build)…');
  for (const s of ['build-cards', 'build-themes', 'build-integration', 'build-dashboard', 'build-demo']) {
    execFileSync(process.execPath, [new URL(`${s}.ts`, import.meta.url).pathname], { stdio: 'inherit', cwd: root });
  }
};

/* ---------- French texts: each new card gets its block in scripts/lib/docs-fr.ts, to translate ---------- */
const FR_FILE = 'scripts/lib/docs-fr.ts';
const frStart = (slug) => `  // ${slug} card (npm run new-card): TODO write the French texts`;
const frEnd = (slug) => `  // end of the ${slug} card`;
const addFrench = (slug, texts) => {
  const known = read(FR_FILE) + read('src/core/i18n-fr.ts');
  const missing = [...new Set(texts)].filter((t) => t && !known.includes(`${JSON.stringify(t)}:`));
  if (!missing.length) return;
  const block = [frStart(slug), ...missing.map((t) => `  ${JSON.stringify(t)}: ${JSON.stringify(t)},`), frEnd(slug)].join('\n');
  writeFileSync(path(FR_FILE), read(FR_FILE).replace(/\n};\n/, `\n${block}\n};\n`));
  console.log(`  updated  ${FR_FILE} (French texts to write)`);
};
const removeFrench = (slug) => {
  const text = read(FR_FILE);
  const a = text.indexOf(frStart(slug));
  const b = text.indexOf(frEnd(slug));
  if (a < 0 || b < 0) return;
  writeFileSync(path(FR_FILE), text.slice(0, a) + text.slice(b + frEnd(slug).length + 1));
  console.log(`  updated  ${FR_FILE}`);
};

/* ---------- Removing a card: delete its folder ---------- */
if (opt.remove) {
  const slug = toSlug(opt.remove);
  const folder = folderOf(slug);
  if (!existsSync(path(`${folder}info.ts`))) stopAll(`${folder} is not a card folder`);
  rmSync(path(folder), { recursive: true, force: true });
  console.log(`  deleted  ${folder}`);
  removeFrench(slug);
  if (!opt['no-build']) build();
  console.log(`\n✓ glasshaus-${slug}-card removed.`);
  process.exit(0);
}

/* ---------- Questions (when the command runs without arguments) ---------- */
const rl = process.stdin.isTTY ? createInterface({ input: process.stdin, output: process.stdout }) : null;
const ask = async (question: string, fallback?: string) => {
  if (!rl) return fallback;
  const r = (await rl.question(`${question}${fallback ? ` (${fallback})` : ''} : `)).trim();
  return r || fallback;
};

const slug = toSlug(free[0] || await ask('Technical name of the card, lowercase (e.g. people, bins)'));
if (!slug) stopAll('Give a name: npm run new-card -- people');
if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(slug)) stopAll(`"${slug}": letters, digits and hyphens only, starting with a letter`);
const tag = `glasshaus-${slug}-card`;
const folder = folderOf(slug);
if (existsSync(path(folder))) stopAll(`${tag} already exists (${folder})`);
const existingTags = readdirSync(path('src/cards/')).map((d) => existsSync(path(`src/cards/${d}/info.ts`)) && read(`src/cards/${d}/info.ts`)).filter(Boolean);
if (existingTags.some((t) => t.includes(`'${tag}'`)) || read('src/core/editor.ts').includes(`'${tag}'`)) stopAll(`${tag} already exists`);

const defaultName = slug.split('-').join(' ').replace(/^./, (x) => x.toUpperCase());
const name = opt.name || await ask('Displayed name ("Glasshaus · …")', defaultName);
const description = opt.description || await ask('One-sentence description', 'To be described');
const domain = toSlug(opt.domain || await ask("Main entity type (light, sensor, person, switch…)", 'light')).replace(/-/g, '_');
if (rl) rl.close();

/* A fake entity of this type in the demo, or else one is declared in the info file ("demo" field) */
const found = read('demo/demo.js').match(new RegExp(`^ *(?:add|sensor)\\('(${domain}\\.[a-z0-9_]+)'.*$`, 'm'));
const entity = found ? found[1] : `${domain}.exemple`;
const foundName = found && (found[0].match(/friendly_name: (['"])(.*?)\1/) || found[0].match(/^ *sensor\(.*(['"])(.*?)\1\);/));
const entityName = foundName ? foundName[2] : `Exemple ${domain}`;
const demo = found ? '' : `
  // Fake entities added to the demo for this card: [entity_id, state, attributes]
  demo: [['${entity}', 'on', { friendly_name: ${q(entityName)} }]],`;

const c = { slug, tag, name, description, domain, entity, entityName, className: `Glasshaus${pascal(slug)}Card` };
const fill = (txt) => txt.replace(/__([A-Z_]+)__/g, (m, k) => ({
  NAME: c.name, TAG: c.tag, SLUG: c.slug, CLASS: c.className, DESCRIPTION: c.description, DOMAIN: c.domain, ENTITY: c.entity,
  ENTITY_NAME: q(c.entityName), NAME_Q: q(c.name), DESCRIPTION_Q: q(c.description), DEMO: demo,
}[k] ?? m));

/* ---------- The files in the card's folder ---------- */
const written = [
  [`${folder}${slug}.ts`, 'scripts/template/card.ts'],
  [`${folder}info.ts`, 'scripts/template/info.ts'],
  [`${folder}test.ts`, 'scripts/template/test.ts'],
].map(([dest, model]) => [dest, fill(read(model))]);

console.log(`\n${opt.trial ? 'Trial, nothing is written' : 'New card'}: ${tag} · "Glasshaus · ${name}" · entity ${domain} (demo: ${entity})\n`);
for (const [f, content] of written) {
  if (!opt.trial) {
    mkdirSync(new URL('.', path(f)), { recursive: true });
    writeFileSync(path(f), content);
  }
  console.log(`  created  ${f}`);
}
if (opt.trial) process.exit(0);
// The info texts shown on the site and in the README must exist in French (npm run consistency checks it)
addFrench(slug, [name, description, 'Entity', 'Name', 'Icon']);
if (!opt['no-build']) build();

console.log(`
✓ ${tag} is ready and already works, everything is in ${folder}. Next:
  1. Design it in ${folder}${slug}.ts (the places to review are marked "TODO").
  2. Open demo/index.html after \`npm run build\`, or the site (npm run site): it is in the configurator.
  3. Complete its test cases in ${folder}test.ts, then: npm test
  4. Complete its info ${folder}info.ts (description, example, notes, screenshot, position in the lists),
     and write the French version of its texts in ${FR_FILE} (marked "TODO"):
     its page and thumbnail on the site, and its spot in the README gallery (after merge), are generated from it;
     its options come automatically from its visual editor.
  5. Optional: place it in the example dashboard (dashboard/home.ts, rooms.ts).
Made a mistake? npm run new-card -- --remove ${slug}`);
