// Test de chaque card seule, dans la démo, dans les 3 thèmes :
// - toutes les cards enregistrées s'affichent avec leur configuration par défaut (getStubConfig) ;
// - les cas de test/cards/<card>.mjs s'affichent (ou sont refusés) comme prévu.
// Options : CHROME_PATH (navigateur), CAPTURES (dossier des captures des cas), RAPPORT (résumé Markdown, ajouté à la fin),
// CARTES=glass-x-card,glass-y-card (ne tester que ces cards).
import { appendFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { chromium } from 'playwright';

const racine = new URL('../', import.meta.url);
const demo = new URL('demo/glass-cards-demo.html', racine).href;
const filtre = process.env.CARTES ? process.env.CARTES.split(',') : null;
const captures = process.env.CAPTURES;
if (captures) mkdirSync(captures, { recursive: true });

/* Cas de test : test/cards/<slug>.mjs → glass-<slug>-card */
const dossier = new URL('test/cards/', racine);
const cas = {};
if (existsSync(dossier)) {
  for (const f of readdirSync(dossier).filter((x) => x.endsWith('.mjs')).sort()) {
    cas[`glass-${f.replace(/\.mjs$/, '')}-card`] = (await import(new URL(f, dossier))).default;
  }
}

const THEMES = ['Glass Midnight', 'Glass Frost', 'Glass Pastel'];
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage({ viewport: { width: 430, height: 900 } });
const erreursJs = [];
page.on('pageerror', (e) => erreursJs.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') erreursJs.push(m.text()); });
await page.goto(demo);
await page.waitForTimeout(300);

/* Affiche une card seule à la place de la vue ; renvoie son texte, ou l'erreur de configuration */
const afficher = (config) => page.evaluate(async (cfg) => {
  const view = document.querySelector('.view');
  const trouver = (r) => [...r.querySelectorAll('*')].map((el) => (el.hass ? el.hass : el.shadowRoot && trouver(el.shadowRoot))).find(Boolean);
  const hass = view.__hass || (view.__hass = trouver(view));
  view.innerHTML = '';
  const tag = cfg.type;
  const el = document.createElement(tag);
  if (!cfg.config) cfg.config = customElements.get(tag).getStubConfig(hass);
  try { el.setConfig({ type: `custom:${tag}`, ...cfg.config }); } catch (e) { return { refus: String(e.message || e) }; }
  el.style.cssText = 'width:390px;margin:20px';
  view.appendChild(el);
  el.hass = hass;
  await new Promise((r) => setTimeout(r, 50));
  const html = el.shadowRoot ? el.shadowRoot.innerHTML.replace(/<style>[\s\S]*?<\/style>/, '').trim() : '';
  return { texte: el.shadowRoot ? el.shadowRoot.textContent.replace(/\s+/g, ' ') : '', vide: !html };
}, config);

const cards = (await page.evaluate(() => window.customCards.map((c) => c.type)
  .filter((t) => customElements.get(t) && customElements.get(t).getStubConfig)))
  .filter((t) => !filtre || filtre.includes(t));
const erreurs = [];
/* Une card qui a ses cas de test doit aussi avoir son éditeur visuel */
for (const type of cards.filter((t) => cas[t])) {
  if (!await page.evaluate((t) => !!customElements.get(t).getConfigElement, type)) erreurs.push(`${type} : pas d'éditeur visuel`);
}
let affichages = 0;
let nbCas = 0;

for (const theme of THEMES) {
  await page.click(`button[data-theme="${theme}"]`);
  const court = theme.split(' ')[1].toLowerCase();
  for (const type of cards) {
    const essais = [{ nom: 'configuration par défaut', defaut: true }, ...(cas[type] || [])];
    for (const t of essais) {
      const av = erreursJs.length;
      const r = await afficher({ type, config: t.defaut ? undefined : t.config });
      affichages += 1;
      if (theme === THEMES[0] && !t.defaut) nbCas += 1;
      const ou = `${type}, ${court}, « ${t.nom} »`;
      if (t.erreur) {
        if (!r.refus) erreurs.push(`${ou} : la configuration aurait dû être refusée`);
        else if (!r.refus.toLowerCase().includes(t.erreur.toLowerCase())) erreurs.push(`${ou} : refusée avec « ${r.refus} », attendu « ${t.erreur} »`);
        continue;
      }
      if (r.refus) { erreurs.push(`${ou} : configuration refusée (${r.refus})`); continue; }
      if (r.vide) erreurs.push(`${ou} : rendu vide`);
      for (const txt of t.contient || []) if (!r.texte.includes(txt)) erreurs.push(`${ou} : texte « ${txt} » absent`);
      erreursJs.splice(av).forEach((e) => erreurs.push(`${ou} : ${e}`));
      if (captures && !t.defaut) {
        await page.waitForTimeout(700);
        const nomFichier = t.nom.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
        await page.locator('.view > *').screenshot({ path: `${captures}/card-${type.replace(/^glass-|-card$/g, '')}-${nomFichier}-${court}.png` });
      }
    }
  }
}
await browser.close();

if (process.env.RAPPORT) {
  appendFileSync(process.env.RAPPORT, [
    `### ${erreurs.length ? '❌' : '✅'} Test de chaque card seule`,
    '',
    `- ${cards.length} cards avec leur configuration par défaut, plus ${nbCas} cas de \`test/cards/\`, dans ${THEMES.length} thèmes = **${affichages} affichages**`,
    `- Erreurs : **${erreurs.length}**`,
    ...erreurs.map((e) => `  - ${e}`),
    '',
  ].join('\n'));
}
if (erreurs.length) { erreurs.forEach((e) => console.error(`✗ ${e}`)); process.exit(1); }
console.log(`✓ Cards seules : ${cards.length} cards, ${nbCas} cas, ${affichages} affichages sans erreur`);
