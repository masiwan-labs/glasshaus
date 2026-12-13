// Une page de la démo (demo/glass-cards-demo.html) prête pour une capture : heure fixe (images identiques
// d'une fois sur l'autre), journée, barre d'outils retirée, prénom neutre. Utilisé par build-images et build-animations.
import type { Browser } from 'playwright';

const demo = new URL('../../demo/glass-cards-demo.html', import.meta.url).href;
export const HEURE = new Date('2026-06-20T10:30:00');

export async function ouvrirDemo(browser: Browser, viewport: { width: number; height: number },
  { format = 'mobile', theme = 'Glass Midnight', animations = false, echelle = 0 } = {}) {
  const context = await browser.newContext({
    viewport, deviceScaleFactor: echelle || (animations ? 1 : 2), reducedMotion: animations ? 'no-preference' : 'reduce',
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
    if (hass) { hass.user = { ...hass.user, name: 'Alex' }; (window as any).__glassHass = hass; }
    (window as any).__glassDemo.navigate((window as any).__glassDemo.path);
  });
  await page.waitForTimeout(300);
  return { page, context };
}

/* Configuration capturée pour une image de fiche : complète si elle a un « type », sinon ajoutée à la première
   card de ce type du tableau de bord « Maison » */
export async function configImage(i: { config?: any; card: { tag: string } }) {
  const { default: dash } = await import(new URL('../../dashboard/dashboard.ts', import.meta.url).href);
  const toutes = dash.views.flatMap((v) => v.cards[0].cards);
  const type = `custom:${i.card.tag}`;
  const cfg = i.config && i.config.type ? i.config : { ...toutes.find((c) => c.type === type), ...(i.config || {}) };
  if (!cfg.type) throw new Error(`${i.card.tag} : aucune card de ce type dans le tableau de bord, donnez une « config » complète dans sa fiche`);
  return cfg;
}

/* Place une card seule dans la page, dans un cadre de la largeur donnée */
export async function poserCard(page, cfg, largeur: number) {
  await page.evaluate(([c, w]) => {
    const hass = (window as any).__glassHass;
    const view = document.querySelector('.view');
    view.innerHTML = `<div id="cadre" style="width:${w}px;padding:20px;box-sizing:content-box"></div>`;
    const el: any = document.createElement(c.type.replace('custom:', ''));
    el.setConfig({ ...c, span: undefined, mobile_span: undefined, row_span: undefined });
    document.getElementById('cadre').appendChild(el);
    if ((window as any).__glassDemo.suivre) (window as any).__glassDemo.suivre(el); else el.hass = hass;
  }, [cfg, largeur]);
}
