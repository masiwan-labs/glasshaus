// Vignettes de la galerie du README, toutes de la même taille, en Midnight : la card centrée sur le fond du thème,
// son nom et son accroche dessous. Une card dont la capture a un « geste » (fiche : glisser, appui) est animée,
// en boucle sans saut ; les autres sont fixes.
// Sortie : docs/images/vignettes/<card>.webp (animée ou fixe). Lancer : npm run images (après npm run build).
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { chromium } from 'playwright';
import catalogue from '../src/catalogue.ts';
import { slugDe } from './lib/docs.ts';
import { configImage, ouvrirDemo, poserCard } from './lib/page-demo.ts';

const LARGEUR = 400, HAUTEUR = 280; // taille d'une vignette (px CSS ; images à l'échelle 2)
const sortie = new URL('../docs/images/vignettes/', import.meta.url);
rmSync(sortie, { recursive: true, force: true });
mkdirSync(sortie, { recursive: true });
const tmp = new URL('../docs/images/tmp-vignettes/', import.meta.url);
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});

let total = 0;
for (const c of catalogue) {
  const i = c.images?.[0];
  if (!i) continue;
  const cfg = await configImage({ ...i, card: c });
  const { page, context } = await ouvrirDemo(browser, { width: 900, height: 900 }, { theme: 'Glasshaus Midnight', animations: !!i.geste, echelle: 2 });
  await page.evaluate(() => (window as any).__glassDemo.navigate('/maison/accueil'));
  await page.waitForTimeout(400);
  await poserCard(page, cfg, i.largeur || 420);
  // La vignette : fond du thème, coins arrondis, card réduite si besoin pour tenir, nom et accroche
  await page.evaluate(({ w, h, nom, accroche }) => {
    const style = document.createElement('style');
    style.textContent = 'html,body{background:transparent!important}';
    document.head.append(style);
    const cadre = document.getElementById('cadre');
    const tuile = document.createElement('div');
    tuile.id = 'tuile';
    tuile.style.cssText = `width:${w}px;height:${h}px;border-radius:26px;overflow:hidden;display:flex;flex-direction:column;box-sizing:border-box;
      background:radial-gradient(circle at 18% 12%,#2b3a63 0,transparent 55%),radial-gradient(circle at 88% 95%,#6b4a2b 0,transparent 50%),#0d1322;
      box-shadow:inset 0 0 0 1px rgba(255,255,255,.10);font-family:Manrope,'Segoe UI',system-ui,sans-serif;color:#e8ecf5`;
    const zone = document.createElement('div');
    zone.style.cssText = 'flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:18px 18px 0';
    const texte = document.createElement('div');
    texte.style.cssText = 'padding:12px 22px 18px';
    texte.innerHTML = '<div style="font-size:17px;font-weight:700;letter-spacing:.2px"></div><div style="font-size:12.5px;opacity:.68;margin-top:3px;line-height:1.35"></div>';
    (texte.children[0] as HTMLElement).textContent = nom;
    (texte.children[1] as HTMLElement).textContent = accroche;
    cadre.parentElement.append(tuile);
    tuile.append(zone, texte);
    zone.append(cadre);
    cadre.style.padding = '0';
    const place = zone.getBoundingClientRect();
    const enLargeur = (place.width - 36) / cadre.offsetWidth, enHauteur = (place.height - 18) / cadre.offsetHeight;
    if (enHauteur < 0.6) {
      // Card très haute (assistant) : on en montre le haut, lisible, qui s'efface vers le bas
      cadre.style.zoom = String(Math.min(1, enLargeur));
      zone.style.cssText += ';align-items:flex-start;overflow:hidden;-webkit-mask-image:linear-gradient(#000 65%,transparent);mask-image:linear-gradient(#000 65%,transparent)';
    } else cadre.style.zoom = String(Math.min(1, enLargeur, enHauteur));
  }, { w: LARGEUR, h: HAUTEUR, nom: c.nom, accroche: i.accroche || c.description });
  await page.waitForTimeout(1200); // apparition terminée : une boucle commence sur la card posée
  const tuile = page.locator('#tuile');
  const nom = slugDe(c.tag);
  const g = i.geste;
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp, { recursive: true });
  let n = 0;
  const photo = async (fois = 1) => {
    for (let k = 0; k < fois; k += 1) {
      await tuile.screenshot({ path: new URL(`f${String(n).padStart(4, '0')}.png`, tmp).pathname, omitBackground: true });
      n += 1;
    }
  };
  const b = await page.locator('#cadre > *').boundingBox();
  if (!g) {
    await photo(); // sans geste : une vignette fixe
  } else if (g.type === 'glisser') {
    const y = b.y + b.height * (g.y ?? 0.6);
    const glisser = async (de: number, a: number, etapes: number, photographier: boolean) => {
      for (let k = 0; k <= etapes; k += 1) { await page.mouse.move(b.x + b.width * (de + (a - de) * (k / etapes)), y); if (photographier) await photo(); }
    };
    // Valeur de départ = valeur d'arrivée (le doigt finit là où il a commencé) : la boucle se raccorde sans saut
    await page.mouse.move(b.x + b.width * 0.8, y);
    await page.mouse.down();
    await glisser(0.8, 0.75, 2, false);
    await page.mouse.up();
    await page.waitForTimeout(600);
    await photo(6);
    await page.mouse.down();
    await glisser(0.75, 0.15, 10, true);
    await glisser(0.15, 0.75, 10, true);
    await page.mouse.up();
    await page.waitForTimeout(400);
    await photo(6);
  } else {
    const point = [b.x + b.width * (g.x ?? 0.5), b.y + b.height * (g.y ?? 0.5)] as const;
    await photo(6);
    await page.mouse.click(...point);
    await photo(14);
    await page.mouse.click(...point); // retour à l'état de départ : la boucle se raccorde
    await photo(10);
  }
  await context.close();
  const fichier = new URL(`${nom}.webp`, sortie).pathname;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '12', '-i', new URL('f%04d.png', tmp).pathname,
    ...(n > 1 ? ['-c:v', 'libwebp_anim', '-loop', '0'] : ['-c:v', 'libwebp', '-frames:v', '1']), '-quality', '82', '-compression_level', '6', fichier]);
  total += statSync(fichier).size;
}
rmSync(tmp, { recursive: true, force: true });
await browser.close();
console.log(`Vignettes du README : ${readdirSync(sortie).length} cards, ${(total / 1e6).toFixed(1)} Mo`);
