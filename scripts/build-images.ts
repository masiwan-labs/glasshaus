// Génère les images du README à partir de la démo : image d'en-tête (trois thèmes sur téléphone),
// vue desktop, animation des gestes (appui, glisser, appui long, panneau de détails) et une capture par card.
// Lancer : npm run images (après npm run build). Navigateur facultatif : CHROME_PATH=/usr/bin/google-chrome
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { imagesVitrine } from './lib/docs.ts';
import { configImage, ouvrirDemo, poserCard } from './lib/page-demo.ts';

const racine = new URL('../', import.meta.url);
const sortie = new URL('docs/images/', racine);
const cardsDir = new URL('cards/', sortie);
mkdirSync(cardsDir, { recursive: true });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const THEMES = [['Glasshaus Midnight', 'Midnight'], ['Glasshaus Frost', 'Frost'], ['Glasshaus Pastel', 'Pastel']];
const ouvrir = (viewport, options = {}) => ouvrirDemo(browser, viewport, options);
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
  // Toute la vue : la fenêtre prend la hauteur de la page, pour que le fond et la barre de navigation (en pied de page) soient à leur place
  const { page, context } = await ouvrir({ width: 1440, height: 900 }, { format: 'desktop' });
  await vue(page, 'accueil');
  const hauteur = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.setViewportSize({ width: 1440, height: hauteur });
  await page.waitForTimeout(400);
  const buf = await page.screenshot();
  await context.close();
  const p = await browser.newPage({ viewport: { width: 1440, height: hauteur }, deviceScaleFactor: 1 });
  await p.setContent(`<body style="margin:0"><img src="${png(buf)}" style="width:1440px;height:${hauteur}px;display:block"></body>`);
  await p.screenshot({ path: new URL('apercu-desktop.png', sortie).pathname });
  await p.close();
}

/* 3. Animation « En action » : un doigt (rond blanc) fait les quatre gestes du README.
   Appui court pour allumer, glisser pour régler, appui long pour ouvrir le panneau de détails,
   choix d'une couleur dans le panneau, puis fermeture.
   Images capturées une à une (pas de vidéo), assemblées en GIF par ffmpeg. */
{
  const tmp = new URL('tmp-gif/', sortie);
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp, { recursive: true });
  const { page, context } = await ouvrir({ width: 390, height: 700 }, { animations: true });
  await page.evaluate(() => {
    document.documentElement.style.scrollBehavior = 'auto';
    const d = document.createElement('div');
    d.id = 'doigt';
    d.style.cssText = 'position:fixed;left:0;top:0;width:38px;height:38px;margin:-19px 0 0 -19px;border-radius:50%;'
      + 'background:rgba(255,255,255,.28);border:2px solid rgba(255,255,255,.85);box-shadow:0 4px 14px rgba(0,0,0,.35);'
      + 'pointer-events:none;z-index:2147483647;opacity:0;transition:none';
    document.body.appendChild(d);
  });
  let n = 0;
  const photo = async (fois = 1) => {
    for (let i = 0; i < fois; i += 1) {
      await page.screenshot({ path: new URL(`f${String(n).padStart(4, '0')}.png`, tmp).pathname });
      n += 1;
    }
  };
  // Le doigt suit la souris ; il rétrécit quand il appuie
  let pos = { x: 300, y: 640 };
  const doigt = (x, y, appui = false, visible = true) => page.evaluate(([x, y, appui, visible]) => {
    const d = document.getElementById('doigt');
    d.style.left = `${x}px`; d.style.top = `${y}px`;
    d.style.transform = appui ? 'scale(.78)' : 'none';
    d.style.opacity = visible ? '1' : '0';
  }, [x, y, appui, visible]);
  const aller = async (x, y, images = 6) => {
    const de = pos;
    for (let i = 1; i <= images; i += 1) {
      const t = i / images, e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      const p = { x: de.x + (x - de.x) * e, y: de.y + (y - de.y) * e };
      await page.mouse.move(p.x, p.y);
      await doigt(p.x, p.y);
      await photo();
    }
    pos = { x, y };
  };
  const appui = async (long = false) => {
    await doigt(pos.x, pos.y, true);
    await page.mouse.down();
    if (long) { for (let i = 0; i < 8; i += 1) { await page.waitForTimeout(80); await photo(); } }
    else await photo(2);
    await page.mouse.up();
    await doigt(pos.x, pos.y);
  };
  const trouver = (filtre) => page.evaluateHandle((source) => {
    const tous = (r) => [...r.querySelectorAll('*')].flatMap((el) => [el].concat(el.shadowRoot ? tous(el.shadowRoot) : []));
    return tous(document).find(new Function('el', `return ${source}`));
  }, filtre);
  const centre = async (el, fx = 0.5, fy = 0.5) => {
    const b = await el.boundingBox();
    return { x: b.x + b.width * fx, y: b.y + b.height * fy };
  };

  await vue(page, 'salon');
  const tuile = (id) => trouver(`el.localName === 'glasshaus-tile-card' && el._config?.entity === '${id}'`);
  const plafond = await tuile('light.salon_plafond');
  const lampe = await tuile('light.lampe_salon');
  await lampe.evaluate((t) => t.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(800);
  await doigt(pos.x, pos.y);
  await photo(8);

  // 1. Appui court : allume le plafonnier
  let c = await centre(plafond);
  await aller(c.x, c.y, 8);
  await appui();
  await photo(10);

  // 2. Glisser : règle le lampadaire, vers le bas puis vers le haut
  const b = await lampe.boundingBox();
  const y = b.y + b.height * 0.6;
  await aller(b.x + b.width * 0.75, y, 7);
  await doigt(pos.x, pos.y, true);
  await page.mouse.down();
  for (let i = 1; i <= 12; i += 1) { const x = b.x + b.width * (0.75 - 0.6 * (i / 12)); await page.mouse.move(x, y); await doigt(x, y, true); await photo(); }
  for (let i = 1; i <= 12; i += 1) { const x = b.x + b.width * (0.15 + 0.7 * (i / 12)); await page.mouse.move(x, y); await doigt(x, y, true); await photo(); }
  await page.mouse.up();
  pos = { x: b.x + b.width * 0.85, y };
  await doigt(pos.x, pos.y);
  await photo(6);

  // 3. Appui long : ouvre le panneau de détails
  await aller(b.x + b.width * 0.45, b.y + b.height * 0.45, 6);
  await appui(true);
  await photo(12);

  // 4. Dans le panneau : une couleur, puis fermer
  const rose = await trouver(`el.classList?.contains('sw') && el.dataset.sw === '4'`);
  c = await centre(rose);
  await aller(c.x, c.y, 8);
  await appui();
  await photo(12);
  const fermer = await trouver(`el.localName === 'button' && el.classList.contains('x') && el.getRootNode().host?.localName === 'glasshaus-popup'`);
  c = await centre(fermer);
  await aller(c.x, c.y, 8);
  await appui();
  await photo(8);
  await doigt(pos.x, pos.y, false, false);
  await photo(14);
  await context.close();
  const gif = new URL('demo-interactions.gif', sortie).pathname;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '12', '-i', new URL('f%04d.png', tmp).pathname, '-vf',
    'scale=320:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=sierra2_4a', gif]);
  rmSync(tmp, { recursive: true, force: true });
}

/* 4. Galerie : chaque card seule, avec la configuration de sa fiche (ou celle du tableau de bord) */
const GALERIE = await Promise.all(imagesVitrine().map(async (i) => [i.fichier, await configImage(i), i.largeur || 420]));
{
  const { page, context } = await ouvrir({ width: 900, height: 900 });
  await page.evaluate(() => window.__glassDemo.navigate('/maison/accueil'));
  for (const [nom, cfg, largeur] of GALERIE) {
    await poserCard(page, cfg, largeur);
    await page.waitForTimeout(500);
    await page.locator('#cadre').screenshot({ path: new URL(`${nom}.png`, cardsDir).pathname });
  }
  await context.close();
}

await browser.close();
writeFileSync(new URL('LISEZMOI.txt', sortie), 'Images générées par scripts/build-images.ts (npm run images) : ne pas modifier à la main.\n');
console.log(`Images du README générées : en-tête, desktop, animation et ${GALERIE.length} cards`);
