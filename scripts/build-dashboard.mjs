// Génère dashboard/glass-dashboard.yaml (à coller dans Home Assistant) et demo/dashboard.js
import { writeFileSync } from 'node:fs';
import yaml from 'js-yaml';
import dash from '../dashboard/dashboard.mjs';

const head = `# Tableau de bord « Maison » — Glass Cards
# Fichier généré par scripts/build-dashboard.mjs à partir de dashboard/dashboard.mjs.
# Collez-le dans : tableau de bord › ⋮ › Modifier › ⋮ › Éditeur de configuration brute.
# Remplacez ensuite les identifiants d'entités par les vôtres (voir docs/INSTALLATION.md).\n\n`;
writeFileSync(new URL('../dashboard/glass-dashboard.yaml', import.meta.url), head + yaml.dump(dash, { lineWidth: 140, noRefs: true }));
writeFileSync(new URL('../demo/dashboard.js', import.meta.url), `// Généré par scripts/build-dashboard.mjs\nwindow.GLASS_DASHBOARD = ${JSON.stringify(dash)};\n`);
const n = dash.views.reduce((t, v) => t + v.cards[0].cards.length, 0);
const ents = new Set(JSON.stringify(dash).match(/"[a-z_]+\.[a-z0-9_]+"/g).map((s) => s.slice(1, -1)).filter((s) => !s.startsWith('custom') && !s.startsWith('mdi')));
console.log(`Dashboard : ${dash.views.length} vues, ${n} cards, ${ents.size} entités.`);
writeFileSync(new URL('../dashboard/entites.txt', import.meta.url), [...ents].sort().join('\n') + '\n');
