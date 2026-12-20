// Setup wizard end to end: the steps, the creation of the dashboard in Home Assistant,
// then that dashboard opens and its cards render without error.

export async function testAssistant(page, url, ws, countErrors) {
  const step = (sel) => page.locator(`glasshaus-setup-card ${sel}`).first().click({ timeout: 10000 });
  try {
    const before = (await ws({ type: 'lovelace/dashboards/list' })).map((t) => t.url_path);
    // Home Assistant can still be navigating after the previous test: a goto it interrupts (ERR_ABORTED) is tried again
    for (let i = 0; ; i++) {
      try { await page.goto(url); break; } catch (e) { if (i >= 2) throw e; await page.waitForTimeout(1000); }
    }
    await page.locator('glasshaus-setup-card').first().scrollIntoViewIfNeeded({ timeout: 20000 });
    await step('[data-go="1"]'); await step('[data-go="2"]'); await step('[data-go="3"]');
    await step('[data-create]');
    await page.locator('glasshaus-setup-card [data-open]').first().waitFor({ timeout: 20000 });
    const dashboards = await ws({ type: 'lovelace/dashboards/list' });
    const created = dashboards.find((t) => !before.includes(t.url_path));
    if (!created) return [['Setup wizard', false, 'no dashboard created']];
    // No theme on the created views; the last screen offers the theme for everyone, in the Glasshaus panel
    const themed = (await ws({ type: 'lovelace/config', url_path: created.url_path })).views.filter((v) => v.theme).length;
    const offered = await page.locator('glasshaus-setup-card [data-theme-page]').count();
    const defaultTheme = await page.evaluate(() => document.querySelector('home-assistant').hass.themes.default_theme);
    let themeTab = 'not offered';
    if (process.env.EDITOR_SHOTS) await page.screenshot({ path: `${process.env.EDITOR_SHOTS}/wizard-done.png` });
    if (offered) {
      await step('[data-theme-page]');
      themeTab = await page.waitForFunction(() => {
        const find = (r) => { for (const el of r.querySelectorAll('*')) { if (el.localName === 'glasshaus-panel') return el; if (el.shadowRoot) { const x = find(el.shadowRoot); if (x) return x; } } return null; };
        return find(document)?.shadowRoot?.querySelector('[role=tab][aria-selected=true]')?.textContent.trim();
      }, null, { timeout: 15000 }).then((h) => h.jsonValue(), () => 'panel not shown');
      if (process.env.EDITOR_SHOTS) await page.screenshot({ path: `${process.env.EDITOR_SHOTS}/wizard-theme-page.png` });
    }
    const themeOk = !themed && (/^Glasshaus /.test(defaultTheme) ? !offered : themeTab === 'Home Assistant');
    const themeResult = ['Setup wizard: no theme on the views, theme for everyone offered', themeOk,
      `${themed} themed views; theme for everyone "${defaultTheme}": button ${offered ? `opens the tab "${themeTab}"` : 'not shown'}`];
    // "Open" (the wizard is gone once the theme page was opened: the dashboard is then opened by its address)
    if (offered) await page.goto(new URL(`/${created.url_path}/home`, url).href); else await step('[data-open]');
    for (let i = 0; i < 30 && !(await page.evaluate(() => location.pathname)).startsWith(`/${created.url_path}`); i++) await page.waitForTimeout(500);
    const path = await page.evaluate(() => location.pathname);
    if (!path.startsWith(`/${created.url_path}`)) return [themeResult, ['Setup wizard: steps, creation, opening', false, `"Open" leads to ${path} instead of /${created.url_path}`]];
    await page.waitForTimeout(3500);
    const config = await ws({ type: 'lovelace/config', url_path: created.url_path });
    const { errors, glass } = await countErrors();
    const ok = !errors.length && glass.length > 0;
    return [themeResult, ['Setup wizard: steps, creation, opening', ok,
      `"${created.title}" (/${created.url_path}): ${config.views.length} views, ${glass.length} kinds of Glasshaus cards shown${errors.length ? `, ${errors.length} with errors (${errors.join('; ')})` : ''}`]];
  } catch (e) {
    return [['Setup wizard: steps, creation, opening', false, e.message.split('\n')[0].slice(0, 140)]];
  }
}
