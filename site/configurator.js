// Showcase site configurator: the settings offered for each card.
// They are written in each card's info ("configurator" field of src/cards/<name>/info.ts);
// scripts/build-site.ts gathers them in catalog.js (GLASSHAUS_CONFIGURATOR_CARDS), loaded right before this file.
// On the French site, fr/catalog.js also holds GLASSHAUS_TRANSLATIONS: the French version of each label (from scripts/lib/docs-fr.ts).
// Same option names as the Home Assistant visual editor: `npm test` (scripts/check-consistency.ts) checks
// that each setting really exists in the card's editor.
{
  const translations = window.GLASSHAUS_TRANSLATIONS || {};
  const tr = (text) => translations[text] ?? text;
  const ent = (n, label, dom, extra = {}) => ({ n, label: tr(label), k: 'entity', dom, ...extra });
  const txt = (n, label, extra = {}) => ({ n, label: tr(label), k: 'text', ...extra });
  const yes = (n, label, def = false) => ({ n, label: tr(label), k: 'bool', def });
  const num = (n, label, min, max, extra = {}) => ({ n, label: tr(label), k: 'num', min, max, ...extra });
  const multi = (n, label, dom, extra = {}) => ({ n, label: tr(label), k: 'multi', dom, full: true, ...extra });
  // Choice lists ("select" and "checks" fields): their label and those of their options
  const translated = (settings) => ({ ...settings, fields: settings.fields.map((f) => (f.opts ? { ...f, label: tr(f.label), opts: f.opts.map(([v, label, ...rest]) => [v, tr(label), ...rest]) } : f)) });
  const helpers = { ent, txt, yes, num, multi };
  // Display order: each info's "position", then the other cards
  window.GLASSHAUS_CONFIGURATOR = (window.GLASSHAUS_CONFIGURATOR_CARDS || [])
    .map(([type, name, settings]) => ({ type, name: tr(name), ...translated(settings(helpers)) }))
    .sort((a, b) => (a.position ?? Infinity) - (b.position ?? Infinity));
}
