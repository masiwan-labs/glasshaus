// Editor: "Add card" must offer every Glasshaus card when searching for "Glasshaus",
// and each one's visual editor must open, show its form and its preview, then save.
import catalog from '../../../src/catalog.ts';

export async function openPicker(page, url) {
  // A HA navigation still in progress (after a save) can interrupt ours: retry
  for (let i = 0; ; i++) {
    try { await page.goto(`${url}?edit=1`); break; } catch (e) { if (i >= 2) throw e; await page.waitForTimeout(1000); }
  }
  await page.getByText('Add card', { exact: true }).first().click({ timeout: 20000 });
  await page.getByText('By card', { exact: true }).click({ timeout: 10000 });
  await page.locator('hui-card-picker ha-input-search input').first().fill('Glasshaus');
  await page.waitForTimeout(1200);
}

// Runs in the page: what a card's edit dialog contains
function dialogState() {
  const dialog = (function search(r: ParentNode) {
    for (const e of r.querySelectorAll('*')) { if (e.localName === 'hui-dialog-edit-card') return e; if (e.shadowRoot) { const t = search(e.shadowRoot); if (t) return t; } }
    return null;
  })(document);
  if (!dialog) return null;
  const inside = []; const g = (r) => r.querySelectorAll('*').forEach((e) => { inside.push(e); if (e.shadowRoot) g(e.shadowRoot); });
  g(dialog.shadowRoot);
  return {
    editor: inside.some((e) => e.localName === 'glasshaus-card-editor'),
    formEl: inside.some((e) => e.localName === 'ha-form'),
    alerts: inside.filter((e) => e.localName === 'ha-alert' && /error|warning/.test(e.getAttribute('alert-type') || '')).map((e) => e.textContent.trim().slice(0, 80)),
    errors: inside.filter((e) => e.localName === 'hui-error-card').length,
    preview: inside.some((e) => /^glasshaus-.*-card$/.test(e.localName)),
  };
}

// Runs in the page: clicks the last layout thumbnail of the editor; returns which thumbnails are pressed afterwards
async function pickLastLayout() {
  const editor = (function search(r: ParentNode) {
    for (const e of r.querySelectorAll('*')) { if (e.localName === 'glasshaus-card-editor') return e; if (e.shadowRoot) { const t = search(e.shadowRoot); if (t) return t; } }
    return null;
  })(document);
  const buttons = editor ? [...editor.querySelectorAll('.gh-layout')] as HTMLElement[] : [];
  if (buttons.length < 2) return null;
  const before = buttons.map((b) => b.getAttribute('aria-pressed'));
  buttons[buttons.length - 1].click();
  await new Promise((r) => setTimeout(r, 800));
  return { before, after: [...editor.querySelectorAll('.gh-layout')].map((b) => b.getAttribute('aria-pressed')) };
}

// Returns [name, ok, detail][]. url: full address of the test view (e.g. http://localhost:8123/glasshaus-test/0).
export async function testEditor(page, url, ws, urlPath) {
  const results = [];
  const expectedList = catalog.map((f) => `Glasshaus · ${f.name}`);
  await openPicker(page, url);
  const offered = (await page.locator('hui-card-picker .card .card-header').allTextContents()).map((t) => t.trim()).filter((t) => t.startsWith('Glasshaus'));
  const missingOnes = expectedList.filter((n) => !offered.includes(n));
  results.push(['"Add card": search "Glasshaus"', !missingOnes.length, missingOnes.length ? `missing: ${missingOnes.join(', ')}` : `all ${offered.length} Glasshaus cards are offered`]);

  const config = await ws({ type: 'lovelace/config', url_path: urlPath });
  const failures = [], layoutFailures = [];
  let registered = 0, layouts = 0;
  for (const name of expectedList.filter((n) => offered.includes(n))) {
    try {
      await openPicker(page, url);
      await page.locator('hui-card-picker .card').filter({ hasText: name }).first().locator('button.overlay').click();
      await page.locator('hui-dialog-edit-card').waitFor({ state: 'attached', timeout: 10000 });
      await page.waitForTimeout(1500);
      const e = await page.evaluate(dialogState);
      const pb = [];
      if (!e?.editor || !e?.formEl) pb.push('no visual editor');
      if (e?.alerts.length) pb.push(`message "${e.alerts[0]}"`);
      if (e?.errors) pb.push('preview shows an error');
      if (pb.length) { failures.push(`${name}: ${pb.join(', ')}`); await page.keyboard.press('Escape'); continue; }
      if (process.env.EDITOR_SHOTS) await page.screenshot({ path: `${process.env.EDITOR_SHOTS}/dialog-${name.replace(/^Glasshaus · /, '').toLowerCase().replace(/\W+/g, '-')}.png` });
      const l = await page.evaluate(pickLastLayout);
      if (l) {
        layouts++;
        if (l.after.at(-1) !== 'true' || l.after.filter((x) => x === 'true').length !== 1) layoutFailures.push(`${name}: ${l.before.join('/')} → ${l.after.join('/')}`);
        else if (process.env.EDITOR_SHOTS) await page.screenshot({ path: `${process.env.EDITOR_SHOTS}/dialog-${name.replace(/^Glasshaus · /, '').toLowerCase().replace(/\W+/g, '-')}-layout.png` });
      }
      const before = (await ws({ type: 'lovelace/config', url_path: urlPath })).views[0].cards.length;
      await page.locator('hui-dialog-edit-card ha-button').filter({ hasText: /^\s*Save\s*$/ }).last().click();
      let after = before;
      for (let i = 0; i < 20 && after === before; i++) { await page.waitForTimeout(250); after = (await ws({ type: 'lovelace/config', url_path: urlPath })).views[0].cards.length; }
      if (after === before) failures.push(`${name}: "Save" added nothing`); else registered++;
    } catch (err) {
      failures.push(`${name}: ${err.message.split('\n')[0].slice(0, 100)}`);
      await page.keyboard.press('Escape').catch(() => {});
    }
  }
  results.push(['Editor layouts: a thumbnail sets the card\'s layout', layouts > 0 && !layoutFailures.length,
    layoutFailures.length ? layoutFailures.join(' ; ') : `${layouts} cards with layouts, last layout picked in each`]);
  results.push(['Visual editor of each card: opens, previews, saves', !failures.length, failures.length ? failures.join(' ; ') : `${registered} cards added through the editor`]);
  await ws({ type: 'lovelace/config/save', url_path: urlPath, config }); // puts the test dashboard back as it was
  return results;
}
