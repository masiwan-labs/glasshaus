// Documentation générée depuis le catalogue (src/catalogue.mjs) et les éditeurs visuels des cards :
// les blocs « généré » du README et une page par card dans docs/cards/.
// Utilisé par scripts/build-docs.mjs (écrit les fichiers) et scripts/check-coherence.mjs (vérifie qu'ils sont à jour).
import { readFileSync } from 'node:fs';
import catalogue from '../../src/catalogue.mjs';
import dash from '../../dashboard/dashboard.mjs';
import { chargerCards } from './bundle.mjs';

const racine = new URL('../../', import.meta.url);
const lire = (p) => readFileSync(new URL(p, racine), 'utf8');
export const slugDe = (tag) => tag.replace(/^glass-/, '').replace(/-card$/, '');
export const pageDe = (tag) => `docs/cards/${slugDe(tag)}.md`;
export const imagesVitrine = () => catalogue.flatMap((c) => (c.images || []).map((i) => ({ ...i, card: c })));

/* Le tableau de bord « Maison » : nombre de vues et de cards */
export const resumeDashboard = () => {
  const n = dash.views.reduce((t, v) => t + v.cards[0].cards.length, 0);
  return { vues: dash.views.length, cards: n };
};

/* ---------- Options d'une card, lues dans le schéma de son éditeur visuel ---------- */
const cell = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const decrireSelecteur = (selector = {}) => {
  const [type, o = {}] = Object.entries(selector)[0] || [];
  const dom = o.domain ? ` \`${[].concat(o.domain).join('`, `')}\`` : '';
  const dc = o.device_class ? ` (${o.device_class})` : '';
  switch (type) {
    case 'entity': return o.multiple ? `liste d'entités${dom}${dc}` : `entité${dom}${dc}`;
    case 'text': return o.multiple ? 'liste de textes' : o.type === 'color' ? 'couleur' : 'texte';
    case 'icon': return 'icône (`mdi:…`)';
    case 'boolean': return 'oui / non';
    case 'number': return `nombre${o.min !== undefined ? ` ${o.min} à ${o.max}` : ''}${o.unit_of_measurement ? ` ${o.unit_of_measurement}` : ''}`;
    case 'select': return `choix : ${o.options.map((x) => `\`${x.value ?? x}\``).join(', ')}`;
    case 'area': return 'pièce Home Assistant';
    case 'ui_action': return 'action Home Assistant';
    case 'object': return 'liste (voir plus bas)';
    default: return type || '';
  }
};

/* Aplatit le schéma ha-form : [{ nom, selecteur, sous: champs d'une liste }] */
export const optionsDe = (schema = []) => schema.flatMap((f) => {
  if (Array.isArray(f)) return optionsDe(f);
  if (f.type === 'grid' || (f.type === 'expandable' && f.flatten)) return optionsDe(f.schema);
  if (f.type === 'expandable') return [{ nom: f.name, titre: f.title, sous: optionsDe(f.schema).map((x) => ({ nom: x.nom, selecteur: x.selecteur })) }];
  if (!f.name) return [];
  const sel = f.selector || {};
  if (sel.object && sel.object.fields) {
    return [{ nom: f.name, selecteur: sel, sous: Object.entries(sel.object.fields).map(([nom, x]) => ({ nom, label: x.label, selecteur: x.selector, defaut: x.default, requis: x.required })) }];
  }
  return [{ nom: f.name, selecteur: sel }];
});

let cache = null;
const interne = () => (cache ||= chargerCards());

/* Toutes les options connues d'une card (premier niveau), pour vérifier exemples et configurateur */
export const nomsOptions = (tag) => {
  const { EDITORS } = interne();
  const def = EDITORS[tag] || {};
  const noms = new Set(['type', ...optionsDe(def.schema).map((o) => o.nom)]);
  if (def.cards) noms.add('cards');
  const raccourci = (catalogue.find((c) => c.tag === tag) || {}).raccourci;
  const liste = optionsDe(def.schema).find((o) => o.nom === raccourci);
  if (liste) liste.sous.forEach((s) => noms.add(s.nom));
  return { noms, listes: Object.fromEntries(optionsDe(def.schema).filter((o) => o.sous).map((o) => [o.nom, new Set(o.sous.map((s) => s.nom))])) };
};

const pageCard = (c) => {
  const { EDITORS, LABELS, DEFAULTS } = interne();
  const def = EDITORS[c.tag] || {};
  const defauts = DEFAULTS[c.tag] || {};
  const opts = optionsDe(def.schema);
  if (def.cards) opts.push({ nom: 'cards', selecteur: { cards: {} }, label: 'Cards de la grille (n’importe quelle card Home Assistant)' });
  const val = (v) => (v === undefined ? '' : `\`${typeof v === 'string' ? v : JSON.stringify(v)}\``);
  const lignes = opts.map((o) => {
    const type = o.selecteur ? (o.selecteur.cards ? 'liste de cards' : decrireSelecteur(o.selecteur)) : `objet : ${o.sous.map((s) => `\`${s.nom}\``).join(', ')}`;
    return `| \`${o.nom}\` | ${cell(o.label || LABELS[o.nom] || o.titre || '')} | ${cell(type)} | ${val(defauts[o.nom])} |`;
  });
  const listes = opts.filter((o) => o.sous && o.selecteur).map((o) => `### \`${o.nom}\` : ${cell(LABELS[o.nom] || o.nom)}

Chaque élément de la liste accepte :

| Option | Rôle | Type | Par défaut |
|---|---|---|---|
${o.sous.map((s) => `| \`${s.nom}\`${s.requis ? ' (requis)' : ''} | ${cell(s.label || '')} | ${cell(decrireSelecteur(s.selecteur))} | ${val(s.default ?? s.defaut)} |`).join('\n')}
`);
  const images = (c.images || []).map((i) => `<img src="../images/cards/${i.fichier}.png" alt="${i.legende}" width="${Math.min(i.largeur || 380, 380)}">`).join(' ');
  return `<!-- Page générée par « npm run build » depuis src/catalogue.mjs et l'éditeur visuel de la card : ne pas modifier à la main. -->
# Glass · ${c.nom}

${c.description}.
${images ? `\n${images}\n` : ''}
## Exemple

\`\`\`yaml
${c.exemple}
\`\`\`
${c.notes ? `\n${c.notes}\n` : ''}${def.note ? `\n${def.note}\n` : ''}
## Options

| Option | Rôle | Type | Par défaut |
|---|---|---|---|
${lignes.join('\n')}
${listes.length ? `\n${listes.join('\n')}` : ''}
Tout se règle aussi dans l'éditeur visuel de Home Assistant : *Modifier le tableau de bord › Ajouter une carte › Glass · ${c.nom}*.
Les actions (\`tap_action\`, \`hold_action\`) acceptent les actions habituelles de Home Assistant.

[← Toutes les cards](../../README.md#les-cards)
`;
};

/* ---------- Blocs générés du README ---------- */
const BLOCS = {
  'tableau-cards': () => `| Card | Rôle |
|---|---|
${catalogue.map((c) => `| [\`${c.tag}\`](${pageDe(c.tag)}) | ${c.description} |`).join('\n')}`,
  galerie: () => {
    const imgs = imagesVitrine();
    const rangs = [];
    for (let i = 0; i < imgs.length; i += 2) {
      const paire = imgs.slice(i, i + 2);
      rangs.push(`<tr>${paire.map((x) => `<td align="center" ${paire.length === 1 ? 'colspan="2"' : 'width="50%"'}><img src="docs/images/cards/${x.fichier}.png" alt="${x.legende}" width="380"><br><sub>${x.legende}</sub></td>`).join('')}</tr>`);
    }
    return `<table>\n${rangs.join('\n')}\n</table>`;
  },
  'tableau-de-bord': () => {
    const r = resumeDashboard();
    return `**Tableau de bord complet prêt à l'emploi** : \`dashboard/glass-dashboard.yaml\` (${r.vues} vues, ${r.cards} cards).`;
  },
  exemples: () => catalogue.map((c) => `\`\`\`yaml\n${c.exemple}\n\`\`\`${c.notes ? `\n${c.notes.replace(/\]\(\.\.\//g, '](docs/')}` : ''}`).join('\n\n'),
};

export const remplirBlocs = (texte, fichier = 'README.md') => texte.replace(/(<!-- généré:([a-z-]+)[^>]*-->\n)[\s\S]*?(\n<!-- \/généré:\2 -->)/g, (m, debut, nom, fin) => {
  if (!BLOCS[nom]) throw new Error(`${fichier} : bloc « ${nom} » inconnu (voir scripts/lib/docs.mjs)`);
  return `${debut}${BLOCS[nom]()}${fin}`;
});

/* Tous les fichiers de documentation générés : { chemin: contenu } */
export const genererDocs = () => {
  const out = { 'README.md': remplirBlocs(lire('README.md')) };
  for (const c of catalogue) out[pageDe(c.tag)] = pageCard(c);
  return out;
};
