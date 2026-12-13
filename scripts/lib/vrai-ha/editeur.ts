// Éditeur : « Ajouter une carte » doit proposer toutes les cards Glasshaus quand on cherche « Glasshaus »,
// et l'éditeur visuel de chacune doit s'ouvrir, afficher son formulaire et son aperçu, puis enregistrer.
import catalogue from '../../../src/catalogue.ts';

export async function ouvrirSelecteur(page, url) {
  // Une navigation de HA encore en cours (après un enregistrement) peut interrompre la nôtre : on réessaie
  for (let i = 0; ; i++) {
    try { await page.goto(`${url}?edit=1`); break; } catch (e) { if (i >= 2) throw e; await page.waitForTimeout(1000); }
  }
  await page.getByText('Ajouter une carte', { exact: true }).first().click({ timeout: 20000 });
  await page.getByText('Par carte', { exact: true }).click({ timeout: 10000 });
  await page.locator('hui-card-picker ha-input-search input').first().fill('Glasshaus');
  await page.waitForTimeout(1200);
}

// Exécuté dans la page : ce que contient la fenêtre d'édition d'une card
function etatDialogue() {
  const dialogue = (function chercher(r: ParentNode) {
    for (const e of r.querySelectorAll('*')) { if (e.localName === 'hui-dialog-edit-card') return e; if (e.shadowRoot) { const t = chercher(e.shadowRoot); if (t) return t; } }
    return null;
  })(document);
  if (!dialogue) return null;
  const dans = []; const g = (r) => r.querySelectorAll('*').forEach((e) => { dans.push(e); if (e.shadowRoot) g(e.shadowRoot); });
  g(dialogue.shadowRoot);
  return {
    editeur: dans.some((e) => e.localName === 'glasshaus-card-editor'),
    formulaire: dans.some((e) => e.localName === 'ha-form'),
    alertes: dans.filter((e) => e.localName === 'ha-alert' && /error|warning/.test(e.getAttribute('alert-type') || '')).map((e) => e.textContent.trim().slice(0, 80)),
    erreurs: dans.filter((e) => e.localName === 'hui-error-card').length,
    apercu: dans.some((e) => /^glasshaus-.*-card$/.test(e.localName)),
  };
}

// Renvoie [nom, ok, détail][]. url : adresse complète de la vue de test (ex. http://localhost:8123/glasshaus-test/0).
export async function testerEditeur(page, url, ws, urlPath) {
  const resultats = [];
  const attendus = catalogue.map((f) => `Glasshaus · ${f.nom}`);
  await ouvrirSelecteur(page, url);
  const proposees = (await page.locator('hui-card-picker .card .card-header').allTextContents()).map((t) => t.trim()).filter((t) => t.startsWith('Glasshaus'));
  const manquantes = attendus.filter((n) => !proposees.includes(n));
  resultats.push(['« Ajouter une carte » : recherche « Glasshaus »', !manquantes.length, manquantes.length ? `manquantes : ${manquantes.join(', ')}` : `les ${proposees.length} cards Glasshaus sont proposées`]);

  const config = await ws({ type: 'lovelace/config', url_path: urlPath });
  const echecs = [];
  let enregistrees = 0;
  for (const nom of attendus.filter((n) => proposees.includes(n))) {
    try {
      await ouvrirSelecteur(page, url);
      await page.locator('hui-card-picker .card').filter({ hasText: nom }).first().locator('button.overlay').click();
      await page.locator('hui-dialog-edit-card').waitFor({ state: 'attached', timeout: 10000 });
      await page.waitForTimeout(1500);
      const e = await page.evaluate(etatDialogue);
      const pb = [];
      if (!e?.editeur || !e?.formulaire) pb.push('pas d’éditeur visuel');
      if (e?.alertes.length) pb.push(`message « ${e.alertes[0]} »`);
      if (e?.erreurs) pb.push('aperçu en erreur');
      if (pb.length) { echecs.push(`${nom} : ${pb.join(', ')}`); await page.keyboard.press('Escape'); continue; }
      const avant = (await ws({ type: 'lovelace/config', url_path: urlPath })).views[0].cards.length;
      await page.locator('hui-dialog-edit-card ha-button').filter({ hasText: /^\s*Enregistrer\s*$/ }).last().click();
      let apres = avant;
      for (let i = 0; i < 20 && apres === avant; i++) { await page.waitForTimeout(250); apres = (await ws({ type: 'lovelace/config', url_path: urlPath })).views[0].cards.length; }
      if (apres === avant) echecs.push(`${nom} : « Enregistrer » n’a rien ajouté`); else enregistrees++;
    } catch (err) {
      echecs.push(`${nom} : ${err.message.split('\n')[0].slice(0, 100)}`);
      await page.keyboard.press('Escape').catch(() => {});
    }
  }
  resultats.push(['Éditeur visuel de chaque card : s’ouvre, aperçu, enregistre', !echecs.length, echecs.length ? echecs.join(' ; ') : `${enregistrees} cards ajoutées par l’éditeur`]);
  await ws({ type: 'lovelace/config/save', url_path: urlPath, config }); // remet le tableau de bord de test comme avant
  return resultats;
}
