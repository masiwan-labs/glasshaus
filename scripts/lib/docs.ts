// Documentation generated from the cards' info (src/cards/<name>/info.ts) and their visual editors:
// one page per card on the site (cards/<name>/), the site's gallery and configurator.
// None of this is committed: it is built by `npm run site` (Cloudflare) on every deployment.
// Used by scripts/build-site.ts (writes the pages) and scripts/check-consistency.ts (checks the info files).
import { readFileSync } from 'node:fs';
import { marked } from 'marked';
import catalog from '../../src/catalog.ts';
import dash from '../../dashboard/dashboard.ts';
import { loadCards } from './bundle.ts';

const root = new URL('../../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
export const slugDe = (tag) => tag.replace(/^glasshaus-/, '').replace(/-card$/, '');
export const pageOf = (tag) => `cards/${slugDe(tag)}/`;
export const DEPOT = 'https://github.com/masiwan-labs/glasshaus';
export const showcaseImages = () => catalog.flatMap((c) => (c.images || []).map((i) => ({ ...i, card: c })));

/* The "My home" dashboard: number of views and cards */
export const dashboardSummary = () => {
  const n = dash.views.reduce((t, v) => t + v.cards[0].cards.length, 0);
  return { viewList: dash.views.length, cards: n };
};

/* ---------- A card's options, read from its visual editor schema ---------- */
const cell = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const describeSelector = (selector: Record<string, any> = {}) => {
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

/* Flattens the ha-form schema: [{ name, selector, sub: fields of a list }] */
export const optionsOf = (schema = []) => schema.flatMap((f) => {
  if (Array.isArray(f)) return optionsOf(f);
  if (f.type === 'grid' || (f.type === 'expandable' && f.flatten)) return optionsOf(f.schema);
  if (f.type === 'expandable') return [{ name: f.name, title: f.title, sub: optionsOf(f.schema).map((x) => ({ name: x.name, picker: x.picker })) }];
  if (!f.name) return [];
  const sel = f.selector || {};
  if (sel.object && sel.object.fields) {
    return [{ name: f.name, picker: sel, sub: Object.entries(sel.object.fields as Record<string, any>).map(([name, x]) => ({ name, label: x.label, picker: x.selector, fallback: x.default, requiredList: x.required })) }];
  }
  return [{ name: f.name, picker: sel }];
});

let cache = null;
const internal = () => (cache ||= loadCards());

/* All the known options of a card (top level), to check examples and configurator */
export const optionNames = (tag) => {
  const { EDITORS } = internal();
  const def = EDITORS[tag] || {};
  const names = new Set(['type', ...optionsOf(def.schema).map((o) => o.name)]);
  if (def.cards) names.add('cards');
  const shortcut = (catalog.find((c) => c.tag === tag) || {}).shortcut;
  const list = optionsOf(def.schema).find((o) => o.name === shortcut);
  if (list) list.sub.forEach((s) => names.add(s.name));
  return { names, lists: Object.fromEntries(optionsOf(def.schema).filter((o) => o.sub).map((o) => [o.name, new Set(o.sub.map((s) => s.name))])) };
};

const pageCard = (c) => {
  const { EDITORS, LABELS, DEFAULTS } = internal();
  const def = EDITORS[c.tag] || {};
  const defaults = DEFAULTS[c.tag] || {};
  const opts = optionsOf(def.schema);
  if (def.cards) opts.push({ name: 'cards', picker: { cards: {} }, label: 'Cards de la grille (n’importe quelle card Home Assistant)' });
  const val = (v) => (v === undefined ? '' : `\`${typeof v === 'string' ? v : JSON.stringify(v)}\``);
  const lineCfgs = opts.map((o) => {
    const type = o.picker ? (o.picker.cards ? 'liste de cards' : describeSelector(o.picker)) : `objet : ${o.sub.map((s) => `\`${s.name}\``).join(', ')}`;
    return `| \`${o.name}\` | ${cell(o.label || LABELS[o.name] || o.title || '')} | ${cell(type)} | ${val(defaults[o.name])} |`;
  });
  const lists = opts.filter((o) => o.sub && o.picker).map((o) => `### \`${o.name}\` : ${cell(LABELS[o.name] || o.name)}

Chaque élément de la liste accepte :

| Option | Rôle | Type | Par défaut |
|---|---|---|---|
${o.sub.map((s) => `| \`${s.name}\`${s.requiredList ? ' (requis)' : ''} | ${cell(s.label || '')} | ${cell(describeSelector(s.picker))} | ${val(s.default ?? s.fallback)} |`).join('\n')}
`);
  const images = (c.images || []).map((i) => `<img src="../../images/cards/${i.file}.png" alt="${i.caption}" width="${Math.min(i.width || 380, 380)}">`).join(' ');
  return `# Glasshaus · ${c.name}

${c.description}.
${images ? `\n${images}\n` : ''}
## Exemple

\`\`\`yaml
${c.example}
\`\`\`
${c.notes ? `\n${c.notes}\n` : ''}${def.note ? `\n${def.note}\n` : ''}
## Options

| Option | Rôle | Type | Par défaut |
|---|---|---|---|
${lineCfgs.join('\n')}
${lists.length ? `\n${lists.join('\n')}` : ''}
Tout se règle aussi dans l'éditeur visuel de Home Assistant : *Modifier le tableau de bord › Ajouter une carte › Glasshaus · ${c.name}*.
Les actions (\`tap_action\`, \`hold_action\`) acceptent les actions habituelles de Home Assistant.
`;
};

/* Links in notes: "/…" leads to a site page, a repository path (docs/INSTALLATION.md) to GitHub */
export const noteLinks = (text = '') => [...text.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]);
const siteLink = (targetEl) => {
  if (/^(https?:|mailto:|#)/.test(targetEl)) return targetEl;
  if (targetEl.startsWith('/')) return `../..${targetEl}`;
  return `${DEPOT}/blob/main/${targetEl}`;
};

/* A card's HTML page for the site: the Markdown from its info file, in the site/card.html template */
export const pageHtml = (c, template, version) => {
  const rendered = new marked.Renderer();
  const link = rendered.link.bind(rendered);
  rendered.link = (t) => link({ ...t, href: siteLink(t.href) });
  const html = marked.parse(pageCard(c), { renderer: rendered });
  const esc = (v) => String(v).replace(/[&<>"]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
  const replaceIn = { TITLE: esc(`Glasshaus · ${c.name}`), DESCRIPTION: esc(c.description), TAG: c.tag, VERSION: version, CONTENT: html };
  return template.replace(/\{\{([A-Z]+)\}\}/g, (m, k) => (k in replaceIn ? replaceIn[k] : m));
};

/* The pages of all cards: { 'cards/<name>/index.html': html } */
export const generatePages = (template, version) => Object.fromEntries(catalog.map((c) => [`${pageOf(c.tag)}index.html`, pageHtml(c, template, version)]));

/* The site's catalog.js file: gallery, card list and configurator, taken from the info files */
export const siteCatalog = () => {
  const gallery = showcaseImages().filter((i) => i.showcase !== false).map((i) => ({
    name: i.caption, tag: i.card.tag, img: i.file, narrow: !!i.narrow, text: i.tagline || i.card.description, yaml: i.example || i.card.example, page: pageOf(i.card.tag),
  }));
  const cardCfgs = catalog.map((c) => ({ name: c.name, tag: c.tag, text: c.description, page: pageOf(c.tag) }));
  const config = catalog.filter((c) => c.configurator).map((c) => `  [${JSON.stringify(c.tag)}, ${JSON.stringify(c.name)}, ${c.configurator.toString()}],`);
  return `// Generated by scripts/build-site.ts from the cards' info (src/cards/<name>/info.ts)
window.GLASSHAUS_CATALOG = ${JSON.stringify({ gallery, cardCfgs }, null, 1)};
// Configurator settings, formatted by configurator.js: [tag, name, info function]
window.GLASSHAUS_CONFIGURATOR_CARDS = [
${config.join('\n')}
];
`;
};
