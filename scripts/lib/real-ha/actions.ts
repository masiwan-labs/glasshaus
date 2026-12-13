// Real actions: the cards are touched like a finger would, and we check that Home Assistant reacted.
// Each test returns [name, ok, detail]. The entities are those of the "demo" integration.

const waitForState = async (read, condition, ms = 6000) => {
  const startIdx = Date.now();
  let lastOne;
  while (Date.now() - startIdx < ms) {
    lastOne = await read();
    if (condition(lastOne)) return [true, lastOne];
    await new Promise((r) => setTimeout(r, 250));
  }
  return [false, lastOne];
};

export async function testActions(page, stateObj) {
  const results = [];
  const trial = async (name, fn) => {
    try { const [ok, detail] = await fn(); results.push([name, ok, detail]); } catch (e) { results.push([name, false, e.message.split('\n')[0]]); }
  };
  const center = async (loc) => { const b = await loc.boundingBox(); if (!b) throw new Error('element not visible'); return [b.x + b.width / 2, b.y + b.height / 2, b]; };
  const touch = async (loc, ms = 60) => {
    // The card may redraw between the moment it is found and the press: retry
    for (let i = 0; ; i++) {
      try { await loc.scrollIntoViewIfNeeded({ timeout: 5000 }); const [x, y] = await center(loc); await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(ms); await page.mouse.up(); return; } catch (e) { if (i >= 2) throw e; await page.waitForTimeout(400); }
    }
  };

  const lightTile = page.locator('glasshaus-tile-card').filter({ has: page.locator('[aria-label="Ceiling Lights"]') }).locator('.card').first();
  const thermostatTile = page.locator('glasshaus-tile-card').filter({ has: page.locator('#up') }).first();

  await trial('Tile: a tap turns the light on/off', async () => {
    const before = (await stateObj('light.ceiling_lights')).state;
    await touch(lightTile);
    const [ok, after] = await waitForState(() => stateObj('light.ceiling_lights'), (s) => s.state !== before);
    if (ok) { await page.waitForTimeout(400); await touch(lightTile); await waitForState(() => stateObj('light.ceiling_lights'), (s) => s.state === before); }
    return [ok, `${before} → ${after.state}`];
  });

  await trial('Tile: dragging sets the brightness', async () => {
    const before = (await stateObj('light.ceiling_lights')).attributes.brightness;
    let y, b;
    for (let i = 0; ; i++) { try { await lightTile.scrollIntoViewIfNeeded({ timeout: 5000 }); [, y, b] = await center(lightTile); break; } catch (e) { if (i >= 2) throw e; await page.waitForTimeout(400); } }
    await page.mouse.move(b.x + b.width * 0.15, y); await page.mouse.down();
    for (let i = 1; i <= 12; i++) { await page.mouse.move(b.x + b.width * (0.15 + i * 0.06), y); await page.waitForTimeout(20); }
    await page.mouse.up();
    const [ok, after] = await waitForState(() => stateObj('light.ceiling_lights'), (s) => s.attributes.brightness !== before && s.state === 'on');
    return [ok, `brightness ${before ?? '—'} → ${after.attributes.brightness ?? '—'}`];
  });

  await trial('Tile: + raises the thermostat setpoint', async () => {
    const before = Number((await stateObj('climate.hvac')).attributes.temperature);
    await touch(thermostatTile.locator('#up'));
    const [ok, after] = await waitForState(() => stateObj('climate.hvac'), (s) => Number(s.attributes.temperature) > before);
    return [ok, `${before} °C → ${after.attributes.temperature} °C`];
  });

  await trial('Room: a quick button turns on/off', async () => {
    const id = 'light.living_room_rgbww_lights';
    const before = (await stateObj(id)).state;
    await touch(page.locator('glasshaus-room-card button.rb').first());
    const [ok, after] = await waitForState(() => stateObj(id), (s) => s.state !== before);
    return [ok, `${before} → ${after.state}`];
  });

  await trial('Media: play/pause', async () => {
    const id = 'media_player.living_room';
    const before = (await stateObj(id)).state;
    await touch(page.locator('glasshaus-media-card #play'));
    const [ok, after] = await waitForState(() => stateObj(id), (s) => s.state !== before);
    if (ok) await touch(page.locator('glasshaus-media-card #play'));
    return [ok, `${before} → ${after.state}`];
  });

  await trial('Long press: opens the details panel', async () => {
    await touch(lightTile, 800);
    const opened = await page.locator('glasshaus-popup .sheet').first().waitFor({ state: 'visible', timeout: 4000 }).then(() => true, () => false);
    await page.keyboard.press('Escape'); await page.waitForTimeout(500);
    return [opened, opened ? 'Glasshaus panel opened' : 'no panel'];
  });

  await trial('Navigation: a button changes page', async () => {
    await touch(page.locator('glasshaus-nav-card [aria-label="Settings"], glasshaus-nav-card a, glasshaus-nav-card button').filter({ hasText: /Settings/ }).first()).catch(async () => {
      await touch(page.locator('glasshaus-nav-card').locator('button, a, [role="button"]').nth(1));
    });
    const [ok] = await waitForState(async () => page.evaluate(() => location.pathname), (p) => p.startsWith('/config'), 4000);
    const path = await page.evaluate(() => location.pathname);
    return [ok, path];
  });
  return results;
}
