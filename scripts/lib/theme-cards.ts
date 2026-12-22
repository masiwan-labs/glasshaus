// README theme cards (Midnight, Frost, Pastel, Aurora, Dune, Graphite, Sage, the pastel and vivid series, Auto; English and French): each theme's own background and glass,
// with a sample room card, its name and its mood. Colours come from themes/glasshaus-themes.yaml (npm run build first).
// Drawn at 3×: the READMEs show them two by two (width 49%).
import type { Browser } from 'playwright';
import { readFileSync } from 'node:fs';
import * as yaml from 'js-yaml';
import { manropeStyle } from './font.ts';

type Vars = Record<string, string>;
const IDS = ['midnight', 'frost', 'pastel', 'aurora', 'dune', 'graphite', 'sage', 'blossom', 'sky', 'mint', 'coral', 'electric', 'citrus', 'auto'] as const;
type Id = (typeof IDS)[number];
type Texts = { room: string; state: string; on: string; moods: Record<Id, string> };
const TEXTS: Record<'en' | 'fr', Texts> = {
  en: { room: 'Living room', state: '2 lights on · 21.5°', on: 'On', moods: { midnight: 'Dark glass over a blue and amber night', frost: 'Bright, white frosted glass', pastel: 'Soft lavender, dark round buttons', aurora: 'Northern lights, green and violet', dune: 'Warm sand, late afternoon light', graphite: 'Matte black, almost no colour', sage: 'Calm plant green', blossom: 'Powder pink, light or dark', sky: 'Powder blue, light or dark', mint: 'Fresh mint green, light or dark', coral: 'Vivid coral and pink, light or dark', electric: 'Vivid blue and violet, light or dark', citrus: 'Vivid lemon and lime, light or dark', auto: 'Frost by day, Midnight at night' } },
  fr: { room: 'Salon', state: '2 lumières · 21,5°', on: 'Allumé', moods: { midnight: 'Verre sombre sur une nuit bleue et ambre', frost: 'Verre blanc dépoli, lumineux', pastel: 'Lavande douce, boutons ronds sombres', aurora: 'Aurore boréale, vert et violet', dune: 'Sable chaud, lumière de fin de journée', graphite: 'Noir mat, presque sans couleur', sage: 'Vert végétal apaisé', blossom: 'Rose poudré, clair ou sombre', sky: 'Bleu poudré, clair ou sombre', mint: 'Vert menthe frais, clair ou sombre', coral: 'Corail et rose vifs, clair ou sombre', electric: 'Bleu et violet vifs, clair ou sombre', citrus: 'Citron et citron vert vifs, clair ou sombre', auto: 'Frost le jour, Midnight la nuit' } },
};
export const THEME_CARDS = IDS.flatMap((id) => [
  { id, lang: 'en' as const, file: `theme-${id}.png` }, { id, lang: 'fr' as const, file: `theme-${id}-fr.png` }]);

const lamp = (c: string) => `<svg viewBox="0 0 24 24" width="17" height="17"><path fill="${c}" d="M12 2a7 7 0 0 0-4 12.74V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.26A7 7 0 0 0 12 2Zm-3 18a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1v-1H9v1Z"/></svg>`;

/* The sample card, in one theme's colours */
const sample = (v: Vars, t: Texts) => `<div class="glass" style="background:${v['gh-glass']};border-color:${v['gh-stroke']};color:${v['gh-text']}">
  <span class="ic" style="background:${v['gh-on']}">${lamp(v['gh-on-text'])}</span>
  <span class="tx"><b>${t.room}</b><small style="color:${v['gh-muted']}">${t.state}</small></span>
  <span class="pill" style="background:${v['gh-button']};color:${v['gh-button-text']}">${t.on}</span></div>`;

export async function renderThemeCards(browser: Browser, themesFile: URL, folder: URL) {
  const themes = yaml.load(readFileSync(themesFile, 'utf8')) as Record<string, any>;
  // One look, or two (light and dark, drawn side by side)
  const looks = Object.fromEntries(IDS.map((id) => {
    const theme = themes[`Glasshaus ${id[0].toUpperCase()}${id.slice(1)}`];
    return [id, theme.modes.light && theme.modes.dark ? [theme.modes.light, theme.modes.dark] : [theme]];
  })) as Record<Id, Vars[]>;
  const page = await browser.newPage({ viewport: { width: 500, height: 300 }, deviceScaleFactor: 3 });
  for (const c of THEME_CARDS) {
    const t = TEXTS[c.lang];
    const name = c.id[0].toUpperCase() + c.id.slice(1);
    const [base, night] = looks[c.id];
    const inner = night ? `<div class="half" style="background:${base['lovelace-background']}">${sample(base, t)}</div>
        <div class="half dark" style="background:${night['lovelace-background']}">${sample(night, t)}</div>`
      : `<div class="full">${sample(base, t)}</div>`;
    const textColor = base['gh-text'];
    await page.setContent(`<!doctype html><html><head>${manropeStyle()}<style>
body{margin:0;background:transparent;font-family:Manrope,'Segoe UI',system-ui,sans-serif}
#c{position:relative;width:400px;height:230px;border-radius:24px;overflow:hidden;background:${base['lovelace-background']};
 box-shadow:inset 0 0 0 1px rgba(120,130,160,.22)}
.full{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding-bottom:58px}
.half{position:absolute;top:0;bottom:0;width:400px;display:flex;align-items:center;justify-content:center;padding-bottom:58px}
.half:first-child{left:0;clip-path:polygon(0 0,52% 0,92% 100%,0 100%)}
.half.dark{left:0;clip-path:polygon(52% 0,100% 0,100% 100%,92% 100%)}
.glass{display:flex;align-items:center;gap:11px;width:250px;padding:12px 12px 12px 12px;border-radius:20px;border:1px solid;
 backdrop-filter:blur(14px) saturate(150%);box-shadow:0 10px 24px -14px rgba(10,16,40,.45)}
.ic{flex:none;display:flex;width:36px;height:36px;border-radius:50%;align-items:center;justify-content:center}
.tx{flex:1;display:flex;flex-direction:column;line-height:1.25;min-width:0}
.tx b{font-size:14px;font-weight:700}.tx small{font-size:11.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pill{flex:none;font-size:11px;font-weight:700;padding:5px 10px;border-radius:999px}
.cap{position:absolute;left:22px;right:22px;bottom:18px;color:${textColor}}
.cap b{display:block;font-size:19px;font-weight:800;letter-spacing:-.2px}
.cap span{display:block;font-size:12.5px;font-weight:600;opacity:.72;margin-top:1px}
${night ? `.cap{color:${textColor};text-shadow:0 0 12px rgba(255,255,255,.8)}` : ''}
</style></head><body><div id="c">${inner}<div class="cap"><b>Glasshaus ${name}</b><span>${t.moods[c.id]}</span></div></div></body></html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(150);
    await page.locator('#c').screenshot({ path: new URL(c.file, folder).pathname, omitBackground: true });
  }
  await page.close();
}
