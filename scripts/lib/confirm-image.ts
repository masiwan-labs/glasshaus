// The question before a sensitive action, on a phone, in English and French (-fr): docs/images/ha/confirm.webp (installation guide)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Browser } from 'playwright';
import { openDemo } from './page-demo.ts';

export async function confirmImage(browser: Browser, output: URL): Promise<void> {
  const tmp = mkdtempSync(join(tmpdir(), 'glasshaus-confirm-'));
  try {
    for (const lang of ['en', 'fr'] as const) {
      const { page, context } = await openDemo(browser, { width: 412, height: 780 }, { calm: true, lang, names: true });
      // The garage door is on another page of the demo: its real tile, out of sight, asks the question
      await page.evaluate(() => {
        const tile: any = document.createElement('glasshaus-tile-card');
        tile.setConfig({ type: 'custom:glasshaus-tile-card', entity: 'cover.garage' });
        tile.style.cssText = 'position:fixed;left:-999px;width:200px';
        document.body.append(tile);
        (window as any).__glasshausDemo.follow(tile);
      });
      await page.waitForTimeout(500);
      await page.locator('body > glasshaus-tile-card .card').first().evaluate((el) => (el as HTMLElement).click());
      await page.locator('glasshaus-confirm .in .box').waitFor({ timeout: 5000 });
      await page.waitForTimeout(500);
      const png = join(tmp, `${lang}.png`);
      await page.screenshot({ path: png });
      await context.close();
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-c:v', 'libwebp', '-frames:v', '1', '-quality', '86', '-compression_level', '6', new URL(`ha/confirm${lang === 'fr' ? '-fr' : ''}.webp`, output).pathname]);
    }
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}
