// Génère dashboard/glass-dashboard.yaml (à coller dans Home Assistant) et demo/dashboard.js
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
import yaml from 'js-yaml';
import source from '../dashboard/dashboard.mjs';

/* dashboard.mjs est écrit en grille « Mise en page » (plus simple à lire) ; on le range en vues en sections
   avec la même conversion que l'assistant de démarrage, pour que chaque card se déplace et se modifie dans Home Assistant. */
const ctx = { domainOf: (id) => String(id || '').split('.')[0] };
vm.runInNewContext(`${readFileSync(new URL('../src/cards/setup/generateur.js', import.meta.url), 'utf8')}\nthis.convertirTableau = convertirTableau; this.compterCards = compterCards;`, ctx);
const dash = JSON.parse(JSON.stringify(ctx.convertirTableau(source)));

const head = `# Tableau de bord « Maison » — Glass Cards
# Fichier généré par scripts/build-dashboard.mjs à partir de dashboard/dashboard.mjs.
# Collez-le dans : tableau de bord › ⋮ › Modifier › ⋮ › Éditeur de configuration brute.
# Remplacez ensuite les identifiants d'entités par les vôtres (voir docs/INSTALLATION.md).\n\n`;
writeFileSync(new URL('../dashboard/glass-dashboard.yaml', import.meta.url), head + yaml.dump(dash, { lineWidth: 140, noRefs: true }));
writeFileSync(new URL('../demo/dashboard.js', import.meta.url), `// Généré par scripts/build-dashboard.mjs\nwindow.GLASS_DASHBOARD = ${JSON.stringify(dash)};\n// Le même, avec l'ancienne Mise en page : la démo de l'assistant propose de le convertir\nwindow.GLASS_DASHBOARD_ANCIEN = ${JSON.stringify(source)};\n`);
const n = ctx.compterCards(dash) + dash.views.filter((v) => v.footer).length;
const ents = new Set(JSON.stringify(dash).match(/"[a-z_]+\.[a-z0-9_]+"/g).map((s) => s.slice(1, -1)).filter((s) => !s.startsWith('custom') && !s.startsWith('mdi')));
console.log(`Dashboard : ${dash.views.length} vues, ${n} cards, ${ents.size} entités.`);
writeFileSync(new URL('../dashboard/entites.txt', import.meta.url), [...ents].sort().join('\n') + '\n');
