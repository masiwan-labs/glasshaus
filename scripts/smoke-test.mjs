// Test de la démo dans un vrai navigateur : chaque vue et chaque thème s'affichent sans erreur,
// et un panneau de détails s'ouvre. Chemin du navigateur facultatif : CHROME_PATH=/usr/bin/google-chrome
import { chromium } from 'playwright';

const demo = new URL('../demo/glass-cards-demo.html', import.meta.url).href;
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const erreurs = [];

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  const page = await browser.newPage({ viewport });
  page.on('pageerror', (e) => erreurs.push(`${viewport.width}px : ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push(`${viewport.width}px : ${m.text()}`); });
  await page.goto(demo);
  await page.waitForTimeout(400);

  const vues = await page.evaluate(() => window.GLASS_DASHBOARD.views.map((v) => v.path));
  for (const vue of vues) {
    await page.evaluate((p) => window.__glassDemo.navigate(`/maison/${p}`), vue);
    await page.waitForTimeout(250);
    const vides = await page.evaluate(() => {
      const trouver = (racine) => [...racine.querySelectorAll('*')].flatMap((el) =>
        (/^glass-.*-card$/.test(el.localName) ? [el] : []).concat(el.shadowRoot ? trouver(el.shadowRoot) : []));
      const toutes = trouver(document.querySelector('.view'));
      return { total: toutes.length, sansRendu: toutes.filter((c) => !c.shadowRoot || !c.shadowRoot.innerHTML.trim()).map((c) => c.localName) };
    });
    if (!vides.total) erreurs.push(`Vue « ${vue} » vide`);
    if (vides.sansRendu.length) erreurs.push(`Vue « ${vue} » : cards sans rendu (${[...new Set(vides.sansRendu)].join(', ')})`);
  }

  for (const theme of ['Glass Frost', 'Glass Pastel', 'Glass Midnight']) {
    await page.click(`[data-theme="${theme}"]`);
    await page.waitForTimeout(100);
  }

  await page.evaluate(() => {
    window.__glassDemo.navigate('/maison/accueil');
    const hass = document.querySelector('.view > *').hass;
    window.GlassCards.openPopup(hass, 'light.lampe_salon', document.body);
  });
  await page.waitForTimeout(400);
  const popup = await page.evaluate(() => !!document.querySelector('glass-popup')?.shadowRoot?.innerHTML.trim());
  if (!popup) erreurs.push(`${viewport.width}px : le panneau de détails ne s'ouvre pas`);
  await page.close();
}

await browser.close();
if (erreurs.length) { erreurs.forEach((e) => console.error(`✗ ${e}`)); process.exit(1); }
console.log('✓ Démo : toutes les vues et thèmes s\'affichent, panneau de détails OK (mobile et desktop)');
