// Assemblage de dist/glasshaus.js (non versionné : construit par npm run build, à la release et pour le site), partagé par scripts/build-cards.ts et les scripts de documentation.
// Le code des cards est écrit en TypeScript, en modules (src/) ; esbuild les réunit en un seul fichier JavaScript autonome,
// sans dépendance à charger à côté.
import { buildSync, type Metafile } from 'esbuild';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import catalogue from '../../src/catalogue.ts';

const SRC = new URL('../../src/', import.meta.url).pathname;

const ENTETE = `/*!
 * Glasshaus for Home Assistant
 * Bibliothèque de cards "glass" élégantes et minimalistes.
 * Un seul fichier, sans dépendance. Thèmes : Glasshaus Midnight, Glasshaus Frost, Glasshaus Pastel.
 * Fichier généré par scripts/build-cards.ts depuis src/ (TypeScript).
 */`;

/* Le module qui contient « export class <classe> », parmi les fichiers de la card */
const moduleDe = (c: (typeof catalogue)[number]) => {
  const re = new RegExp(`^export class ${c.classe}\\b`, 'm');
  const m = c.modules.find((f) => re.test(lireSrc(f)));
  if (!m) throw new Error(`${c.dossier} : « export class ${c.classe} » introuvable dans ses fichiers .ts`);
  return m;
};
const lireSrc = (f: string) => readFileSync(SRC + f, 'utf8');

/* Le point d'entrée, écrit depuis le catalogue : la police d'abord, puis chaque card, puis leur enregistrement
   dans Home Assistant (« Ajouter une carte »). interne : expose aussi les éditeurs, pour les scripts de documentation. */
export const entree = (interne = false) => {
  const cards = catalogue.map((c, i) => ({ c, nom: `Card${i}`, module: moduleDe(c) }));
  return [
    "import './socle/police.ts';",
    "import { enregistrer, type EntreeCard } from './enregistrement.ts';",
    ...cards.map(({ c, nom, module }) => `import { ${c.classe} as ${nom} } from './${module}';`),
    interne ? "import { EDITORS, LABELS, DEFAULTS } from './socle/editeur.ts';" : '',
    '',
    '/* Liste des cards : générée depuis les fiches src/cards/<nom>/fiche.ts */',
    'const CARDS: EntreeCard[] = [',
    ...cards.map(({ c, nom }) => `  [${JSON.stringify(c.tag)}, ${nom}, ${JSON.stringify(`Glasshaus · ${c.nom}`)}, ${JSON.stringify(c.resume)}${c.apercu === false ? ', false' : ''}],`),
    '];',
    'enregistrer(CARDS);',
    interne ? '(globalThis as any).__interne = { EDITORS, LABELS, DEFAULTS, CARDS };' : '',
    '',
  ].join('\n');
};

/* Construit le fichier ; renvoie son texte et la liste des fichiers de src/ qu'il contient */
const construire = (interne = false): { code: string; metafile: Metafile } => {
  const r = buildSync({
    stdin: { contents: entree(interne), resolveDir: SRC, sourcefile: 'glasshaus.ts', loader: 'ts' },
    bundle: true,
    format: 'iife',
    target: 'es2022',
    charset: 'utf8',
    legalComments: 'inline',
    banner: { js: ENTETE },
    metafile: true,
    write: false,
    logLevel: 'silent',
  });
  return { code: r.outputFiles[0].text, metafile: r.metafile };
};

/* Le fichier dist/glasshaus.js complet */
export const assembler = () => construire().code;

/* Les fichiers de src/ assemblés dans glasshaus.js (relatifs à src/) */
export const modulesAssembles = () => Object.keys(construire().metafile.inputs)
  .filter((f) => f.startsWith('src/') || !f.startsWith('<'))
  .map((f) => f.replace(/^.*?src\//, ''));

/* Charge les cards dans Node, sans navigateur, pour lire leurs éditeurs visuels (schémas, libellés, valeurs par défaut).
   Juste ce qu'il faut de faux navigateur pour que les modules (et Lit) se chargent : aucune card n'est affichée. */
export const chargerCards = () => {
  const definies = new Map<string, any>();
  const noeud = () => ({ setAttribute() {}, appendChild() {}, addEventListener() {}, style: {}, classList: { add() {} } });
  const ctx: Record<string, any> = {
    console: { ...console, info() {} }, setTimeout, clearTimeout, navigator: {}, location: {},
    HTMLElement: class {},
    customElements: { define: (t: string, c: unknown) => definies.set(t, c), get: (t: string) => definies.get(t) },
    document: { getElementById: () => null, createElement: noeud, head: noeud(), documentElement: noeud(), addEventListener() {},
      createTreeWalker: () => ({}), createComment: () => ({}) },
    CSSStyleSheet: class { replaceSync() {} },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(construire(true).code, ctx);
  return { ...ctx.__interne, definies, customCards: ctx.customCards };
};
