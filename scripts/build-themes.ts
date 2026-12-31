// Generates themes/glasshaus-themes.yaml (for Home Assistant) and demo/themes.js (for the demo page)
// from a single source. Run: node scripts/build-themes.ts
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { THEMES as LIST } from '../src/core/theme-list.ts';

// Looks drawn by hand, one by one
const DRAWN = {
  midnight: {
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
  frost: {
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
  pastel: {
    dark: false,
    wall: 'radial-gradient(circle at 20% 10%, #e6e9f8 0, transparent 45%), radial-gradient(circle at 90% 50%, #c9c3ee 0, transparent 45%), radial-gradient(circle at 20% 90%, #b9c6f0 0, transparent 50%), #dcdcf2',
    base: '#dcdcf2',
    surface: '#eeeefa', divider: 'rgba(58,61,85,.14)', header: 'rgba(220,220,242,.88)',
    gc: {
      glass: 'rgba(255,255,255,.42)', stroke: 'rgba(255,255,255,.7)', highlight: 'rgba(255,255,255,.8)', shadow: 'rgba(70,70,130,.12)',
      text: '#3a3d55', muted: '#565977', chip: 'rgba(255,255,255,.6)', button: 'rgba(255,255,255,.8)', 'button-text': '#3a3d55',
      on: '#e8ac92', 'on-text': '#4a2a1a', warm: 'rgba(232,172,146,.34)', ok: 'rgba(130,165,135,.55)', 'ok-icon': '#3f6b48',
      heat: 'rgba(233,170,150,.40)', 'heat-icon': '#b65a3c', cool: 'rgba(150,175,230,.40)', 'cool-icon': '#4a5fa8',
      accent: '#5b5fa8', 'accent-text': '#ffffff', 'media-glow': 'rgba(233,180,160,.45)', 'art-tint': 'rgba(255,255,255,.08)', 'popup-background': 'rgba(222,222,244,.84)',
    },
  },
  aurora: {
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
  dune: {
    dark: false,
    wall: 'radial-gradient(circle at 12% 6%, #f6e7cc 0, transparent 46%), radial-gradient(circle at 92% 46%, #e6c39b 0, transparent 44%), radial-gradient(circle at 18% 90%, #f3ece0 0, transparent 46%), #efe4d2',
    base: '#efe4d2',
    surface: '#fbf7f0', divider: 'rgba(46,38,28,.12)', header: 'rgba(239,228,210,.88)',
    gc: {
      glass: 'rgba(255,252,246,.55)', stroke: 'rgba(255,255,255,.80)', highlight: 'rgba(255,255,255,.9)', shadow: 'rgba(90,64,30,.12)',
      text: '#2e261c', muted: '#665846', chip: 'rgba(255,255,255,.7)', button: 'rgba(255,255,255,.8)', 'button-text': '#2e261c',
      on: '#e0a457', 'on-text': '#2b1904', warm: 'rgba(224,164,87,.24)', ok: 'rgba(90,150,90,.16)', 'ok-icon': '#3d7a3a',
      heat: 'rgba(214,100,60,.18)', 'heat-icon': '#b4471f', cool: 'rgba(70,120,170,.16)', 'cool-icon': '#2f5f94',
      accent: '#7a5a30', 'accent-text': '#ffffff', 'media-glow': 'rgba(224,164,87,.32)', 'art-tint': 'rgba(255,255,255,.04)', 'popup-background': 'rgba(250,244,234,.84)',
    },
  },
  graphite: {
    dark: true,
    wall: 'radial-gradient(circle at 15% 8%, #2c2c30 0, transparent 50%), radial-gradient(circle at 90% 60%, #1f1f22 0, transparent 45%), #111112',
    base: '#111112',
    surface: '#1c1c1e', divider: 'rgba(255,255,255,.10)', header: 'rgba(17,17,18,.88)',
    gc: {
      glass: 'rgba(255,255,255,.05)', stroke: 'rgba(255,255,255,.11)', highlight: 'rgba(255,255,255,.14)', shadow: 'rgba(0,0,0,.40)',
      text: '#f2f2f3', muted: 'rgba(240,240,242,.64)', chip: 'rgba(255,255,255,.10)', button: 'rgba(255,255,255,.10)', 'button-text': '#f2f2f3',
      on: '#f2f2f3', 'on-text': '#111112', warm: 'rgba(255,255,255,.14)', ok: 'rgba(255,255,255,.12)', 'ok-icon': '#9fdcb6',
      heat: 'rgba(255,140,100,.20)', 'heat-icon': '#ffab8c', cool: 'rgba(140,180,240,.18)', 'cool-icon': '#a9c8f5',
      accent: '#c9c9cc', 'accent-text': '#111112', 'media-glow': 'rgba(255,255,255,.18)', 'art-tint': 'rgba(0,0,0,.20)', 'popup-background': 'rgba(24,24,26,.84)',
    },
  },
  sage: {
    dark: false,
    wall: 'radial-gradient(circle at 14% 8%, #eef2e6 0, transparent 46%), radial-gradient(circle at 92% 44%, #c3d5bb 0, transparent 44%), radial-gradient(circle at 16% 90%, #d6e3d0 0, transparent 46%), #e4eadf',
    base: '#e4eadf',
    surface: '#f5f7f2', divider: 'rgba(34,48,30,.12)', header: 'rgba(228,234,223,.88)',
    gc: {
      glass: 'rgba(255,255,255,.50)', stroke: 'rgba(255,255,255,.82)', highlight: 'rgba(255,255,255,.9)', shadow: 'rgba(50,70,40,.12)',
      text: '#22301e', muted: '#536150', chip: 'rgba(255,255,255,.7)', button: 'rgba(255,255,255,.8)', 'button-text': '#22301e',
      on: '#9cc487', 'on-text': '#14240c', warm: 'rgba(156,196,135,.30)', ok: 'rgba(80,140,80,.16)', 'ok-icon': '#2f6b2c',
      heat: 'rgba(214,110,70,.18)', 'heat-icon': '#b04a22', cool: 'rgba(70,120,170,.16)', 'cool-icon': '#2f5f94',
      accent: '#4f7a45', 'accent-text': '#ffffff', 'media-glow': 'rgba(156,196,135,.40)', 'art-tint': 'rgba(255,255,255,.04)', 'popup-background': 'rgba(238,242,233,.84)',
    },
  },
};


/* The other looks only give their own colours: the glass itself is shared */
const glow = ([a, b, c], base) => `radial-gradient(circle at 14% 8%, ${a} 0, transparent 46%), radial-gradient(circle at 92% 44%, ${b} 0, transparent 44%), radial-gradient(circle at 16% 90%, ${c} 0, transparent 46%), ${base}`;
const rgba = (hex, a) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',')},${a})`;
const light = (c) => ({
  dark: false, wall: glow(c.glows, c.base), base: c.base, surface: c.surface, divider: rgba(c.text, '.12'), header: rgba(c.base, '.88'),
  gc: {
    glass: 'rgba(255,255,255,.52)', stroke: 'rgba(255,255,255,.78)', highlight: 'rgba(255,255,255,.9)', shadow: rgba(c.text, '.12'),
    text: c.text, muted: c.muted, chip: 'rgba(255,255,255,.7)', button: 'rgba(255,255,255,.8)', 'button-text': c.text,
    on: c.on, 'on-text': c.onText, warm: rgba(c.on, '.28'), ok: 'rgba(60,150,95,.18)', 'ok-icon': '#1d6b3f',
    heat: 'rgba(225,95,55,.18)', 'heat-icon': '#a83c17', cool: 'rgba(60,115,200,.16)', 'cool-icon': '#2a579c',
    accent: c.accent, 'accent-text': '#ffffff', 'media-glow': rgba(c.on, '.36'), 'art-tint': 'rgba(255,255,255,.04)', 'popup-background': rgba(c.surface, '.86'),
  },
});
const dark = (c) => ({
  dark: true, wall: glow(c.glows, c.base), base: c.base, surface: c.surface, divider: 'rgba(255,255,255,.12)', header: rgba(c.base, '.86'),
  gc: {
    glass: 'rgba(255,255,255,.07)', stroke: 'rgba(255,255,255,.14)', highlight: 'rgba(255,255,255,.18)', shadow: 'rgba(0,0,0,.35)',
    text: c.text, muted: rgba(c.text, '.82'), chip: 'rgba(255,255,255,.12)', button: 'rgba(255,255,255,.11)', 'button-text': c.text,
    on: c.on, 'on-text': c.onText, warm: rgba(c.on, '.24'), ok: 'rgba(70,190,130,.28)', 'ok-icon': '#8ce8b2',
    heat: 'rgba(240,110,70,.28)', 'heat-icon': '#ffb199', cool: 'rgba(100,160,245,.26)', 'cool-icon': '#a6cfff',
    accent: c.accent, 'accent-text': c.base, 'media-glow': rgba(c.on, '.32'), 'art-tint': rgba(c.base, '.18'), 'popup-background': rgba(c.surface, '.82'),
  },
});
/* Every theme is a palette with two looks: Home Assistant shows the one matching the device's mode,
   or the one picked in the device's profile. */
const mix = (a, b, k) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;
const luminance = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
/** The colour, darkened just enough to stand out by `least` on `back`: the same step off red, green and blue keeps
    it as soft as it was, where a stronger tint would look harsh */
const legible = (colour, back, least) => {
  const darker = (n) => `#${[1, 3, 5].map((i) => Math.max(0, parseInt(colour.slice(i, i + 2), 16) - n).toString(16).padStart(2, '0')).join('')}`;
  let n = 0;
  while (n < 255 && contrast(darker(n), back) < least) n += 1;
  return darker(n);
};
/* Buttons are glass on every look: what is on must stand out, never what is off. */
/* What stands out inside a card. On a dark look white does it: circles, tracks and lines are a lighter glass.
   On a light look white on white does not show: circles and buttons stay white with a thin edge in a faint tint of the
   text, lines and tracks take that tint too. */
const inside = (t) => {
  if (t.dark) return { ...t, gc: { ...t.gc, line: t.gc.stroke, ring: 'transparent', track: t.gc.chip, 'on-icon': t.gc.on } };
  const { gc } = t;
  const back = mix(mix(t.base, '#ffffff', 0.5), gc.text, 0.07); // the least favourable: a tinted area on the glass of a card
  return { ...t, gc: {
    ...gc, line: rgba(gc.text, '.16'), ring: rgba(gc.text, '.14'), track: rgba(gc.text, '.12'),
    // Icons and words in colour: 3 to 1 for the drawings, 4.5 to 1 for what is also written
    'on-icon': legible(gc.on, back, 3),
    ...Object.fromEntries(['ok-icon', 'heat-icon', 'cool-icon'].map((k) => [k, legible(gc[k], back, 4.5)])),
  } };
};
const graphiteLight = light({ base: '#ececee', glows: ['#fafafa', '#d6d6da', '#f3f3f4'], surface: '#fafafa', text: '#18181a', muted: '#56565b', on: '#1c1c1e', onText: '#f5f5f6', accent: '#3a3a3e' });
const THEMES = {
  'Glasshaus Midnight': { light: DRAWN.frost, dark: DRAWN.midnight },
  'Glasshaus Graphite': {
    // What is on is black: a lighter tint than the other palettes keeps the tiles airy
    light: { ...graphiteLight, gc: { ...graphiteLight.gc, warm: 'rgba(28,28,30,.12)', 'media-glow': 'rgba(28,28,30,.14)' } },
    dark: DRAWN.graphite,
  },
  'Glasshaus Aurora': {
    light: light({ base: '#e0f3ec', glows: ['#a6ecd0', '#cdbbf8', '#b2e2ee'], surface: '#f5fbf9', text: '#142e2a', muted: '#435d58', on: '#4fd3a0', onText: '#03291b', accent: '#6a41c4' }),
    dark: DRAWN.aurora,
  },
  'Glasshaus Dune': {
    light: DRAWN.dune,
    dark: dark({ base: '#221a12', glows: ['#66472a', '#6b4526', '#4a3c2e'], surface: '#30261c', text: '#fbf3e8', on: '#f0bb76', onText: '#2b1904', accent: '#e8bd85' }),
  },
  'Glasshaus Sage': {
    light: DRAWN.sage,
    dark: dark({ base: '#171e15', glows: ['#3f5637', '#34503f', '#4d5232'], surface: '#232c20', text: '#f1f6ee', on: '#b5d8a2', onText: '#14240c', accent: '#b0d39e' }),
  },
  'Glasshaus Pastel': {
    light: DRAWN.pastel,
    dark: dark({ base: '#1c1b2b', glows: ['#4a4674', '#5b4672', '#3a4a78'], surface: '#29283b', text: '#f0effa', on: '#e9c9b8', onText: '#3d2518', accent: '#bcb8f2' }),
  },
  'Glasshaus Blossom': {
    light: light({ base: '#f7e3e8', glows: ['#fdeef0', '#f3c6d3', '#f6dccf'], surface: '#fdf6f8', text: '#3b2530', muted: '#6e5361', on: '#f2a7bb', onText: '#3f1322', accent: '#a03f62' }),
    dark: dark({ base: '#241a20', glows: ['#5c3f4e', '#4b3a58', '#574038'], surface: '#30242b', text: '#faeef2', on: '#f5b8c8', onText: '#3b1523', accent: '#f2a9bf' }),
  },
  'Glasshaus Sky': {
    light: light({ base: '#dfeaf7', glows: ['#f1f7fd', '#b9d6f2', '#d5dcf6'], surface: '#f5f9fd', text: '#1f2f42', muted: '#4c5f75', on: '#93c5f0', onText: '#0b2740', accent: '#2f659b' }),
    dark: dark({ base: '#18202b', glows: ['#38536f', '#41456c', '#30575f'], surface: '#232d3a', text: '#eef4fb', on: '#a9d3f7', onText: '#0e2740', accent: '#9ccaf2' }),
  },
  'Glasshaus Mint': {
    light: light({ base: '#dcf1ea', glows: ['#f0faf6', '#b0e2d3', '#cfe9ee'], surface: '#f3fbf8', text: '#17332c', muted: '#456259', on: '#86d9be', onText: '#06301f', accent: '#1f7159' }),
    dark: dark({ base: '#16211e', glows: ['#2f5a4e', '#2f5060', '#46583c'], surface: '#202e2a', text: '#ebf7f3', on: '#a4e6d0', onText: '#07301f', accent: '#97dfc6' }),
  },
  'Glasshaus Coral': {
    light: light({ base: '#ffc4ad', glows: ['#ffd98f', '#ff8fa8', '#ff9f7d'], surface: '#fff4ef', text: '#3d1512', muted: '#6b3630', on: '#ff6f52', onText: '#360a03', accent: '#b8293f' }),
    dark: dark({ base: '#260c17', glows: ['#9c302f', '#7f1d57', '#7a3a12'], surface: '#3a1622', text: '#fff1ee', on: '#ff8f70', onText: '#380c04', accent: '#ff9c93' }),
  },
  'Glasshaus Electric': {
    light: light({ base: '#bccbff', glows: ['#8fdcff', '#c9a0ff', '#8ea9ff'], surface: '#f3f5ff', text: '#141a4a', muted: '#383f78', on: '#5b7cff', onText: '#02061f', accent: '#3b34d1' }),
    dark: dark({ base: '#0c0d30', glows: ['#263dbb', '#6722b0', '#0a5682'], surface: '#191b4a', text: '#f0f2ff', on: '#7fe3ff', onText: '#04243a', accent: '#a9b5ff' }),
  },
  'Glasshaus Citrus': {
    light: light({ base: '#e9f09c', glows: ['#ffe45e', '#b4e45a', '#ffcf6b'], surface: '#fbfdea', text: '#28300a', muted: '#4c5620', on: '#ffc21f', onText: '#332300', accent: '#4d6a00' }),
    dark: dark({ base: '#101c0c', glows: ['#48610d', '#73560a', '#0b563e'], surface: '#1d2c17', text: '#f7fbe8', on: '#d9f04f', onText: '#222c00', accent: '#cbe85a' }),
  },
};

for (const t of Object.values(THEMES)) { t.light = inside(t.light); t.dark = inside(t.dark); }

// The "glass" transparency is reserved for dashboard cards (ha-card-background and --gh-*).
// Everything HA draws itself (dialogs, dropdown menus, lists, sidebar, editors)
// relies on card-background-color: it gets an opaque colour to stay readable.
const haVars = (t) => ({
  'lovelace-background': t.wall,
  'primary-background-color': t.base,
  'secondary-background-color': t.base,
  'card-background-color': t.surface,
  'ha-card-background': t.gc.glass,
  'ha-card-border-radius': '28px',
  'ha-card-border-color': t.gc.stroke,
  'ha-card-box-shadow': 'none',
  'ha-dialog-surface-background': t.surface,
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
  // HA's scroll bars (sidebar, settings, dialogs): a faint tint of the text instead of a grey bar
  'scrollbar-thumb-color': t.dark ? 'rgba(255,255,255,.22)' : 'rgba(20,28,45,.20)',
  'state-icon-color': t.gc.text,
  'paper-item-icon-color': t.gc.text,
  ...Object.fromEntries(Object.entries(t.gc).map(([k, v]) => [`gh-${k}`, v])),
});

const q = (v) => `"${String(v).replace(/"/g, '\\"')}"`;
const block = (vars, indent) => Object.entries(vars).map(([k, v]) => `${indent}${k}: ${q(v)}`).join('\n');

// Both looks live under "modes": HA picks one and also sets its own elements (fields, switches,
// code editor…) to light or dark.
let yaml = `# Glasshaus themes for Home Assistant: one palette each, with a light and a dark look following the device\n# File generated by scripts/build-themes.ts (attached to every release).\n\n`;
for (const [name, t] of Object.entries(THEMES)) {
  yaml += `${name}:\n  modes:\n    light:\n${block(haVars(t.light), '      ')}\n    dark:\n${block(haVars(t.dark), '      ')}\n\n`;
}
const names = Object.keys(THEMES).join(', ');
if (names !== LIST.map(([n]) => n).join(', ')) throw new Error('src/core/theme-list.ts and scripts/build-themes.ts must list the same themes, in the same order');
mkdirSync(new URL('../themes/', import.meta.url), { recursive: true });
writeFileSync(new URL('../themes/glasshaus-themes.yaml', import.meta.url), yaml);

const demo = Object.fromEntries(Object.entries(THEMES).map(([n, t]) => [n, { light: haVars(t.light), dark: haVars(t.dark) }]));
const demoDir = new URL('../demo/', import.meta.url);
if (existsSync(demoDir)) writeFileSync(new URL('themes.js', demoDir), `// Generated by scripts/build-themes.ts\nwindow.GLASSHAUS_THEMES = ${JSON.stringify(demo, null, 2)};\n`);
console.log('Themes generated:', names);
