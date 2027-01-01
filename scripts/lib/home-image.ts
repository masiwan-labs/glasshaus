// The home page on a phone, in three steps, in English and French (-fr): the header closed, the header unfolded,
// then the weather's details window. docs/images/ha/home.webp (READMEs and website)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Browser } from 'playwright';
import { openDemo } from './page-demo.ts';

const PHONE = { width: 412, height: 780 };

export async function homeImage(browser: Browser, output: URL): Promise<void> {
  const tmp = mkdtempSync(join(tmpdir(), 'glasshaus-home-'));
  try {
    for (const lang of ['en', 'fr'] as const) {
      const { page, context } = await openDemo(browser, PHONE, { lang, names: true });
      const shots: string[] = [];
      const shoot = async () => { await page.mouse.move(0, 0); await page.waitForTimeout(900); shots.push((await page.screenshot()).toString('base64')); };
      await shoot();
      const go = page.locator('glasshaus-header-card .go').first();
      await go.click();
      await shoot();
      await go.click();
      await page.waitForTimeout(600);
      const weather = (await page.locator('glasshaus-weather-card .card').first().boundingBox())!;
      await page.mouse.move(weather.x + weather.width / 2, weather.y + 40);
      await page.mouse.down(); await page.waitForTimeout(900); await page.mouse.up();
      await page.locator('glasshaus-popup .sheet').waitFor({ timeout: 5000 });
      await shoot();
      await context.close();

      const board = await browser.newPage({ viewport: { width: 1440, height: 892 }, deviceScaleFactor: 1 });
      await board.setContent(`<style>html{background:transparent}body{margin:0;height:892px;display:flex;justify-content:space-evenly;align-items:center}
        img{width:432px;height:818px;border-radius:44px;box-shadow:0 0 0 1px #7f7f7f66,0 18px 40px #0005}</style>${shots.map((s) => `<img src="data:image/png;base64,${s}">`).join('')}`);
      await board.waitForTimeout(200);
      const png = join(tmp, `${lang}.png`);
      await board.screenshot({ path: png, omitBackground: true });
      await board.close();
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-c:v', 'libwebp', '-pix_fmt', 'yuva420p', '-frames:v', '1', '-quality', '86', '-compression_level', '6', new URL(`ha/home${lang === 'fr' ? '-fr' : ''}.webp`, output).pathname]);
    }
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}
