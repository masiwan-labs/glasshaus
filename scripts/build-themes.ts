// Generates themes/glasshaus-themes.yaml (for Home Assistant) and demo/themes.js (for the demo page)
// from a single source. Run: node scripts/build-themes.ts
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const THEMES = {
  'Glasshaus Midnight': {
    dark: true,
    wall: 'radial-gradient(circle at 15% 8%, #2c4f86 0, transparent 45%), radial-gradient(circle at 95% 42%, #7a4a2e 0, transparent 40%), radial-gradient(circle at 10% 80%, #1d5a5a 0, transparent 45%), #0c1322',
    base: '#0c1322',
    // HA's native surfaces (menus, dialogs, lists, settings): opaque to stay readable.
    surface: '#172036', divider: 'rgba(255,255,255,.12)', header: 'rgba(12,19,34,.86)',
    gc: {
      glass: 'rgba(255,255,255,.07)', stroke: 'rgba(255,255,255,.14)', highlight: 'rgba(255,255,255,.18)', shadow: 'rgba(0,0,0,.35)',
      text: '#f4f6fb', muted: 'rgba(236,240,250,.68)', chip: 'rgba(255,255,255,.12)', button: 'rgba(255,255,255,.10)', 'button-text': '#f4f6fb',
      on: '#f2c46d', 'on-text': '#2a1d05', warm: 'rgba(242,180,90,.28)', ok: 'rgba(70,190,130,.30)', 'ok-icon': '#7be3a6',
      heat: 'rgba(240,110,70,.30)', 'heat-icon': '#ff9c78', cool: 'rgba(90,160,240,.28)', 'cool-icon': '#8cc4ff',
      accent: '#7cc4ff', 'accent-text': '#0c1322', 'media-glow': 'rgba(242,160,90,.35)', 'art-tint': 'rgba(8,12,24,.18)', 'popup-background': 'rgba(16,22,38,.78)',
    },
  },
  'Glasshaus Frost': {
    dark: false,
    wall: 'radial-gradient(circle at 10% 5%, #cfe0f5 0, transparent 45%), radial-gradient(circle at 95% 45%, #f3dccb 0, transparent 42%), radial-gradient(circle at 15% 85%, #d4ece6 0, transparent 45%), #eef1f6',
    base: '#eef1f6',
    surface: '#fbfcfe', divider: 'rgba(27,34,51,.12)', header: 'rgba(238,241,246,.88)',
    gc: {
      glass: 'rgba(255,255,255,.55)', stroke: 'rgba(255,255,255,.85)', highlight: 'rgba(255,255,255,.9)', shadow: 'rgba(60,80,120,.12)',
      text: '#1b2233', muted: '#55607a', chip: 'rgba(255,255,255,.75)', button: 'rgba(255,255,255,.8)', 'button-text': '#1b2233',
      on: '#f4b740', 'on-text': '#3a2600', warm: 'rgba(244,183,64,.22)', ok: 'rgba(60,170,110,.16)', 'ok-icon': '#1f8a52',
      heat: 'rgba(240,110,70,.18)', 'heat-icon': '#d2502a', cool: 'rgba(60,130,220,.16)', 'cool-icon': '#2f6fde',
      accent: '#2f6fde', 'accent-text': '#ffffff', 'media-glow': 'rgba(244,170,90,.30)', 'art-tint': 'rgba(255,255,255,.04)', 'popup-background': 'rgba(246,248,252,.82)',
    },
  },
  'Glasshaus Pastel': {
    dark: false,
    wall: 'radial-gradient(circle at 20% 10%, #e6e9f8 0, transparent 45%), radial-gradient(circle at 90% 50%, #c9c3ee 0, transparent 45%), radial-gradient(circle at 20% 90%, #b9c6f0 0, transparent 50%), #dcdcf2',
    base: '#dcdcf2',
    surface: '#eeeefa', divider: 'rgba(58,61,85,.14)', header: 'rgba(220,220,242,.88)',
    gc: {
      glass: 'rgba(150,150,190,.28)', stroke: 'rgba(255,255,255,.45)', highlight: 'rgba(255,255,255,.5)', shadow: 'rgba(70,70,130,.12)',
      text: '#3a3d55', muted: '#5f6280', chip: 'rgba(255,255,255,.6)', button: '#2e3040', 'button-text': '#f2f2f8',
      on: '#e9c9b8', 'on-text': '#5a3a2a', warm: 'rgba(233,201,184,.45)', ok: 'rgba(130,165,135,.55)', 'ok-icon': '#3f6b48',
      heat: 'rgba(233,170,150,.40)', 'heat-icon': '#b65a3c', cool: 'rgba(150,175,230,.40)', 'cool-icon': '#4a5fa8',
      accent: '#5b5fa8', 'accent-text': '#ffffff', 'media-glow': 'rgba(233,180,160,.45)', 'art-tint': 'rgba(255,255,255,.08)', 'popup-background': 'rgba(222,222,244,.84)',
    },
  },
  'Glasshaus Aurora': {
    dark: true,
    wall: 'radial-gradient(circle at 18% 8%, #1f7a63 0, transparent 46%), radial-gradient(circle at 92% 38%, #5b3a9e 0, transparent 44%), radial-gradient(circle at 12% 88%, #0e5a6b 0, transparent 46%), #0a0f1c',
    base: '#0a0f1c',
    surface: '#141c2e', divider: 'rgba(255,255,255,.12)', header: 'rgba(10,15,28,.86)',
    gc: {
      glass: 'rgba(255,255,255,.08)', stroke: 'rgba(255,255,255,.15)', highlight: 'rgba(255,255,255,.18)', shadow: 'rgba(0,0,0,.35)',
      text: '#eef6f3', muted: 'rgba(230,242,238,.70)', chip: 'rgba(255,255,255,.12)', button: 'rgba(255,255,255,.10)', 'button-text': '#eef6f3',
      on: '#8ef0c4', 'on-text': '#06291c', warm: 'rgba(142,240,196,.24)', ok: 'rgba(70,190,130,.30)', 'ok-icon': '#7be3a6',
      heat: 'rgba(240,110,70,.30)', 'heat-icon': '#ff9c78', cool: 'rgba(130,140,250,.28)', 'cool-icon': '#aeb8ff',
      accent: '#b89bff', 'accent-text': '#140a2e', 'media-glow': 'rgba(184,155,255,.35)', 'art-tint': 'rgba(8,12,24,.18)', 'popup-background': 'rgba(14,20,34,.80)',
    },
  },
  'Glasshaus Dune': {
    dark: false,
    wall: 'radial-gradient(circle at 12% 6%, #f6e7cc 0, transparent 46%), radial-gradient(circle at 92% 46%, #e6c39b 0, transparent 44%), radial-gradient(circle at 18% 90%, #f3ece0 0, transparent 46%), #efe4d2',
    base: '#efe4d2',
    surface: '#fbf7f0', divider: 'rgba(46,38,28,.12)', header: 'rgba(239,228,210,.88)',
    gc: {
      glass: 'rgba(255,252,246,.55)', stroke: 'rgba(255,255,255,.80)', highlight: 'rgba(255,255,255,.9)', shadow: 'rgba(90,64,30,.12)',
      text: '#2e261c', muted: '#665846', chip: 'rgba(255,255,255,.7)', button: '#2e261c', 'button-text': '#fbf6ee',
      on: '#e0a457', 'on-text': '#2b1904', warm: 'rgba(224,164,87,.24)', ok: 'rgba(90,150,90,.16)', 'ok-icon': '#3d7a3a',
      heat: 'rgba(214,100,60,.18)', 'heat-icon': '#b4471f', cool: 'rgba(70,120,170,.16)', 'cool-icon': '#2f5f94',
      accent: '#7a5a30', 'accent-text': '#ffffff', 'media-glow': 'rgba(224,164,87,.32)', 'art-tint': 'rgba(255,255,255,.04)', 'popup-background': 'rgba(250,244,234,.84)',
    },
  },
  'Glasshaus Graphite': {
    dark: true,
    wall: 'radial-gradient(circle at 15% 8%, #2c2c30 0, transparent 50%), radial-gradient(circle at 90% 60%, #1f1f22 0, transparent 45%), #111112',
    base: '#111112',
    surface: '#1c1c1e', divider: 'rgba(255,255,255,.10)', header: 'rgba(17,17,18,.88)',
    gc: {
      glass: 'rgba(255,255,255,.05)', stroke: 'rgba(255,255,255,.11)', highlight: 'rgba(255,255,255,.14)', shadow: 'rgba(0,0,0,.40)',
      text: '#f2f2f3', muted: 'rgba(240,240,242,.64)', chip: 'rgba(255,255,255,.10)', button: '#f2f2f3', 'button-text': '#111112',
      on: '#f2f2f3', 'on-text': '#111112', warm: 'rgba(255,255,255,.14)', ok: 'rgba(255,255,255,.12)', 'ok-icon': '#9fdcb6',
      heat: 'rgba(255,140,100,.20)', 'heat-icon': '#ffab8c', cool: 'rgba(140,180,240,.18)', 'cool-icon': '#a9c8f5',
      accent: '#c9c9cc', 'accent-text': '#111112', 'media-glow': 'rgba(255,255,255,.18)', 'art-tint': 'rgba(0,0,0,.20)', 'popup-background': 'rgba(24,24,26,.84)',
    },
  },
  'Glasshaus Sage': {
    dark: false,
    wall: 'radial-gradient(circle at 14% 8%, #eef2e6 0, transparent 46%), radial-gradient(circle at 92% 44%, #c3d5bb 0, transparent 44%), radial-gradient(circle at 16% 90%, #d6e3d0 0, transparent 46%), #e4eadf',
    base: '#e4eadf',
    surface: '#f5f7f2', divider: 'rgba(34,48,30,.12)', header: 'rgba(228,234,223,.88)',
    gc: {
      glass: 'rgba(255,255,255,.50)', stroke: 'rgba(255,255,255,.82)', highlight: 'rgba(255,255,255,.9)', shadow: 'rgba(50,70,40,.12)',
      text: '#22301e', muted: '#536150', chip: 'rgba(255,255,255,.7)', button: '#22301e', 'button-text': '#f4f7f1',
      on: '#9cc487', 'on-text': '#14240c', warm: 'rgba(156,196,135,.30)', ok: 'rgba(80,140,80,.16)', 'ok-icon': '#2f6b2c',
      heat: 'rgba(214,110,70,.18)', 'heat-icon': '#b04a22', cool: 'rgba(70,120,170,.16)', 'cool-icon': '#2f5f94',
      accent: '#4f7a45', 'accent-text': '#ffffff', 'media-glow': 'rgba(156,196,135,.40)', 'art-tint': 'rgba(255,255,255,.04)', 'popup-background': 'rgba(238,242,233,.84)',
    },
  },
};

// The "glass" transparency is reserved for dashboard cards (ha-card-background and --gh-*).
// Everything HA draws itself (dialogs, dropdown menus, lists, sidebar, editors)
// relies on card-background-color: it gets an opaque colour to stay readable.
// '#rrggbb' -> 'r, g, b', to tint Home Assistant's own surfaces with a theme colour
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ');

const haVars = (t) => ({
  'lovelace-background': t.wall,
  'primary-background-color': t.base,
  'secondary-background-color': t.base,
  'card-background-color': t.surface,
  'ha-card-background': t.gc.glass,
  'ha-card-border-radius': '28px',
  'ha-card-border-color': t.gc.stroke,
  'ha-card-box-shadow': 'none',
  'primary-text-color': t.gc.text,
  'secondary-text-color': t.gc.muted,
  'primary-color': t.gc.accent,
  'accent-color': t.gc.on,
  'app-header-background-color': t.header,
  'app-header-backdrop-filter': 'blur(20px) saturate(160%)',
  'app-header-text-color': t.gc.text,
  'app-theme-color': t.base,
  'sidebar-background-color': t.base,
  'sidebar-text-color': t.gc.text,
  'sidebar-icon-color': t.gc.muted,
  'divider-color': t.divider,
  'state-icon-color': t.gc.text,
  'paper-item-icon-color': t.gc.text,
  // Home Assistant's own screens (header, tabs, dialogs, settings, fields): the same glass,
  // without giving up readability (menus and lists keep the opaque card-background-color).
  'app-header-border-bottom': `1px solid ${t.divider}`,
  'ha-tab-indicator-color': t.gc.on,
  'sidebar-selected-text-color': t.gc.text,
  'sidebar-selected-icon-color': t.gc.on,
  'ha-dialog-surface-background': t.gc['popup-background'],
  'ha-dialog-surface-backdrop-filter': 'blur(30px) saturate(160%)',
  'ha-dialog-border-radius': '28px',
  'dialog-box-shadow': `0 24px 64px -12px ${t.gc.shadow}`,
  'mdc-dialog-scrim-color': `rgba(${rgb(t.base)}, ${t.dark ? '.6' : '.45'})`,
  'ha-dialog-scrim-backdrop-filter': 'blur(6px)',
  'dialog-backdrop-filter': 'blur(6px)',
  'ha-card-border-width': '1px',
  'input-fill-color': `rgba(${rgb(t.gc.text)}, .06)`,
  'input-disabled-fill-color': `rgba(${rgb(t.gc.text)}, .03)`,
  'mdc-text-field-fill-color': `rgba(${rgb(t.gc.text)}, .06)`,
  'input-idle-line-color': t.divider,
  'input-outlined-idle-border-color': t.divider,
  'ha-color-surface-default': t.surface,
  ...Object.fromEntries(Object.entries(t.gc).map(([k, v]) => [`gh-${k}`, v])),
});

const q = (v) => `"${String(v).replace(/"/g, '\\"')}"`;
const block = (vars, indent) => Object.entries(vars).map(([k, v]) => `${indent}${k}: ${q(v)}`).join('\n');

// Each theme declares its mode (light or dark): HA then also sets its own elements
// (fields, switches, code editor…) to the right mode, instead of leaving them light under Midnight.
// The variables stay at the top level so the theme also works when it is picked for a single view.
const mode = (t) => (t.dark ? 'dark' : 'light');
let yaml = `# Glasshaus themes for Home Assistant\n# File generated by scripts/build-themes.ts (attached to every release).\n\n`;
for (const [name, t] of Object.entries(THEMES)) {
  yaml += `${name}:\n${block(haVars(t), '  ')}\n  modes:\n    ${mode(t)}:\n      primary-background-color: ${q(t.base)}\n\n`;
}
yaml += `# Automatic switch: Frost by day, Midnight by night (following the device's light/dark mode)\nGlasshaus Auto:\n  modes:\n    light:\n${block(haVars(THEMES['Glasshaus Frost']), '      ')}\n    dark:\n${block(haVars(THEMES['Glasshaus Midnight']), '      ')}\n`;
mkdirSync(new URL('../themes/', import.meta.url), { recursive: true });
writeFileSync(new URL('../themes/glasshaus-themes.yaml', import.meta.url), yaml);

const demo = Object.fromEntries(Object.entries(THEMES).map(([n, t]) => [n, haVars(t)]));
const demoDir = new URL('../demo/', import.meta.url);
if (existsSync(demoDir)) writeFileSync(new URL('themes.js', demoDir), `// Generated by scripts/build-themes.ts\nwindow.GLASSHAUS_THEMES = ${JSON.stringify(demo, null, 2)};\n`);
console.log('Themes generated:', Object.keys(THEMES).join(', '));
