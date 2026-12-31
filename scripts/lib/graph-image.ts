// The four drawings of the Graph card in one picture, in English and French (-fr): docs/images/showcase/graphs.webp
// (READMEs and website). A finger is on the curve: the glass bead gives the time and the value under it.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Browser } from 'playwright';
import { openDemo } from './page-demo.ts';

const TEXT = {
  en: { temperature: 'Bedroom', power: 'Consumption', bars: 'Electricity', today: 'Today' },
  fr: { temperature: 'Chambre', power: 'Consommation', bars: 'Électricité', today: 'Aujourd’hui' },
};

export async function graphImage(browser: Browser, output: URL): Promise<void> {
  const tmp = mkdtempSync(join(tmpdir(), 'glasshaus-graphs-'));
  try {
    for (const lang of ['en', 'fr'] as const) {
      const t = TEXT[lang];
      const { page, context } = await openDemo(browser, { width: 1000, height: 560 }, { format: 'desktop', lang, names: true, scale: 2, time: new Date('2026-06-20T17:30:00') });
      await page.addStyleTag({ content: 'glasshaus-voice{display:none!important}' });
      await page.evaluate((cards) => {
        const view = document.querySelector<HTMLElement>('.view')!;
        view.innerHTML = '<div id="graphs" style="display:grid;grid-template-columns:1fr 1fr;gap:20px;padding:28px;box-sizing:border-box;width:1000px;align-items:stretch"></div>';
        for (const c of cards) {
          const el = document.createElement('glasshaus-graph-card') as any;
          el.setConfig({ type: 'custom:glasshaus-graph-card', graph_height: 120, ...c });
          document.getElementById('graphs')!.append(el);
          (window as any).__glasshausDemo.follow(el);
        }
      }, [
        { entity: 'sensor.bedroom_temperature', name: t.temperature, icon: 'mdi:bed-outline', graph_style: 'line' },
        { entity: 'sensor.office_co2', name: 'CO₂', icon: 'mdi:molecule-co2', graph_style: 'levels' },
        { entity: 'sensor.power', name: t.power, icon: 'mdi:flash', graph_style: 'compare' },
        { entity: 'sensor.power', name: t.bars, icon: 'mdi:transmission-tower', graph_style: 'bars', secondary_entity: 'sensor.energy_today', secondary_name: t.today },
      ]);
      await page.waitForTimeout(900);
      const plot = (await page.locator('glasshaus-graph-card').first().locator('.plot').boundingBox())!;
      const x = plot.x + plot.width * 0.62, y = plot.y + plot.height * 0.6;
      await page.mouse.move(x - 40, y);
      await page.mouse.move(x, y, { steps: 6 });
      await page.waitForTimeout(500);
      const box = (await page.locator('#graphs').boundingBox())!;
      const png = join(tmp, `${lang}.png`);
      await page.screenshot({ path: png, clip: box });
      await context.close();
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-c:v', 'libwebp', '-frames:v', '1', '-quality', '86', '-compression_level', '6', new URL(`showcase/graphs${lang === 'fr' ? '-fr' : ''}.webp`, output).pathname]);
    }
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}
