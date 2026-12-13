// Showcase site configurator: the settings offered for each card.
// They are written in each card's info ("configurator" field of src/cards/<name>/info.ts);
// scripts/build-site.ts gathers them in catalog.js (GLASSHAUS_CONFIGURATOR_CARDS), loaded right before this file.
// Same option names as the Home Assistant visual editor: `npm test` (scripts/check-consistency.ts) checks
// that each setting really exists in the card's editor.
{
  const ent = (n, label, dom, extra = {}) => ({ n, label, k: 'entity', dom, ...extra });
  const txt = (n, label, extra = {}) => ({ n, label, k: 'text', ...extra });
  const yes = (n, label, def = false) => ({ n, label, k: 'bool', def });
  const num = (n, label, min, max, extra = {}) => ({ n, label, k: 'num', min, max, ...extra });
  const multi = (n, label, dom, extra = {}) => ({ n, label, k: 'multi', dom, full: true, ...extra });
  const helpers = { ent, txt, yes, num, multi };
  // Display order: each info's "position", then the other cards
  window.GLASSHAUS_CONFIGURATOR = (window.GLASSHAUS_CONFIGURATOR_CARDS || [])
    .map(([type, name, settings]) => ({ type, name, ...settings(helpers) }))
    .sort((a, b) => (a.position ?? Infinity) - (b.position ?? Infinity));
}
