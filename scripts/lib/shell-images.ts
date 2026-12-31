// The live pill and the glass notifications at the top of a dashboard, in English and French (-fr):
// docs/images/ha/pill.webp and docs/images/ha/notifications.webp (READMEs and website)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Browser, Page } from 'playwright';
import { openDemo } from './page-demo.ts';

const WIDTH = 1440;
const DISHWASHER = { en: 'Dishwasher', fr: 'Lave-vaisselle' };
const TOASTS = {
  en: [['Washing machine finished', 'It can be emptied'], ['Someone is at the door', 'Front door']],
  fr: [['Lave-linge : c’est fini', 'Vous pouvez le vider'], ['Quelqu’un sonne à la porte', 'Porte d’entrée']],
};

/* Only the top of the dashboard: without the demo's own pill, nor the navigation bar and the microphone at the bottom */
const clear = (page: Page, room: number) => page.addStyleTag({ content: `.view{border-top:${room}px solid transparent!important}glasshaus-nav-card,glasshaus-voice,glasshaus-pill:not(.shot){display:none!important}` });

export async function shellImages(browser: Browser, output: URL): Promise<void> {
  const tmp = mkdtempSync(join(tmpdir(), 'glasshaus-shell-'));
  const save = (png: string, name: string) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-c:v', 'libwebp', '-frames:v', '1', '-quality', '86', '-compression_level', '6', new URL(`ha/${name}.webp`, output).pathname]);
  try {
    for (const lang of ['en', 'fr'] as const) {
      const end = lang === 'fr' ? '-fr' : '';
      {
        const height = 438;
        const { page, context } = await openDemo(browser, { width: WIDTH, height }, { format: 'desktop', lang, names: true, scale: 1 });
        await clear(page, 72);
        await page.evaluate(() => {
          const pill = document.createElement('glasshaus-pill') as any;
          pill.className = 'shot';
          document.body.append(pill);
          pill.hass = (window as any).__glasshausHass;
          pill.anchor = document.body;
          pill.place({ top: 12, centre: innerWidth / 2, narrow: false });
        });
        const pill = page.locator('glasshaus-pill.shot');
        await pill.locator('.row').click();
        /* Its dots, up to the dishwasher: a progress bar, an end time and a button */
        for (let i = 0; i < 6 && !(await pill.locator('.row').innerText()).includes(DISHWASHER[lang]); i++) { await pill.locator('.row').press('ArrowRight'); await page.waitForTimeout(150); }
        await pill.locator('.row', { hasText: DISHWASHER[lang] }).waitFor({ timeout: 3000 });
        await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
        await page.mouse.move(0, 0);
        await page.waitForTimeout(900);
        await page.screenshot({ path: join(tmp, 'pill.png') });
        await context.close();
        save(join(tmp, 'pill.png'), `pill${end}`);
      }
      {
        const { page, context } = await openDemo(browser, { width: WIDTH, height: 348 }, { format: 'desktop', look: 'light', lang, names: true, scale: 1 });
        await clear(page, 40);
        await page.evaluate((texts) => {
          const host = document.createElement('glasshaus-toasts') as any;
          document.body.append(host);
          host.hass = (window as any).__glasshausHass;
          host.show({ id: 'bell', title: texts[1][0], message: texts[1][1], icon: 'mdi:bell-ring-outline', level: 'critical' });
          host.show({ id: 'machine', title: texts[0][0], message: texts[0][1], icon: 'mdi:washing-machine', level: 'success', duration: 0 });
        }, TOASTS[lang]);
        await page.waitForTimeout(900);
        await page.screenshot({ path: join(tmp, 'notifications.png') });
        await context.close();
        save(join(tmp, 'notifications.png'), `notifications${end}`);
      }
    }
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}
