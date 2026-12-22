// Generates the logo PNGs and the GitHub social preview from docs/brand/logo.svg (the only source of the logo).
// Run by hand after changing the logo: npm run brand (after npm run build). Optional browser: CHROME_PATH=/usr/bin/google-chrome
// The results are committed: docs/brand/logo-32.png (old browsers' tab icon), logo-180.png (phone home screen),
// logo-512.png (avatars, large uses), social-preview.png (to upload in Settings › General › Social preview)
// and the README buttons button-*.png (scripts/lib/buttons.ts).
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { openDemo } from './lib/page-demo.ts';
import { BUTTONS, renderButtons } from './lib/buttons.ts';
import { THEME_CARDS, renderThemeCards } from './lib/theme-cards.ts';

const brand = new URL('../docs/brand/', import.meta.url);
const logo = readFileSync(new URL('logo.svg', brand), 'utf8');
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});

/* 1. The logo at fixed sizes, on a transparent background */
for (const size of [32, 180, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<body style="margin:0;background:transparent">${logo.replace(/width="64" height="64"/, `width="${size}" height="${size}"`)}</body>`);
  await page.screenshot({ path: new URL(`logo-${size}.png`, brand).pathname, omitBackground: true });
  await page.close();
}

/* 2. Social preview (1280×640): name, tagline and the home view on a phone in three looks */
const shots: string[] = [];
for (const [theme, look] of [['Glasshaus Midnight', 'dark'], ['Glasshaus Midnight', 'light'], ['Glasshaus Pastel', 'light']]) {
  const { page, context } = await openDemo(browser, { width: 390, height: 820 }, { theme, look });
  await page.evaluate(() => (window as any).__glasshausDemo.navigate('/my-home/home'));
  await page.waitForTimeout(700);
  shots.push(`data:image/png;base64,${(await page.screenshot()).toString('base64')}`);
  await context.close();
}
const phone = (src: string, style: string) => `<div class="phone" style="${style}"><img src="${src}"></div>`;
const page = await browser.newPage({ viewport: { width: 1280, height: 640 } });
await page.setContent(`<!doctype html><html><head><style>
body{margin:0;width:1280px;height:640px;overflow:hidden;position:relative;font-family:Inter,system-ui,-apple-system,'Segoe UI',sans-serif;color:#eef2fa;
 background:radial-gradient(circle at 12% 18%,#2f4170 0,transparent 42%),radial-gradient(circle at 78% 95%,#7a5330 0,transparent 40%),radial-gradient(circle at 95% 10%,#4a3f7a 0,transparent 35%),#0c111e}
.text{position:absolute;left:68px;top:0;bottom:0;width:470px;display:flex;flex-direction:column;justify-content:center}
.title{display:flex;align-items:center;gap:16px}.title svg{width:64px;height:64px}
h1{margin:0;font-size:68px;font-weight:700;letter-spacing:-1.5px;line-height:1}
.ha{margin:14px 0 0;font-size:36px;font-weight:700;color:#41bdf5;letter-spacing:-.5px}
.tag{margin:26px 0 0;font-size:25px;line-height:1.4;font-weight:500;opacity:.9}
.sub{margin:12px 0 0;font-size:18px;opacity:.62;line-height:1.5}
.pills{margin-top:28px;display:flex;gap:10px}
.pill{padding:8px 16px;border-radius:999px;background:rgba(255,255,255,.10);border:1px solid rgba(255,255,255,.18);font-size:17px;font-weight:600}
.phone{position:absolute;width:300px;height:640px;border-radius:42px;padding:8px;background:#05070c;box-shadow:0 30px 60px rgba(0,0,0,.5),0 0 0 1px rgba(255,255,255,.14)}
.phone img{width:100%;height:100%;object-fit:cover;object-position:top;border-radius:34px;display:block}
</style></head><body>
<div class="text"><div class="title">${logo}<h1>Glasshaus</h1></div><p class="ha">for Home Assistant</p>
<p class="tag">Frosted-glass cards and themes.<br>Elegant, minimal, ready to use.</p>
<p class="sub">English &amp; French · install from the Marketplace</p>
<div class="pills"><span class="pill">12 themes</span><span class="pill">Light and dark</span></div></div>
${phone(shots[2], 'left:950px;top:110px;transform:rotate(6deg)')}
${phone(shots[0], 'left:600px;top:110px;transform:rotate(-6deg)')}
${phone(shots[1], 'left:775px;top:60px;z-index:2')}
</body></html>`);
await page.waitForTimeout(400);
await page.screenshot({ path: new URL('social-preview.png', brand).pathname });

/* 3. README buttons (website and demo, English and French) */
await renderButtons(browser, logo, brand);

/* 4. README theme cards (English and French), from the generated themes */
const themeImages = new URL('../docs/images/themes/', import.meta.url);
mkdirSync(themeImages, { recursive: true });
await renderThemeCards(browser, new URL('../themes/glasshaus-themes.yaml', import.meta.url), themeImages);
await browser.close();
console.log(`docs/brand/: logo-32.png, logo-180.png, logo-512.png, social-preview.png, ${BUTTONS.map((b) => b.file).join(', ')}; docs/images/themes/: ${THEME_CARDS.map((c) => c.file).join(', ')}`);
