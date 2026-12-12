// Construit demo/icons.js (icônes MDI pour la démo hors Home Assistant), demo/entites-cards.js (fausses entités
// déclarées dans les fiches des cards, champ « demo ») et demo/glass-cards-demo.html (démo autonome en un seul fichier).
// Prérequis : npm install   (installe @mdi/js)
import { readFileSync, writeFileSync } from 'node:fs';
import * as mdi from '@mdi/js';
import catalogue from '../src/catalogue.mjs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const sources = read('dist/glass-cards.js') + read('demo/demo.js') + read('demo/dashboard.js') + read('demo/editeur.js');
const names = [...new Set([...sources.matchAll(/mdi:([a-z0-9-]+)/g)].map((m) => m[1]))].concat('circle-outline');
const camel = (n) => 'mdi' + n.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join('');
const icons = {};
const missing = [];
for (const n of names) { const p = mdi[camel(n)]; if (p) icons[n] = p; else missing.push(n); }
if (missing.length) console.warn('Icônes introuvables :', missing.join(', '));

const shim = `window.MDI = ${JSON.stringify(icons)};
customElements.define('ha-icon', class extends HTMLElement {
  static get observedAttributes() { return ['icon']; }
  connectedCallback() { this.draw(); }
  attributeChangedCallback() { this.draw(); }
  draw() {
    const n = (this.getAttribute('icon') || '').replace('mdi:', '');
    const d = window.MDI[n] || window.MDI['circle-outline'];
    this.style.display = 'inline-flex';
    this.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:var(--mdc-icon-size,24px);height:var(--mdc-icon-size,24px);display:block;fill:currentColor"><path d="' + d + '"/></svg>';
  }
});
`;
writeFileSync(new URL('demo/icons.js', root), `// Généré par scripts/build-demo.mjs — icônes Material Design Icons (licence Apache 2.0)\n${shim}`);

const entites = catalogue.flatMap((c) => c.demo || []);
writeFileSync(new URL('demo/entites-cards.js', root), `// Généré par scripts/build-demo.mjs depuis les fiches des cards (champ « demo »)\nwindow.GLASS_DEMO_ENTITES = ${JSON.stringify(entites, null, 1)};\n`);

let html = read('demo/index.html');
const inline = (src, code) => { html = html.replace(`<script src="${src}"></script>`, () => `<script>\n${code}\n</script>`); };
inline('icons.js', read('demo/icons.js'));
inline('themes.js', read('demo/themes.js'));
inline('../dist/glass-cards.js', read('dist/glass-cards.js'));
inline('dashboard.js', read('demo/dashboard.js'));
inline('entites-cards.js', read('demo/entites-cards.js'));
inline('demo.js', read('demo/demo.js'));
writeFileSync(new URL('demo/glass-cards-demo.html', root), html);
// Simulation de l'éditeur visuel, elle aussi en un seul fichier
let editeur = read('demo/editeur.html');
for (const [src, code] of [['icons.js', read('demo/icons.js')], ['themes.js', read('demo/themes.js')], ['../dist/glass-cards.js', read('dist/glass-cards.js')], ['editeur.js', read('demo/editeur.js')]]) {
  editeur = editeur.replace(`<script src="${src}"></script>`, () => `<script>\n${code}\n</script>`);
}
writeFileSync(new URL('demo/glass-cards-editeur.html', root), editeur);
console.log(`Démo générée : ${Object.keys(icons).length} icônes.`);
