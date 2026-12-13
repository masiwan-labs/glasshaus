// Vraies actions : on touche les cards comme un doigt et on vérifie que Home Assistant a bien réagi.
// Chaque test renvoie [nom, ok, détail]. Les entités sont celles de l'intégration « demo ».

const attendreEtat = async (lire, condition, ms = 6000) => {
  const debut = Date.now();
  let dernier;
  while (Date.now() - debut < ms) {
    dernier = await lire();
    if (condition(dernier)) return [true, dernier];
    await new Promise((r) => setTimeout(r, 250));
  }
  return [false, dernier];
};

export async function testerActions(page, etat) {
  const resultats = [];
  const essai = async (nom, fn) => {
    try { const [ok, detail] = await fn(); resultats.push([nom, ok, detail]); } catch (e) { resultats.push([nom, false, e.message.split('\n')[0]]); }
  };
  const centre = async (loc) => { const b = await loc.boundingBox(); if (!b) throw new Error('élément invisible'); return [b.x + b.width / 2, b.y + b.height / 2, b]; };
  const toucher = async (loc, ms = 60) => {
    // La card peut se redessiner entre le moment où on la trouve et l'appui : on réessaie
    for (let i = 0; ; i++) {
      try { await loc.scrollIntoViewIfNeeded({ timeout: 5000 }); const [x, y] = await centre(loc); await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(ms); await page.mouse.up(); return; } catch (e) { if (i >= 2) throw e; await page.waitForTimeout(400); }
    }
  };

  const tuileLumiere = page.locator('glasshaus-tile-card').filter({ has: page.locator('[aria-label="Ceiling Lights"]') }).locator('.card').first();
  const tuileThermostat = page.locator('glasshaus-tile-card').filter({ has: page.locator('#up') }).first();

  await essai('Tuile : un appui allume/éteint la lumière', async () => {
    const avant = (await etat('light.ceiling_lights')).state;
    await toucher(tuileLumiere);
    const [ok, apres] = await attendreEtat(() => etat('light.ceiling_lights'), (s) => s.state !== avant);
    if (ok) { await page.waitForTimeout(400); await toucher(tuileLumiere); await attendreEtat(() => etat('light.ceiling_lights'), (s) => s.state === avant); }
    return [ok, `${avant} → ${apres.state}`];
  });

  await essai('Tuile : glisser règle la luminosité', async () => {
    const avant = (await etat('light.ceiling_lights')).attributes.brightness;
    let y, b;
    for (let i = 0; ; i++) { try { await tuileLumiere.scrollIntoViewIfNeeded({ timeout: 5000 }); [, y, b] = await centre(tuileLumiere); break; } catch (e) { if (i >= 2) throw e; await page.waitForTimeout(400); } }
    await page.mouse.move(b.x + b.width * 0.15, y); await page.mouse.down();
    for (let i = 1; i <= 12; i++) { await page.mouse.move(b.x + b.width * (0.15 + i * 0.06), y); await page.waitForTimeout(20); }
    await page.mouse.up();
    const [ok, apres] = await attendreEtat(() => etat('light.ceiling_lights'), (s) => s.attributes.brightness !== avant && s.state === 'on');
    return [ok, `luminosité ${avant ?? '—'} → ${apres.attributes.brightness ?? '—'}`];
  });

  await essai('Tuile : + monte la consigne du thermostat', async () => {
    const avant = Number((await etat('climate.hvac')).attributes.temperature);
    await toucher(tuileThermostat.locator('#up'));
    const [ok, apres] = await attendreEtat(() => etat('climate.hvac'), (s) => Number(s.attributes.temperature) > avant);
    return [ok, `${avant} °C → ${apres.attributes.temperature} °C`];
  });

  await essai('Pièce : un bouton rapide allume/éteint', async () => {
    const id = 'light.living_room_rgbww_lights';
    const avant = (await etat(id)).state;
    await toucher(page.locator('glasshaus-room-card button.rb').first());
    const [ok, apres] = await attendreEtat(() => etat(id), (s) => s.state !== avant);
    return [ok, `${avant} → ${apres.state}`];
  });

  await essai('Média : lecture/pause', async () => {
    const id = 'media_player.living_room';
    const avant = (await etat(id)).state;
    await toucher(page.locator('glasshaus-media-card #play'));
    const [ok, apres] = await attendreEtat(() => etat(id), (s) => s.state !== avant);
    if (ok) await toucher(page.locator('glasshaus-media-card #play'));
    return [ok, `${avant} → ${apres.state}`];
  });

  await essai('Appui long : ouvre le panneau de détails', async () => {
    await toucher(tuileLumiere, 800);
    const ouvert = await page.locator('glasshaus-popup .sheet').first().waitFor({ state: 'visible', timeout: 4000 }).then(() => true, () => false);
    await page.keyboard.press('Escape'); await page.waitForTimeout(500);
    return [ouvert, ouvert ? 'panneau Glasshaus ouvert' : 'aucun panneau'];
  });

  await essai('Navigation : un bouton change de page', async () => {
    await toucher(page.locator('glasshaus-nav-card [aria-label="Réglages"], glasshaus-nav-card a, glasshaus-nav-card button').filter({ hasText: /Réglages/ }).first()).catch(async () => {
      await toucher(page.locator('glasshaus-nav-card').locator('button, a, [role="button"]').nth(1));
    });
    const [ok] = await attendreEtat(async () => page.evaluate(() => location.pathname), (p) => p.startsWith('/config'), 4000);
    const chemin = await page.evaluate(() => location.pathname);
    return [ok, chemin];
  });
  return resultats;
}
