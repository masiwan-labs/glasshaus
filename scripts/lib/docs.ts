// Documentation générée depuis les fiches des cards (src/cards/<nom>/fiche.ts) et leurs éditeurs visuels :
// une page par card sur le site (cards/<nom>/), la galerie et le configurateur du site.
// Rien de tout cela n'est committé : c'est construit par « npm run site » (Cloudflare) à chaque déploiement.
// Utilisé par scripts/build-site.ts (écrit les pages) et scripts/check-coherence.ts (vérifie les fiches).
import { readFileSync } from 'node:fs';
import { marked } from 'marked';
import catalogue from '../../src/catalogue.ts';
import dash from '../../dashboard/dashboard.ts';
import { chargerCards } from './bundle.ts';

const racine = new URL('../../', import.meta.url);
const lire = (p) => readFileSync(new URL(p, racine), 'utf8');
export const slugDe = (tag) => tag.replace(/^glasshaus-/, '').replace(/-card$/, '');
export const pageDe = (tag) => `cards/${slugDe(tag)}/`;
export const DEPOT = 'https://github.com/masiwan-labs/glasshaus';
export const imagesVitrine = () => catalogue.flatMap((c) => (c.images || []).map((i) => ({ ...i, card: c })));

/* Le tableau de bord « Maison » : nombre de vues et de cards */
export const resumeDashboard = () => {
  const n = dash.views.reduce((t, v) => t + v.cards[0].cards.length, 0);
  return { vues: dash.views.length, cards: n };
};

/* ---------- Options d'une card, lues dans le schéma de son éditeur visuel ---------- */
const cell = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const decrireSelecteur = (selector: Record<string, any> = {}) => {
  const [type, o = {}] = (Object.entries(selector)[0] || []) as [string?, any?];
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
    return [{ nom: f.name, selecteur: sel, sous: Object.entries(sel.object.fields as Record<string, any>).map(([nom, x]) => ({ nom, label: x.label, selecteur: x.selector, defaut: x.default, requis: x.required })) }];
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
  const images = (c.images || []).map((i) => `<img src="../../images/cards/${i.fichier}.png" alt="${i.legende}" width="${Math.min(i.largeur || 380, 380)}">`).join(' ');
  return `# Glasshaus · ${c.nom}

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
Tout se règle aussi dans l'éditeur visuel de Home Assistant : *Modifier le tableau de bord › Ajouter une carte › Glasshaus · ${c.nom}*.
Les actions (\`tap_action\`, \`hold_action\`) acceptent les actions habituelles de Home Assistant.
`;
};

/* Liens des notes : « /… » mène à une page du site, un chemin du dépôt (docs/INSTALLATION.md) à GitHub */
export const liensNotes = (texte = '') => [...texte.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]);
const lienSite = (cible) => {
  if (/^(https?:|mailto:|#)/.test(cible)) return cible;
  if (cible.startsWith('/')) return `../..${cible}`;
  return `${DEPOT}/blob/main/${cible}`;
};

/* Page HTML d'une card pour le site : le Markdown de la fiche, dans le gabarit site/card.html */
export const pageHtml = (c, gabarit, version) => {
  const rendu = new marked.Renderer();
  const lien = rendu.link.bind(rendu);
  rendu.link = (t) => lien({ ...t, href: lienSite(t.href) });
  const html = marked.parse(pageCard(c), { renderer: rendu });
  const esc = (v) => String(v).replace(/[&<>"]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
  const remplacer = { TITRE: esc(`Glasshaus · ${c.nom}`), DESCRIPTION: esc(c.description), TAG: c.tag, VERSION: version, CONTENU: html };
  return gabarit.replace(/\{\{([A-Z]+)\}\}/g, (m, k) => (k in remplacer ? remplacer[k] : m));
};

/* Les pages de toutes les cards : { 'cards/<nom>/index.html': html } */
export const genererPages = (gabarit, version) => Object.fromEntries(catalogue.map((c) => [`${pageDe(c.tag)}index.html`, pageHtml(c, gabarit, version)]));

/* Le fichier catalogue.js du site : galerie, liste des cards et configurateur, tirés des fiches */
export const catalogueSite = () => {
  const galerie = imagesVitrine().filter((i) => i.vitrine !== false).map((i) => ({
    nom: i.legende, tag: i.card.tag, img: i.fichier, etroit: !!i.etroit, texte: i.accroche || i.card.description, yaml: i.exemple || i.card.exemple, page: pageDe(i.card.tag),
  }));
  const cartes = catalogue.map((c) => ({ nom: c.nom, tag: c.tag, texte: c.description, page: pageDe(c.tag) }));
  const config = catalogue.filter((c) => c.configurateur).map((c) => `  [${JSON.stringify(c.tag)}, ${JSON.stringify(c.nom)}, ${c.configurateur.toString()}],`);
  return `// Généré par scripts/build-site.ts depuis les fiches des cards (src/cards/<nom>/fiche.ts)
window.GLASS_CATALOGUE = ${JSON.stringify({ galerie, cartes }, null, 1)};
// Réglages du configurateur, mis en forme par configurateur.js : [balise, nom, fonction de la fiche]
window.GLASS_CONFIGURATEUR_CARDS = [
${config.join('\n')}
];
`;
};
