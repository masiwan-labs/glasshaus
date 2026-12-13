// Animations des cards pour la galerie du README : chaque card apparaît, puis montre son geste (glisser, appui)
// et ses micro-animations. Deux versions : Midnight (visiteurs de GitHub en mode sombre) et Frost (mode clair).
// Sortie : docs/images/anim/<fichier>-midnight.webp et -frost.webp, pour la première image de chaque fiche.
// Lancer : npm run images (après npm run build) ; il faut ffmpeg. Navigateur facultatif : CHROME_PATH=…
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { chromium } from 'playwright';
import catalogue from '../src/catalogue.ts';
import { configImage, ouvrirDemo, poserCard } from './lib/page-demo.ts';

const sortie = new URL('../docs/images/anim/', import.meta.url);
rmSync(sortie, { recursive: true, force: true });
mkdirSync(sortie, { recursive: true });
const tmp = new URL('../docs/images/tmp-anim/', import.meta.url);
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const THEMES = [['Glass Midnight', 'midnight'], ['Glass Frost', 'frost']];
const IPS = 12; // images par seconde

let total = 0;
for (const c of catalogue) {
  const i = c.images?.[0];
  if (!i) continue;
  const cfg = await configImage({ ...i, card: c });
  const largeur = i.largeur || 420;
  for (const [theme, suffixe] of THEMES) {
    rmSync(tmp, { recursive: true, force: true });
    mkdirSync(tmp, { recursive: true });
    const { page, context } = await ouvrirDemo(browser, { width: largeur + 120, height: 900 }, { theme, animations: true, echelle: 2 });
    await page.evaluate(() => (window as any).__glassDemo.navigate('/maison/accueil'));
    await page.waitForTimeout(400);
    let n = 0;
    const cadre = page.locator('#cadre');
    const photo = async (fois = 1) => {
      for (let k = 0; k < fois; k += 1) {
        await cadre.screenshot({ path: new URL(`f${String(n).padStart(4, '0')}.png`, tmp).pathname });
        n += 1;
      }
    };
    await page.evaluate(() => { document.querySelector('.view').innerHTML = '<div id="cadre" style="width:1px;height:1px"></div>'; });
    await poserCard(page, cfg, largeur);
    await photo(10); // apparition
    const b = await page.locator('#cadre > *').boundingBox();
    const g = i.geste;
    if (g?.type === 'glisser') {
      const y = b.y + b.height * (g.y ?? 0.6);
      await page.mouse.move(b.x + b.width * 0.75, y);
      await page.mouse.down();
      for (let k = 0; k <= 10; k += 1) { await page.mouse.move(b.x + b.width * (0.75 - 0.6 * (k / 10)), y); await photo(); }
      for (let k = 0; k <= 10; k += 1) { await page.mouse.move(b.x + b.width * (0.15 + 0.6 * (k / 10)), y); await photo(); }
      await page.mouse.up();
      await photo(12);
    } else if (g?.type === 'appui') {
      const point = [b.x + b.width * (g.x ?? 0.5), b.y + b.height * (g.y ?? 0.5)] as const;
      await page.mouse.click(...point);
      await photo(14);
      await page.mouse.click(...point); // retour à l'état de départ : la boucle se raccorde
      await photo(14);
    } else {
      await photo(24); // micro-animations seules (météo, égaliseur…)
    }
    await context.close();
    const fichier = new URL(`${i.fichier}-${suffixe}.webp`, sortie).pathname;
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(IPS), '-i', new URL('f%04d.png', tmp).pathname,
      '-c:v', 'libwebp_anim', '-loop', '0', '-quality', '70', '-compression_level', '6', fichier]);
    total += statSync(fichier).size;
  }
}
rmSync(tmp, { recursive: true, force: true });
await browser.close();
console.log(`Animations du README : ${readdirSync(sortie).length} fichiers, ${(total / 1e6).toFixed(1)} Mo`);
