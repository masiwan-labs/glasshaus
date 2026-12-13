// Setup wizard end to end: the steps, the creation of the dashboard in Home Assistant,
// then that dashboard opens and its cards render without error.

export async function testAssistant(page, url, ws, countErrors) {
  const step = (sel) => page.locator(`glasshaus-setup-card ${sel}`).first().click({ timeout: 10000 });
  try {
    const before = (await ws({ type: 'lovelace/dashboards/list' })).map((t) => t.url_path);
    await page.goto(url);
    await page.locator('glasshaus-setup-card').first().scrollIntoViewIfNeeded({ timeout: 20000 });
    await step('[data-go="1"]'); await step('[data-go="2"]'); await step('[data-go="3"]');
    await step('[data-create]');
    await page.locator('glasshaus-setup-card [data-open]').first().waitFor({ timeout: 20000 });
    const dashboards = await ws({ type: 'lovelace/dashboards/list' });
    const created = dashboards.find((t) => !before.includes(t.url_path));
    if (!created) return [['Setup wizard', false, 'no dashboard created']];
    await step('[data-open]');
    for (let i = 0; i < 30 && !(await page.evaluate(() => location.pathname)).startsWith(`/${created.url_path}`); i++) await page.waitForTimeout(500);
    const path = await page.evaluate(() => location.pathname);
    if (!path.startsWith(`/${created.url_path}`)) return [['Setup wizard: steps, creation, opening', false, `"Open" leads to ${path} instead of /${created.url_path}`]];
    await page.waitForTimeout(3500);
    const config = await ws({ type: 'lovelace/config', url_path: created.url_path });
    const { errors, glass } = await countErrors();
    const ok = !errors.length && glass.length > 0;
    return [['Setup wizard: steps, creation, opening', ok,
      `"${created.title}" (/${created.url_path}): ${config.views.length} views, ${glass.length} kinds of Glasshaus cards shown${errors.length ? `, ${errors.length} with errors (${errors.join('; ')})` : ''}`]];
  } catch (e) {
    return [['Setup wizard: steps, creation, opening', false, e.message.split('\n')[0].slice(0, 140)]];
  }
}
