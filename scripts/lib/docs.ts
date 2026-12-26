// Documentation generated from the cards' info (src/cards/<name>/info.ts) and their visual editors:
// one page per card on the site (cards/<name>/, and fr/cards/<name>/ in French), the site's gallery and configurator.
// French texts come from scripts/lib/docs-fr.ts (info texts) and src/core/i18n-fr.ts (editor labels).
// None of this is committed: it is built by `npm run site` (Cloudflare) on every deployment.
// Used by scripts/build-site.ts (writes the pages) and scripts/check-consistency.ts (checks the info files).
import { readFileSync } from 'node:fs';
import { marked } from 'marked';
import catalog from '../../src/catalog.ts';
import dash from '../../dashboard/dashboard.ts';
import { loadCards } from './bundle.ts';
import { fr } from './docs-fr.ts';

export type Lang = 'en' | 'fr';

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

/* ---------- Fixed texts of the card pages, per language ---------- */
const PAGE_TEXT = {
  en: {
    entityList: 'list of entities', entity: 'entity', textList: 'list of texts', colour: 'colour', text: 'text', icon: 'icon (`mdi:…`)',
    boolean: 'yes / no', number: 'number', to: 'to', choice: 'one of:', area: 'Home Assistant area', action: 'Home Assistant action',
    listBelow: 'list (see below)', cardList: 'list of cards', drawn: 'drawn in the visual editor, or a list (see the example)', object: 'object:', required: '(required)',
    gridCards: 'Cards of the grid (any Home Assistant card)', header: '| Option | Purpose | Type | Default |',
    eachItem: 'Each item of the list accepts:', example: 'Example',
    editor: (name) => `Everything can also be set in Home Assistant’s visual editor: *Edit dashboard › Add card › Glasshaus · ${name}*.`,
    actions: 'Actions (`tap_action`, `hold_action`) accept Home Assistant’s usual actions.',
  },
  fr: {
    entityList: 'liste d’entités', entity: 'entité', textList: 'liste de textes', colour: 'couleur', text: 'texte', icon: 'icône (`mdi:…`)',
    boolean: 'oui / non', number: 'nombre', to: 'à', choice: 'choix :', area: 'pièce Home Assistant', action: 'action Home Assistant',
    listBelow: 'liste (voir plus bas)', cardList: 'liste de cards', drawn: "à dessiner dans l'éditeur visuel, ou une liste (voir l'exemple)", object: 'objet :', required: '(requis)',
    gridCards: 'Cards de la grille (n’importe quelle card Home Assistant)', header: '| Option | Rôle | Type | Par défaut |',
    eachItem: 'Chaque élément de la liste accepte :', example: 'Exemple',
    editor: (name) => `Tout se règle aussi dans l’éditeur visuel de Home Assistant : *Modifier le tableau de bord › Ajouter une carte › Glasshaus · ${name}*.`,
    actions: 'Les actions (`tap_action`, `hold_action`) acceptent les actions habituelles de Home Assistant.',
  },
};
/* A text of the info files or of the editor, in the page's language */
export const inLang = (lang: Lang, text: string): string => (lang === 'fr' ? fr(text) : text);

/* ---------- A card's options, read from its visual editor schema ---------- */
const cell = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const describeSelector = (selector: Record<string, any> = {}, lang: Lang = 'en') => {
  const T = PAGE_TEXT[lang];
  const [type, o = {}] = (Object.entries(selector)[0] || []) as [string?, any?];
  const dom = o.domain ? ` \`${[].concat(o.domain).join('`, `')}\`` : '';
  const dc = o.device_class ? ` (${o.device_class})` : '';
  switch (type) {
    case 'entity': return o.multiple ? `${T.entityList}${dom}${dc}` : `${T.entity}${dom}${dc}`;
    case 'text': return o.multiple ? T.textList : o.type === 'color' ? T.colour : T.text;
    case 'icon': return T.icon;
    case 'boolean': return T.boolean;
    case 'number': return `${T.number}${o.min !== undefined ? ` ${o.min} ${T.to} ${o.max}` : ''}${o.unit_of_measurement ? ` ${o.unit_of_measurement}` : ''}`;
    case 'select': return `${T.choice} ${o.options.map((x) => `\`${x.value ?? x}\``).join(', ')}`;
    case 'area': return T.area;
    case 'ui_action': return T.action;
    case 'object': return T.listBelow;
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
  if (def.custom) names.add(def.custom.option);
  const shortcut = (catalog.find((c) => c.tag === tag) || {}).shortcut;
  const list = optionsOf(def.schema).find((o) => o.name === shortcut);
  if (list) list.sub.forEach((s) => names.add(s.name));
  const lists = Object.fromEntries(optionsOf(def.schema).filter((o) => o.sub).map((o) => [o.name, new Set(o.sub.map((s) => s.name))]));
  if (def.custom) lists[def.custom.option] = new Set(def.custom.fields);
  return { names, lists };
};

const pageCard = (c, lang: Lang = 'en') => {
  const T = PAGE_TEXT[lang];
  const l = (text) => (text ? inLang(lang, text) : text);
  const { EDITORS, LABELS, DEFAULTS } = internal();
  const def = EDITORS[c.tag] || {};
  const defaults = DEFAULTS[c.tag] || {};
  const opts = optionsOf(def.schema);
  if (def.cards) opts.push({ name: 'cards', picker: { cards: {} }, label: T.gridCards });
  if (def.custom) opts.push({ name: def.custom.option, picker: { drawn: {} }, label: LABELS[def.custom.option] });
  const val = (v) => (v === undefined ? '' : `\`${typeof v === 'string' ? v : JSON.stringify(v)}\``);
  const lineCfgs = opts.map((o) => {
    const type = o.picker ? (o.picker.cards ? T.cardList : o.picker.drawn ? T.drawn : describeSelector(o.picker, lang)) : `${T.object} ${o.sub.map((s) => `\`${s.name}\``).join(', ')}`;
    return `| \`${o.name}\` | ${cell(l(o.label || LABELS[o.name] || o.title || ''))} | ${cell(type)} | ${val(defaults[o.name])} |`;
  });
  const lists = opts.filter((o) => o.sub && o.picker).map((o) => `### \`${o.name}\`: ${cell(l(LABELS[o.name] || o.name))}

${T.eachItem}

${T.header}
|---|---|---|---|
${o.sub.map((s) => `| \`${s.name}\`${s.requiredList ? ` ${T.required}` : ''} | ${cell(l(s.label || ''))} | ${cell(describeSelector(s.picker, lang))} | ${val(s.default ?? s.fallback)} |`).join('\n')}
`);
  const images = (c.images || []).map((i) => `<img src="${lang === 'fr' ? '../' : ''}../../images/cards/${i.file}.png" alt="${l(i.caption)}" width="${Math.min(i.width || 380, 380)}">`).join(' ');
  const name = l(c.name);
  return `# Glasshaus · ${name}

${l(c.description)}.
${images ? `\n${images}\n` : ''}
## ${T.example}

\`\`\`yaml
${c.example}
\`\`\`
${c.notes ? `\n${l(c.notes)}\n` : ''}${def.note ? `\n${l(def.note)}\n` : ''}
## Options

${T.header}
|---|---|---|---|
${lineCfgs.join('\n')}
${lists.length ? `\n${lists.join('\n')}` : ''}
${T.editor(name)}
${T.actions}
`;
};

/* Links in notes: "/…" leads to a site page, a repository path (docs/INSTALLATION.md) to GitHub */
export const noteLinks = (text = '') => [...text.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]);
const siteLink = (targetEl, lang: Lang = 'en') => {
  if (/^(https?:|mailto:|#)/.test(targetEl)) return targetEl;
  if (targetEl.startsWith('/')) return `../..${targetEl}`;
  // A repository document: its French version when there is one (docs/INSTALLATION.md -> docs/INSTALLATION.fr.md)
  if (lang === 'fr' && /^(docs\/INSTALLATION|README)\.md\b/.test(targetEl)) targetEl = targetEl.replace('.md', '.fr.md');
  return `${DEPOT}/blob/main/${targetEl}`;
};

/* A card's HTML page for the site: the Markdown from its info file, in the site/card.html (or site/fr/card.html) template */
/* Card page: list of every card (sidebar) and links to the previous and next card */
const NAV_TEXT = { en: { cards: 'Cards', previous: 'Previous', next: 'Next' }, fr: { cards: 'Cards', previous: 'Précédente', next: 'Suivante' } };
const pageNavigation = (c, lang: Lang) => {
  const T = NAV_TEXT[lang];
  const images = lang === 'fr' ? '../../../images/thumbnails/fr/' : '../../images/thumbnails/';
  const name = (x) => inLang(lang, x.name).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const link = (x) => `../${slugDe(x.tag)}/`;
  const items = catalog.map((x) => `        <a href="${link(x)}"${x === c ? ' aria-current="page"' : ''}><img src="${images}${slugDe(x.tag)}.webp" alt="" width="26" height="26" loading="lazy">${name(x)}</a>`);
  const i = catalog.indexOf(c);
  const prev = catalog[(i + catalog.length - 1) % catalog.length];
  const next = catalog[(i + 1) % catalog.length];
  return {
    SIDEBAR: `    <nav class="doc-side glass-panel" aria-label="${T.cards}">\n      <p>${T.cards}</p>\n      <div class="doc-side-list">\n${items.join('\n')}\n      </div>\n    </nav>`,
    PAGER: `    <nav class="doc-pager" aria-label="${T.previous} / ${T.next}">\n      <a class="glass-panel" href="${link(prev)}" rel="prev"><small>← ${T.previous}</small><strong>${name(prev)}</strong></a>\n      <a class="glass-panel" href="${link(next)}" rel="next"><small>${T.next} →</small><strong>${name(next)}</strong></a>\n    </nav>`,
  };
};

/* YAML examples: keys and comments in colour (the HTML is already escaped by marked) */
const highlightYaml = (html: string) => html.replace(/<pre><code class="language-yaml">([\s\S]*?)<\/code><\/pre>/g, (m, code) => `<pre><code class="language-yaml">${code
  .split('\n').map((line) => line
    .replace(/^(\s*(?:- )?)([\w.-]+):/, '$1<span class="k">$2</span>:')
    .replace(/(^|\s)(#\s.*)$/, '$1<span class="c">$2</span>'))
  .join('\n')}</code></pre>`);

export const pageHtml = (c, template, version, lang: Lang = 'en') => {
  const rendered = new marked.Renderer();
  const link = rendered.link.bind(rendered);
  rendered.link = (t) => link({ ...t, href: siteLink(t.href, lang) });
  const html = marked.parse(pageCard(c, lang), { renderer: rendered, async: false });
  const esc = (v) => String(v).replace(/[&<>"]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
  const replaceIn = {
    TITLE: esc(`Glasshaus · ${inLang(lang, c.name)}`), DESCRIPTION: esc(inLang(lang, c.description)), TAG: c.tag, VERSION: version, CONTENT: highlightYaml(html).replace(/<table>/g, '<div class="table-scroll"><table>').replace(/<\/table>/g, '</table></div>'), PAGE: pageOf(c.tag),
    ...pageNavigation(c, lang),
  };
  return template.replace(/\{\{([A-Z]+)\}\}/g, (m, k) => (k in replaceIn ? replaceIn[k] : m));
};

/* The pages of all cards: { 'cards/<name>/index.html': html, 'fr/cards/<name>/index.html': html } */
export const generatePages = (templates: Record<Lang, string>, version) => Object.fromEntries(catalog.flatMap((c) => [
  [`${pageOf(c.tag)}index.html`, pageHtml(c, templates.en, version, 'en')],
  [`fr/${pageOf(c.tag)}index.html`, pageHtml(c, templates.fr, version, 'fr')],
]));

/* The site's catalog.js file: gallery, card list and configurator, taken from the info files */
export const siteCatalog = (lang: Lang = 'en') => {
  const l = (text) => inLang(lang, text);
  const gallery = showcaseImages().filter((i) => i.showcase !== false).map((i) => ({
    name: l(i.caption), tag: i.card.tag, img: i.file, narrow: !!i.narrow, text: l(i.tagline || i.card.description), yaml: i.example || i.card.example, page: pageOf(i.card.tag),
  }));
  const cardCfgs = catalog.map((c) => ({ name: l(c.name), tag: c.tag, text: l(c.description), page: pageOf(c.tag) }));
  const config = catalog.filter((c) => c.configurator).map((c) => `  [${JSON.stringify(c.tag)}, ${JSON.stringify(c.name)}, ${c.configurator.toString()}],`);
  // French site: the French version of the configurator's labels, applied by site/configurator.js
  const translations = lang === 'fr' ? `// French labels of the configurator (scripts/lib/docs-fr.ts)
window.GLASSHAUS_TRANSLATIONS = ${JSON.stringify(Object.fromEntries(configuratorTexts().map((t) => [t, fr(t)])), null, 1)};
` : '';
  return `// Generated by scripts/build-site.ts from the cards' info (src/cards/<name>/info.ts)
window.GLASSHAUS_CATALOG = ${JSON.stringify({ gallery, cardCfgs }, null, 1)};
${translations}// Configurator settings, formatted by configurator.js: [tag, name, info function]
window.GLASSHAUS_CONFIGURATOR_CARDS = [
${config.join('\n')}
];
`;
};

/* Every text shown by the configurator: card names, field labels, labels of choice lists */
export const configuratorTexts = () => {
  const recorder = Object.fromEntries(['ent', 'txt', 'yes', 'num', 'multi'].map((k) => [k, (n, label) => ({ label })]));
  return [...new Set(catalog.filter((c) => c.configurator).flatMap((c) => [c.name,
    ...c.configurator(recorder as any).fields.flatMap((f: any) => [f.label, ...(f.opts || []).map((o) => o[1])])]))].filter(Boolean);
};
