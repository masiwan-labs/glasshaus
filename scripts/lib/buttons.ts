// README buttons ("Visit the website", "Try the live demo", "Install in Home Assistant", English and French), in the Glasshaus glass style.
// Drawn as PNG (not shields.io, not SVG) so the font and the glass look are the same on GitHub, in light and dark mode,
// and in the Home Assistant Marketplace. The READMEs show them at half size (they are drawn at 2×).
import type { Browser } from 'playwright';

export const BUTTONS = [
  { file: 'button-website.png', label: 'Visit the website', kind: 'light' },
  { file: 'button-demo.png', label: 'Try the live demo', kind: 'dark' },
  { file: 'button-website-fr.png', label: 'Découvrir le site', kind: 'light' },
  { file: 'button-demo-fr.png', label: 'Essayer la démo', kind: 'dark' },
  // Links to my.home-assistant.io, which opens Glasshaus in the user's Marketplace (HACS), ready to install.
  { file: 'button-install.png', label: 'Install in Home Assistant', kind: 'install' },
  { file: 'button-install-fr.png', label: 'Installer dans Home Assistant', kind: 'install' },
] as const;

export async function renderButtons(browser: Browser, logo: string, folder: URL) {
  const page = await browser.newPage({ viewport: { width: 600, height: 200 }, deviceScaleFactor: 2 });
  for (const b of BUTTONS) {
    const icon = b.kind === 'light'
      ? `<span class="logo">${logo.replace(/width="64" height="64"/, 'width="26" height="26"')}</span>`
      : b.kind === 'install'
      ? `<span class="down"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M12 4v11M7 10.5l5 5 5-5M5.5 19.5h13" fill="none" stroke="#0b4f7a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`
      : `<span class="play"><svg viewBox="0 0 24 24" width="12" height="12"><path d="M7 4.8v14.4a1 1 0 0 0 1.5.86l11.2-7.2a1 1 0 0 0 0-1.72L8.5 3.94A1 1 0 0 0 7 4.8Z" fill="#3a2706"/></svg></span>`;
    const arrow = `<svg class="arrow" viewBox="0 0 24 24" width="16" height="16"><path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    await page.setContent(`<!doctype html><html><head>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@700&display=swap">
<style>
body{margin:0;background:transparent;font-family:Manrope,'Segoe UI',system-ui,sans-serif}
#wrap{display:inline-block;padding:10px 14px 16px}
.btn{position:relative;display:inline-flex;align-items:center;gap:10px;height:44px;padding:0 18px 0 9px;border-radius:999px;
 font-size:15.5px;font-weight:700;letter-spacing:-.1px;white-space:nowrap;overflow:hidden}
.btn::before{content:"";position:absolute;inset:0;border-radius:inherit;padding:1px;pointer-events:none;
 -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}
.light{color:#14203d;background:linear-gradient(180deg,rgba(255,255,255,.96),rgba(232,240,252,.92)),radial-gradient(circle at 15% 0,#cfe6ff,transparent 60%);
 box-shadow:0 6px 14px -4px rgba(30,50,90,.28),0 1px 2px rgba(30,50,90,.12),inset 0 1px 0 #fff}
.light::before{background:linear-gradient(180deg,rgba(255,255,255,1),rgba(120,150,200,.45))}
.dark{color:#eef3ff;padding-left:7px;background:radial-gradient(120px 60px at 18px 50%,rgba(242,196,109,.30),transparent 70%),linear-gradient(135deg,#2c3d6b,#0e1528);
 box-shadow:0 6px 14px -4px rgba(10,16,32,.45),0 1px 2px rgba(10,16,32,.25),inset 0 1px 0 rgba(255,255,255,.22)}
.dark::before{background:linear-gradient(180deg,rgba(255,255,255,.75),rgba(125,185,238,.35))}
.install{color:#fff;padding-left:7px;background:radial-gradient(120px 60px at 18px 50%,rgba(255,255,255,.28),transparent 70%),linear-gradient(135deg,#4cc3f7,#1677c4);
 text-shadow:0 1px 1px rgba(6,50,90,.35);
 box-shadow:0 6px 14px -4px rgba(18,90,150,.45),0 1px 2px rgba(18,90,150,.25),inset 0 1px 0 rgba(255,255,255,.45)}
.install::before{background:linear-gradient(180deg,rgba(255,255,255,.9),rgba(255,255,255,.25))}
.down{display:flex;width:30px;height:30px;border-radius:50%;align-items:center;justify-content:center;
 background:radial-gradient(circle at 35% 30%,#ffffff,#e3f4ff 65%,#bfe3fb);box-shadow:0 0 12px rgba(255,255,255,.45),inset 0 1px 0 #fff}
.logo{display:flex;width:30px;height:30px;align-items:center;justify-content:center}
.play{display:flex;width:30px;height:30px;border-radius:50%;align-items:center;justify-content:center;
 background:radial-gradient(circle at 35% 30%,#ffe2a6,#f2c46d 60%,#d9a347);box-shadow:0 0 14px rgba(242,196,109,.55),inset 0 1px 0 rgba(255,255,255,.6)}
.play svg{margin-left:2px}
.arrow{opacity:.55;margin-left:-2px}
</style></head><body><div id="wrap"><span class="btn ${b.kind}">${icon}<span>${b.label}</span>${b.kind === 'light' ? arrow : ''}</span></div></body></html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(150);
    await page.locator('#wrap').screenshot({ path: new URL(b.file, folder).pathname, omitBackground: true });
  }
  await page.close();
}
