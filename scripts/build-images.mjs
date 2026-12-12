// Génère les images du README à partir de la démo : image d'en-tête (trois thèmes sur téléphone),
// vue desktop, animation (glisser pour régler puis panneau de détails) et une capture par card.
// Lancer : npm run images (après npm run build). Navigateur facultatif : CHROME_PATH=/usr/bin/google-chrome
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const racine = new URL('../', import.meta.url);
const sortie = new URL('docs/images/', racine);
const cardsDir = new URL('cards/', sortie);
mkdirSync(cardsDir, { recursive: true });
const demo = new URL('demo/glass-cards-demo.html', racine).href;
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const HEURE = new Date('2026-06-20T10:30:00');
const THEMES = [['Glass Midnight', 'Midnight'], ['Glass Frost', 'Frost'], ['Glass Pastel', 'Pastel']];

// Une page de démo prête : heure fixe (images identiques d'une fois sur l'autre), journée, animations coupées.
async function ouvrir(viewport, { format = 'mobile', theme = 'Glass Midnight', animations = false } = {}) {
  const context = await browser.newContext({
    viewport, deviceScaleFactor: animations ? 1 : 2, reducedMotion: animations ? 'no-preference' : 'reduce',
  });
  const page = await context.newPage();
  await page.clock.install({ time: HEURE });
  await page.goto(demo);
  await page.click(`button[data-layout="${format}"]`);
  await page.click(`button[data-theme="${theme}"]`);
  if (await page.isChecked('#night')) await page.click('#night');
  await page.evaluate(() => {
    document.querySelector('.bar')?.remove(); // barre d'outils de la démo
    // Prénom neutre dans la salutation des images publiques
    const trouver = (r) => [...r.querySelectorAll('*')].flatMap((el) => [el, ...(el.shadowRoot ? trouver(el.shadowRoot) : [])]);
    const hass = trouver(document).map((el) => el._hass).find(Boolean);
    if (hass) { hass.user = { ...hass.user, name: 'Alex' }; window.__glassHass = hass; }
    window.__glassDemo.navigate(window.__glassDemo.path);
  });
  await page.waitForTimeout(300);
  return { page, context };
}
const vue = async (page, p) => { await page.evaluate((x) => window.__glassDemo.navigate(`/maison/${x}`), p); await page.waitForTimeout(600); };
const png = (buf) => `data:image/png;base64,${buf.toString('base64')}`;

/* 1. En-tête : l'accueil sur téléphone dans les trois thèmes */
const ecrans = [];
for (const [theme, nom] of THEMES) {
  const { page, context } = await ouvrir({ width: 390, height: 820 }, { theme });
  await vue(page, 'accueil');
  ecrans.push([nom, await page.screenshot()]);
  await context.close();
}
{
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 }, deviceScaleFactor: 1.5 });
  await page.setContent(`<!doctype html><html><head><style>
    body{margin:0;height:760px;display:flex;align-items:center;justify-content:center;gap:44px;font-family:system-ui,sans-serif;
      background:radial-gradient(circle at 20% 15%,#2b3a63 0,transparent 45%),radial-gradient(circle at 85% 90%,#6b4a2b 0,transparent 40%),#0d1322}
    figure{margin:0;text-align:center;color:#e8ecf5;font-size:20px;font-weight:600;letter-spacing:.3px}
    .tel{width:330px;height:640px;border-radius:44px;padding:9px;background:#05070c;box-shadow:0 30px 60px rgba(0,0,0,.45),0 0 0 1px rgba(255,255,255,.12)}
    .tel img{width:100%;height:100%;object-fit:cover;object-position:top;border-radius:36px;display:block}
    figcaption{margin-top:18px;opacity:.85}
  </style></head><body>${ecrans.map(([nom, b]) => `<figure><div class="tel"><img src="${png(b)}"></div><figcaption>${nom}</figcaption></figure>`).join('')}</body></html>`);
  await page.waitForTimeout(300);
  await page.screenshot({ path: new URL('apercu-themes.png', sortie).pathname });
  await page.close();
}

/* 2. Vue desktop */
{
  const { page, context } = await ouvrir({ width: 1440, height: 900 }, { format: 'desktop' });
  await vue(page, 'accueil');
  const buf = await page.screenshot();
  await context.close();
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await p.setContent(`<body style="margin:0"><img src="${png(buf)}" style="width:1440px;height:900px;display:block"></body>`);
  await p.screenshot({ path: new URL('apercu-desktop.png', sortie).pathname });
  await p.close();
}

/* 3. Animation : glisser pour régler une lumière, puis appui long → panneau de détails.
   Images capturées une à une (pas de vidéo), assemblées en GIF par ffmpeg. */
{
  const tmp = new URL('tmp-gif/', sortie);
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp, { recursive: true });
  const { page, context } = await ouvrir({ width: 390, height: 700 }, { animations: true });
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
  let n = 0;
  const photo = async (fois = 1) => {
    for (let i = 0; i < fois; i += 1) {
      await page.screenshot({ path: new URL(`f${String(n).padStart(4, '0')}.png`, tmp).pathname });
      n += 1;
    }
  };
  await vue(page, 'salon');
  const tuile = await page.evaluateHandle(() => {
    const trouver = (r) => [...r.querySelectorAll('*')].flatMap((el) => (el.localName === 'glass-tile-card' ? [el] : []).concat(el.shadowRoot ? trouver(el.shadowRoot) : []));
    return trouver(document).find((t) => t._config?.entity === 'light.lampe_salon');
  });
  await tuile.evaluate((t) => t.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(800);
  await photo(8);
  const b = await tuile.boundingBox();
  const y = b.y + b.height * 0.6;
  await page.mouse.move(b.x + b.width * 0.75, y);
  await page.mouse.down();
  for (let i = 0; i <= 14; i += 1) { await page.mouse.move(b.x + b.width * (0.75 - 0.6 * (i / 14)), y); await photo(); }
  for (let i = 0; i <= 14; i += 1) { await page.mouse.move(b.x + b.width * (0.15 + 0.7 * (i / 14)), y); await photo(); }
  await page.mouse.up();
  await photo(8);
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(650);
  await page.mouse.up();
  for (let i = 0; i < 14; i += 1) { await page.waitForTimeout(40); await photo(); }
  await photo(16);
  await context.close();
  const gif = new URL('demo-interactions.gif', sortie).pathname;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '12', '-i', new URL('f%04d.png', tmp).pathname, '-vf',
    'scale=320:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=sierra2_4a', gif]);
  rmSync(tmp, { recursive: true, force: true });
}

/* 4. Galerie : chaque card seule, avec la configuration du tableau de bord */
const dash = JSON.parse(readFileSync(new URL('demo/dashboard.js', racine), 'utf8').replace(/^[\s\S]*?window\.GLASS_DASHBOARD = /, '').replace(/;\s*$/, ''));
const toutes = dash.views.flatMap((v) => v.cards[0].cards);
const premiere = (type, test = () => true) => toutes.find((c) => c.type === `custom:glass-${type}-card` && test(c));
const GALERIE = [
  ['header', premiere('header'), 400],
  ['chips', premiere('chips'), 420],
  ['weather', premiere('weather'), 420],
  ['media', premiere('media'), 420],
  ['tile', { type: 'custom:glass-tile-card', entity: 'light.lampe_salon', icon: 'mdi:floor-lamp-outline' }, 200],
  ['tile-thermostat', { type: 'custom:glass-tile-card', entity: 'climate.salon' }, 200],
  ['room', premiere('room'), 420],
  ['scenes', premiere('scenes'), 420],
  ['graph', premiere('graph'), 420],
  ['alerts', premiere('alerts'), 420],
  ['transport', premiere('transport'), 420],
  ['nav', { ...premiere('nav'), floating: false }, 420],
];
{
  const { page, context } = await ouvrir({ width: 900, height: 900 });
  await page.evaluate(() => window.__glassDemo.navigate('/maison/accueil'));
  for (const [nom, cfg, largeur] of GALERIE) {
    await page.evaluate(([c, w]) => {
      const hass = window.__glassHass;
      const view = document.querySelector('.view');
      view.innerHTML = `<div id="cadre" style="width:${w}px;padding:20px;box-sizing:content-box"></div>`;
      const el = document.createElement(c.type.replace('custom:', ''));
      el.setConfig({ ...c, span: undefined, mobile_span: undefined, row_span: undefined });
      document.getElementById('cadre').appendChild(el);
      el.hass = hass;
    }, [cfg, largeur]);
    await page.waitForTimeout(500);
    await page.locator('#cadre').screenshot({ path: new URL(`${nom}.png`, cardsDir).pathname });
  }
  await context.close();
}

await browser.close();
writeFileSync(new URL('LISEZMOI.txt', sortie), 'Images générées par scripts/build-images.mjs (npm run images) : ne pas modifier à la main.\n');
console.log(`Images du README générées : en-tête, desktop, animation et ${GALERIE.length} cards`);
