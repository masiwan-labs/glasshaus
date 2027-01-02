// Four drawn rooms in one picture, in the evening, in English and French (-fr): docs/images/showcase/drawn-rooms.webp (READMEs and website).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Browser } from 'playwright';
import { openDemo } from './page-demo.ts';

export async function roomImage(browser: Browser, output: URL): Promise<void> {
  const tmp = mkdtempSync(join(tmpdir(), 'glasshaus-rooms-'));
  try {
    for (const lang of ['en', 'fr'] as const) {
      const { page, context } = await openDemo(browser, { width: 1240, height: 760 }, { format: 'desktop', lang, names: true, scale: 1.5, calm: true });
      await page.addStyleTag({ content: 'glasshaus-voice,glasshaus-pill{display:none!important}' });
      await page.evaluate(() => {
        const view = document.querySelector<HTMLElement>('.view')!;
        view.innerHTML = '<div id="rooms" style="display:grid;grid-template-columns:1fr 1fr;gap:20px;padding:28px;box-sizing:border-box;width:1240px;max-width:none"></div>';
        for (const area of ['living_room', 'kitchen', 'bedroom', 'bathroom']) {
          const el = document.createElement('glasshaus-room-scene-card') as any;
          el.setConfig({ type: 'custom:glasshaus-room-scene-card', area, height: 320 });
          document.getElementById('rooms')!.append(el);
          (window as any).__glasshausDemo.follow(el);
        }
      });
      await page.waitForTimeout(1400);
      const png = join(tmp, `${lang}.png`);
      await page.screenshot({ path: png, clip: (await page.locator('#rooms').boundingBox())! });
      await context.close();
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-c:v', 'libwebp', '-frames:v', '1', '-quality', '86', '-compression_level', '6', new URL(`showcase/drawn-rooms${lang === 'fr' ? '-fr' : ''}.webp`, output).pathname]);
    }
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}
