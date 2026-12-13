// Assistant de démarrage de bout en bout : les étapes, la création du tableau de bord dans Home Assistant,
// puis ce tableau de bord s'ouvre et ses cards s'affichent sans erreur.

export async function testerAssistant(page, url, ws, compterErreurs) {
  const etape = (sel) => page.locator(`glasshaus-setup-card ${sel}`).first().click({ timeout: 10000 });
  try {
    const avant = (await ws({ type: 'lovelace/dashboards/list' })).map((t) => t.url_path);
    await page.goto(url);
    await page.locator('glasshaus-setup-card').first().scrollIntoViewIfNeeded({ timeout: 20000 });
    await etape('[data-go="1"]'); await etape('[data-go="2"]'); await etape('[data-go="3"]');
    await etape('[data-creer]');
    await page.locator('glasshaus-setup-card [data-ouvrir]').first().waitFor({ timeout: 20000 });
    const tableaux = await ws({ type: 'lovelace/dashboards/list' });
    const cree = tableaux.find((t) => !avant.includes(t.url_path));
    if (!cree) return [['Assistant de démarrage', false, 'aucun tableau de bord créé']];
    await etape('[data-ouvrir]');
    for (let i = 0; i < 30 && !(await page.evaluate(() => location.pathname)).startsWith(`/${cree.url_path}`); i++) await page.waitForTimeout(500);
    const chemin = await page.evaluate(() => location.pathname);
    if (!chemin.startsWith(`/${cree.url_path}`)) return [['Assistant de démarrage : étapes, création, ouverture', false, `« Ouvrir » mène à ${chemin} au lieu de /${cree.url_path}`]];
    await page.waitForTimeout(3500);
    const config = await ws({ type: 'lovelace/config', url_path: cree.url_path });
    const { erreurs, glass } = await compterErreurs();
    const ok = !erreurs.length && glass.length > 0;
    return [['Assistant de démarrage : étapes, création, ouverture', ok,
      `« ${cree.title} » (/${cree.url_path}) : ${config.views.length} vues, ${glass.length} sortes de cards Glasshaus affichées${erreurs.length ? `, ${erreurs.length} en erreur (${erreurs.join(' ; ')})` : ''}`]];
  } catch (e) {
    return [['Assistant de démarrage : étapes, création, ouverture', false, e.message.split('\n')[0].slice(0, 140)]];
  }
}
