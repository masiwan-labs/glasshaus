// Test de la démo dans un vrai navigateur : chaque vue, dans chaque thème, en mobile et en desktop,
// s'affiche sans erreur, et un panneau de détails s'ouvre.
// Options : CHROME_PATH=/usr/bin/google-chrome (navigateur), CAPTURES=captures (dossier des captures d'écran),
// RAPPORT=rapport.md (résumé Markdown des tests).
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const demo = new URL('../demo/glasshaus-demo.html', import.meta.url).href;
const captures = process.env.CAPTURES;
if (captures) mkdirSync(captures, { recursive: true });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const erreurs = [];
const THEMES = ['Glasshaus Midnight', 'Glasshaus Frost', 'Glasshaus Pastel'];
const FORMATS: [string, { width: number; height: number }][] = [['mobile', { width: 390, height: 844 }], ['desktop', { width: 1440, height: 900 }]];
let vuesTestees = 0;
let nbCards = 0;
let vues = [];

for (const [format, viewport] of FORMATS) {
  const page = await browser.newPage({ viewport });
  page.on('pageerror', (e) => erreurs.push(`${format} : ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push(`${format} : ${m.text()}`); });
  await page.goto(demo);
  await page.click(`button[data-layout="${format}"]`);
  await page.waitForTimeout(400);
  vues = await page.evaluate(() => window.GLASS_DASHBOARD.views.map((v) => v.path));

  for (const theme of THEMES) {
    await page.click(`button[data-theme="${theme}"]`);
    for (const vue of vues) {
      await page.evaluate((p) => window.__glassDemo.navigate(`/maison/${p}`), vue);
      await page.waitForTimeout(250);
      const etat = await page.evaluate(() => {
        const trouver = (racine) => [...racine.querySelectorAll('*')].flatMap((el) =>
          (/^glasshaus-.*-card$/.test(el.localName) ? [el] : []).concat(el.shadowRoot ? trouver(el.shadowRoot) : []));
        const toutes = trouver(document.querySelector('.view'));
        return { total: toutes.length, sansRendu: toutes.filter((c) => !c.shadowRoot || !c.shadowRoot.innerHTML.trim()).map((c) => c.localName) };
      });
      vuesTestees += 1;
      if (theme === THEMES[0]) nbCards += etat.total;
      if (!etat.total) erreurs.push(`${format}, ${theme}, vue « ${vue} » : vide`);
      if (etat.sansRendu.length) erreurs.push(`${format}, ${theme}, vue « ${vue} » : cards sans rendu (${[...new Set(etat.sansRendu)].join(', ')})`);
      if (captures) {
        await page.waitForTimeout(900); // fin des animations d'apparition
        await page.screenshot({ path: `${captures}/${format}-${theme.split(' ')[1].toLowerCase()}-${vue}.png`, fullPage: true });
      }
    }
  }

  await page.click('button[data-theme="Glasshaus Midnight"]');
  await page.evaluate(() => {
    window.__glassDemo.navigate('/maison/accueil');
    const hass = document.querySelector('.view > *').hass;
    window.Glasshaus.openPopup(hass, 'light.lampe_salon', document.body);
  });
  await page.waitForTimeout(600);
  const popup = await page.evaluate(() => !!document.querySelector('glasshaus-popup')?.shadowRoot?.innerHTML.trim());
  if (!popup) erreurs.push(`${format} : le panneau de détails ne s'ouvre pas`);
  else if (captures) await page.screenshot({ path: `${captures}/${format}-midnight-panneau-lumiere.png` });

  // Assistant de démarrage : les trois étapes, la création, puis le tableau de bord généré s'affiche
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  await page.click('#assistant');
  const etape = (sel) => page.locator(`glasshaus-setup-card ${sel}`).click();
  try {
    await etape('[data-go="1"]'); await etape('[data-go="2"]');
    if (captures) await page.screenshot({ path: `${captures}/${format}-midnight-assistant-style.png`, fullPage: true });
    await etape('[data-go="3"]'); await etape('[data-creer]');
    await page.locator('glasshaus-setup-card [data-ouvrir]').waitFor({ timeout: 5000 });
    await etape('[data-ouvrir]');
    await page.waitForTimeout(400);
    const genere = await page.evaluate(() => ({ sections: document.querySelectorAll('.view .sv .sec').length, nav: document.querySelectorAll('.view .pied glasshaus-nav-card').length }));
    if (!genere.sections) erreurs.push(`${format} : le tableau de bord généré par l'assistant ne s'affiche pas`);
    else if (!genere.nav) erreurs.push(`${format} : la barre de navigation n'est pas dans le pied de page`);
    else if (captures) await page.screenshot({ path: `${captures}/${format}-assistant-tableau-genere.png`, fullPage: true });
    // Conversion d'un tableau de bord fait avec l'ancienne Mise en page
    await page.click('#assistant');
    await page.locator('glasshaus-setup-card [data-convertir]').click({ timeout: 5000 });
    await page.locator('glasshaus-setup-card [data-ouvrir-conv]').click({ timeout: 5000 });
    await page.waitForTimeout(400);
    const converti = await page.evaluate(() => document.querySelectorAll('.view .sv .sec').length);
    if (!converti) erreurs.push(`${format} : le tableau de bord converti ne s'affiche pas`);
    else if (captures) await page.screenshot({ path: `${captures}/${format}-assistant-tableau-converti.png`, fullPage: true });
  } catch (e) {
    erreurs.push(`${format} : assistant de démarrage bloqué (${e.message.split('\n')[0]})`);
  }
  await page.close();
}

// Éditeur visuel (simulation) : chaque card ouvre son formulaire sans erreur, et choisir une pièce remplit la card Pièce.
let editeurs = 0;
{
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on('pageerror', (e) => erreurs.push(`éditeur : ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push(`éditeur : ${m.text()}`); });
  await page.goto(new URL('../demo/glasshaus-editeur.html', import.meta.url).href);
  const types = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('#types button')].map((b) => b.dataset.type));
  for (const type of types) {
    await page.evaluate((t) => window.__glassOpenEditor(t), type);
    await page.waitForTimeout(250);
    const champs = await page.evaluate(() => document.querySelectorAll('#editor .f, #editor .obj, #editor details').length);
    if (!champs) erreurs.push(`éditeur ${type} : formulaire vide`); else editeurs += 1;
    if (captures) await page.screenshot({ path: `${captures}/editeur-${type.replace(/^glasshaus-|-card$/g, '')}.png`, fullPage: true });
  }
  await page.evaluate(() => window.__glassOpenEditor('glasshaus-room-card'));
  await page.waitForTimeout(250);
  await page.selectOption('#editor select >> nth=0', 'salon');
  await page.waitForTimeout(300);
  const yaml = await page.textContent('#yaml');
  if (!/temperature: sensor\.thermostat_salon_temperature/.test(yaml) || !/light\.lampe_salon/.test(yaml)) erreurs.push('éditeur Pièce : choisir la pièce ne remplit pas les capteurs et les boutons');
  await page.close();
}
await browser.close();

if (process.env.RAPPORT) {
  const ok = !erreurs.length;
  writeFileSync(process.env.RAPPORT, [
    `### ${ok ? '✅' : '❌'} Test de la démo dans un navigateur`,
    '',
    `- ${vues.length} vues × ${THEMES.length} thèmes × ${FORMATS.length} formats (mobile, desktop) = **${vuesTestees} affichages** (${nbCards} cards au total par format et par thème)`,
    `- Panneau de détails d'une lumière : ${erreurs.some((e) => e.includes('panneau')) ? 'ne s\'ouvre pas' : 'ouvert'} en mobile et en desktop`,
    `- Assistant de démarrage (pièces, style, création, tableau de bord généré) : ${erreurs.some((e) => e.includes('assistant')) ? 'en échec' : 'OK'} en mobile et en desktop`,
    `- Éditeur visuel : **${editeurs} formulaires** ouverts, remplissage automatique de la card Pièce vérifié`,
    `- Erreurs JavaScript ou cards vides : **${erreurs.length}**`,
    ...erreurs.map((e) => `  - ${e}`),
    '',
  ].join('\n'));
}
if (erreurs.length) { erreurs.forEach((e) => console.error(`✗ ${e}`)); process.exit(1); }
console.log(`✓ Démo : ${vuesTestees} affichages (vues × thèmes × formats) sans erreur, panneau de détails et assistant OK, ${editeurs} éditeurs visuels OK`);
