// Génère themes/glass-themes.yaml (pour Home Assistant) et demo/themes.js (pour la page de démo)
// à partir d'une seule source. Lancer : node scripts/build-themes.mjs
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const THEMES = {
  'Glass Midnight': {
    dark: true,
    wall: 'radial-gradient(circle at 15% 8%, #2c4f86 0, transparent 45%), radial-gradient(circle at 95% 42%, #7a4a2e 0, transparent 40%), radial-gradient(circle at 10% 80%, #1d5a5a 0, transparent 45%), #0c1322',
    base: '#0c1322',
    gc: {
      glass: 'rgba(255,255,255,.07)', stroke: 'rgba(255,255,255,.14)', highlight: 'rgba(255,255,255,.18)', shadow: 'rgba(0,0,0,.35)',
      text: '#f4f6fb', muted: 'rgba(236,240,250,.68)', chip: 'rgba(255,255,255,.12)', button: 'rgba(255,255,255,.10)', 'button-text': '#f4f6fb',
      on: '#f2c46d', 'on-text': '#2a1d05', warm: 'rgba(242,180,90,.28)', ok: 'rgba(70,190,130,.30)', 'ok-icon': '#7be3a6',
      heat: 'rgba(240,110,70,.30)', 'heat-icon': '#ff9c78', cool: 'rgba(90,160,240,.28)', 'cool-icon': '#8cc4ff',
      accent: '#7cc4ff', 'accent-text': '#0c1322', 'media-glow': 'rgba(242,160,90,.35)', 'art-tint': 'rgba(8,12,24,.18)', 'popup-background': 'rgba(16,22,38,.78)',
    },
  },
  'Glass Frost': {
    dark: false,
    wall: 'radial-gradient(circle at 10% 5%, #cfe0f5 0, transparent 45%), radial-gradient(circle at 95% 45%, #f3dccb 0, transparent 42%), radial-gradient(circle at 15% 85%, #d4ece6 0, transparent 45%), #eef1f6',
    base: '#eef1f6',
    gc: {
      glass: 'rgba(255,255,255,.55)', stroke: 'rgba(255,255,255,.85)', highlight: 'rgba(255,255,255,.9)', shadow: 'rgba(60,80,120,.12)',
      text: '#1b2233', muted: '#55607a', chip: 'rgba(255,255,255,.75)', button: 'rgba(255,255,255,.8)', 'button-text': '#1b2233',
      on: '#f4b740', 'on-text': '#3a2600', warm: 'rgba(244,183,64,.22)', ok: 'rgba(60,170,110,.16)', 'ok-icon': '#1f8a52',
      heat: 'rgba(240,110,70,.18)', 'heat-icon': '#d2502a', cool: 'rgba(60,130,220,.16)', 'cool-icon': '#2f6fde',
      accent: '#2f6fde', 'accent-text': '#ffffff', 'media-glow': 'rgba(244,170,90,.30)', 'art-tint': 'rgba(255,255,255,.04)', 'popup-background': 'rgba(246,248,252,.82)',
    },
  },
  'Glass Pastel': {
    dark: false,
    wall: 'radial-gradient(circle at 20% 10%, #e6e9f8 0, transparent 45%), radial-gradient(circle at 90% 50%, #c9c3ee 0, transparent 45%), radial-gradient(circle at 20% 90%, #b9c6f0 0, transparent 50%), #dcdcf2',
    base: '#dcdcf2',
    gc: {
      glass: 'rgba(150,150,190,.28)', stroke: 'rgba(255,255,255,.45)', highlight: 'rgba(255,255,255,.5)', shadow: 'rgba(70,70,130,.12)',
      text: '#3a3d55', muted: '#5f6280', chip: 'rgba(255,255,255,.6)', button: '#2e3040', 'button-text': '#f2f2f8',
      on: '#e9c9b8', 'on-text': '#5a3a2a', warm: 'rgba(233,201,184,.45)', ok: 'rgba(130,165,135,.55)', 'ok-icon': '#3f6b48',
      heat: 'rgba(233,170,150,.40)', 'heat-icon': '#b65a3c', cool: 'rgba(150,175,230,.40)', 'cool-icon': '#4a5fa8',
      accent: '#5b5fa8', 'accent-text': '#ffffff', 'media-glow': 'rgba(233,180,160,.45)', 'art-tint': 'rgba(255,255,255,.08)', 'popup-background': 'rgba(222,222,244,.84)',
    },
  },
};

const haVars = (t) => ({
  'lovelace-background': t.wall,
  'primary-background-color': t.base,
  'secondary-background-color': t.base,
  'card-background-color': t.gc.glass,
  'ha-card-background': t.gc.glass,
  'ha-card-border-radius': '28px',
  'ha-card-border-color': t.gc.stroke,
  'ha-card-box-shadow': 'none',
  'primary-text-color': t.gc.text,
  'secondary-text-color': t.gc.muted,
  'primary-color': t.gc.accent,
  'accent-color': t.gc.on,
  'app-header-background-color': 'transparent',
  'app-header-text-color': t.gc.text,
  'sidebar-background-color': t.base,
  'sidebar-text-color': t.gc.text,
  'sidebar-icon-color': t.gc.muted,
  'divider-color': t.gc.stroke,
  'state-icon-color': t.gc.text,
  'paper-item-icon-color': t.gc.text,
  ...Object.fromEntries(Object.entries(t.gc).map(([k, v]) => [`gc-${k}`, v])),
});

const q = (v) => `"${String(v).replace(/"/g, '\\"')}"`;
const block = (vars, indent) => Object.entries(vars).map(([k, v]) => `${indent}${k}: ${q(v)}`).join('\n');

let yaml = `# Thèmes Glass Cards pour Home Assistant\n# Fichier généré par scripts/build-themes.mjs (joint à chaque release).\n\n`;
for (const [name, t] of Object.entries(THEMES)) yaml += `${name}:\n${block(haVars(t), '  ')}\n\n`;
yaml += `# Bascule automatique : Frost le jour, Midnight la nuit (selon le mode clair/sombre de l'appareil)\nGlass Auto:\n  modes:\n    light:\n${block(haVars(THEMES['Glass Frost']), '      ')}\n    dark:\n${block(haVars(THEMES['Glass Midnight']), '      ')}\n`;
mkdirSync(new URL('../themes/', import.meta.url), { recursive: true });
writeFileSync(new URL('../themes/glass-themes.yaml', import.meta.url), yaml);

const demo = Object.fromEntries(Object.entries(THEMES).map(([n, t]) => [n, haVars(t)]));
const demoDir = new URL('../demo/', import.meta.url);
if (existsSync(demoDir)) writeFileSync(new URL('themes.js', demoDir), `// Généré par scripts/build-themes.mjs\nwindow.GLASS_THEMES = ${JSON.stringify(demo, null, 2)};\n`);
console.log('Thèmes générés :', Object.keys(THEMES).join(', '));
