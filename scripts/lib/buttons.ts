// README buttons ("Visit the website", "Try the live demo", English and French), in the Glasshaus glass style.
// Drawn as PNG (not shields.io, not SVG) so the font and the glass look are the same on GitHub, in light and dark mode,
// and in the Home Assistant Marketplace. Drawn at the size the READMEs show them (30 px high, next to the
// 28 px Marketplace badges) and at 4×, so they stay sharp on every screen: the READMEs show them a little larger (height="46").
import type { Browser } from 'playwright';
import { manropeStyle } from './font.ts';

export const BUTTONS = [
  { file: 'button-website.png', label: 'Visit the website', kind: 'light' },
  { file: 'button-demo.png', label: 'Try the live demo', kind: 'dark' },
  { file: 'button-website-fr.png', label: 'Découvrir le site', kind: 'light' },
  { file: 'button-demo-fr.png', label: 'Essayer la démo', kind: 'dark' },
  { file: 'button-install.png', label: 'Install Glasshaus', kind: 'install' },
  { file: 'button-install-fr.png', label: 'Installer Glasshaus', kind: 'install' },
  // Before 0.7 (cards and themes downloaded apart): still shown by the glasshaus-themes README until it is archived
  { file: 'button-install-cards.png', label: 'Install the cards', kind: 'install' },
  { file: 'button-install-themes.png', label: 'Install the themes', kind: 'install' },
  { file: 'button-install-cards-fr.png', label: 'Installer les cards', kind: 'install' },
  { file: 'button-install-themes-fr.png', label: 'Installer les thèmes', kind: 'install' },
] as const;

export async function renderButtons(browser: Browser, logo: string, folder: URL) {
  const page = await browser.newPage({ viewport: { width: 600, height: 200 }, deviceScaleFactor: 4 });
  for (const b of BUTTONS) {
    const icon = b.kind === 'install'
      ? `<span class="dl"><svg viewBox="0 0 24 24" width="12" height="12"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19.5h14" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`
      : b.kind === 'light'
      ? `<span class="logo">${logo.replace(/width="64" height="64"/, 'width="18" height="18"')}</span>`
      : `<span class="play"><svg viewBox="0 0 24 24" width="9" height="9"><path d="M7 4.8v14.4a1 1 0 0 0 1.5.86l11.2-7.2a1 1 0 0 0 0-1.72L8.5 3.94A1 1 0 0 0 7 4.8Z" fill="#3a2706"/></svg></span>`;
    const arrow = `<svg class="arrow" viewBox="0 0 24 24" width="12" height="12"><path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    await page.setContent(`<!doctype html><html><head>
${manropeStyle()}
<style>
body{margin:0;background:transparent;font-family:Manrope,'Segoe UI',system-ui,sans-serif}
#wrap{display:inline-block;padding:2px 6px 6px}
.btn{position:relative;display:inline-flex;align-items:center;gap:7px;height:30px;padding:0 13px 0 6px;border-radius:999px;
 font-size:12.5px;font-weight:700;letter-spacing:0;white-space:nowrap;overflow:hidden}
.btn::before{content:"";position:absolute;inset:0;border-radius:inherit;padding:1px;pointer-events:none;
 -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}
.light{color:#14203d;background:linear-gradient(180deg,rgba(255,255,255,.96),rgba(232,240,252,.92)),radial-gradient(circle at 15% 0,#cfe6ff,transparent 60%);
 box-shadow:0 3px 7px -3px rgba(30,50,90,.30),0 1px 2px rgba(30,50,90,.12),inset 0 1px 0 #fff}
.light::before{background:linear-gradient(180deg,rgba(255,255,255,1),rgba(120,150,200,.45))}
.dark{color:#eef3ff;padding-left:5px;background:radial-gradient(80px 40px at 13px 50%,rgba(242,196,109,.30),transparent 70%),linear-gradient(135deg,#2c3d6b,#0e1528);
 box-shadow:0 3px 7px -3px rgba(10,16,32,.45),0 1px 2px rgba(10,16,32,.25),inset 0 1px 0 rgba(255,255,255,.22)}
.dark::before{background:linear-gradient(180deg,rgba(255,255,255,.75),rgba(125,185,238,.35))}
.install{color:#0b3550;background:linear-gradient(180deg,rgba(236,249,255,.98),rgba(205,236,252,.94));
 box-shadow:0 3px 7px -3px rgba(16,110,160,.35),0 1px 2px rgba(16,110,160,.15),inset 0 1px 0 #fff}
.install::before{background:linear-gradient(180deg,rgba(255,255,255,1),rgba(24,188,242,.55))}
.dl{display:flex;width:21px;height:21px;border-radius:50%;align-items:center;justify-content:center;
 background:radial-gradient(circle at 35% 30%,#6fd8fb,#18bcf2 60%,#0f9fd0);box-shadow:0 0 9px rgba(24,188,242,.45),inset 0 1px 0 rgba(255,255,255,.5)}
.logo{display:flex;width:21px;height:21px;align-items:center;justify-content:center}
.play{display:flex;width:21px;height:21px;border-radius:50%;align-items:center;justify-content:center;
 background:radial-gradient(circle at 35% 30%,#ffe2a6,#f2c46d 60%,#d9a347);box-shadow:0 0 9px rgba(242,196,109,.55),inset 0 1px 0 rgba(255,255,255,.6)}
.play svg{margin-left:1.5px}
.arrow{opacity:.55;margin-left:-1px}
</style></head><body><div id="wrap"><span class="btn ${b.kind}">${icon}<span>${b.label}</span>${b.kind === 'light' ? arrow : ''}</span></div></body></html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(150);
    await page.locator('#wrap').screenshot({ path: new URL(b.file, folder).pathname, omitBackground: true });
  }
  await page.close();
}
