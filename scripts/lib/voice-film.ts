// Animation of the voice command in the READMEs, in English and French (-fr): docs/images/ha/voice-film.webp
// The bottom of a phone: a touch on the microphone, the sentence, the lights go out, "Undo" brings them back. It ends as it
// starts, so it loops. The demo's own voice answers (demo/demo.js); the clock and the animations of the page advance frame
// by frame, so two runs give nearly the same film.
// Three of its frames side by side make the still of the website: docs/images/ha/voice.webp
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Browser } from 'playwright';
import { openDemo } from './page-demo.ts';

const FPS = 20, STEP = 1000 / FPS;
const WIDTH = 460, HEIGHT = 900, SHOWN = 560; // only the bottom of the phone

async function film(browser: Browser, lang: 'en' | 'fr', file: string, still: string) {
  const tmp = mkdtempSync(join(tmpdir(), 'glasshaus-voice-'));
  const { page, context } = await openDemo(browser, { width: WIDTH, height: HEIGHT }, { animations: true, calm: true, lang, names: true, scale: 1.5 });
  try {
    await page.addStyleTag({ content: `glasshaus-pill,glasshaus-toasts,.bar{display:none!important}.view{border-top-width:0!important}html{scrollbar-width:none}
      #finger{position:fixed;z-index:99;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:rgba(255,255,255,.35);border:2px solid rgba(255,255,255,.9);box-shadow:0 4px 16px rgba(0,0,0,.4);opacity:0;pointer-events:none}` });
    await page.evaluate(() => {
      document.body.append(Object.assign(document.createElement('div'), { id: 'finger' }), Object.assign(document.createElement('div'), { className: 'bar' })); // the demo takes the microphone away without its toolbar
      let seed = 7;
      Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; // the made-up loudness of the voice
      const lamp: any = [...document.querySelectorAll('.view glasshaus-tile-card')].find((el: any) => el._config.entity === 'light.living_room_lamp');
      dispatchEvent(new Event('resize')); // the bar leaves room for the microphone
      scrollTo(0, lamp.getBoundingClientRect().top + scrollY - 420);
    });
    await page.waitForTimeout(1500); // cards drawn, entrance over
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
    let n = 0;
    const moments: number[] = []; // the frames kept for the still
    const shoot = async (frames = 1) => {
      for (let i = 0; i < frames; i += 1) {
        await page.clock.runFor(STEP);
        await page.evaluate((step) => {
          const held: Map<Animation, number> = ((window as any).__held ||= new Map());
          const roots: (Document | ShadowRoot)[] = [document];
          for (const r of roots) r.querySelectorAll('*').forEach((el) => el.shadowRoot && roots.push(el.shadowRoot));
          for (const a of new Set(roots.flatMap((r) => r.getAnimations()))) {
            const at = held.has(a) ? held.get(a)! + step : 0, end = Number(a.effect?.getComputedTiming().endTime);
            held.set(a, at);
            if (at >= end) a.finish(); else { a.pause(); a.currentTime = at; }
          }
        }, STEP);
        await page.screenshot({ path: join(tmp, `${String(n++).padStart(4, '0')}.png`), clip: { x: 0, y: HEIGHT - SHOWN, width: WIDTH, height: SHOWN } });
      }
    };
    /* The finger comes, presses, goes */
    const touch = async (target: string) => {
      const b = (await page.locator(target).first().boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height / 2;
      const finger = (opacity: number, scale: number) => page.evaluate(([x, y, o, s]) => {
        Object.assign(document.getElementById('finger')!.style, { left: `${x}px`, top: `${y}px`, opacity: String(o), transform: `scale(${s})` });
      }, [x, y, opacity, scale] as const);
      for (const [o, s] of [[0.35, 1.3], [0.7, 1.15], [1, 1], [1, 0.8]]) { await finger(o, s); await shoot(); }
      await page.locator(target).first().evaluate((el) => (el as HTMLElement).click());
      for (const [o, s] of [[1, 0.78], [0.8, 0.95], [0.4, 1.15], [0, 1.3]]) { await finger(o, s); await shoot(); }
    };
    await shoot(16);
    moments.push(n - 1); // the microphone
    await touch('glasshaus-voice .mic');
    /* The bars of the voice follow the sound at once: their short glide would be cut at every frame */
    await page.locator('glasshaus-voice .wave').evaluate((el) => el.querySelectorAll('i').forEach((i) => { i.style.transition = 'none'; }));
    await shoot(4);
    moments.push(n - 1); // listens
    await shoot(59); // writes the sentence, looks for the answer
    await shoot(42); // the lights are off
    moments.push(n - 1);
    await touch('glasshaus-voice .btns button');
    await shoot(26); // everything is back
    /* Rounded corners, on GitHub's light or dark page */
    const mask = await browser.newPage({ viewport: { width: WIDTH * 1.5, height: SHOWN * 1.5 } });
    await mask.setContent('<body style="margin:0;background:#000"><div style="height:100vh;border-radius:42px;background:#fff"></div>');
    writeFileSync(join(tmp, 'mask.png'), await mask.screenshot());
    await mask.close();
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(tmp, '%04d.png'), '-loop', '1', '-i', join(tmp, 'mask.png'),
      '-filter_complex', '[1:v]format=gray[m];[0:v]format=rgba[v];[v][m]alphamerge=shortest=1', '-frames:v', String(n),
      '-c:v', 'libwebp_anim', '-pix_fmt', 'yuva420p', '-lossless', '0', '-quality', '86', '-compression_level', '5', '-loop', '0', file]);
    const three = await browser.newPage({ viewport: { width: 1440, height: 560 } });
    await three.setContent(`<body style="margin:0;padding:0 10px;display:flex;gap:20px;background:transparent">${moments.map((i) =>
      `<img src="data:image/png;base64,${readFileSync(join(tmp, `${String(i).padStart(4, '0')}.png`)).toString('base64')}" style="width:460px;height:560px;border-radius:28px">`).join('')}</body>`);
    const png = join(tmp, 'still.png');
    await three.screenshot({ path: png, omitBackground: true });
    await three.close();
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-c:v', 'libwebp', '-pix_fmt', 'yuva420p', '-frames:v', '1', '-quality', '86', '-compression_level', '6', still]);
  } finally { await context.close(); rmSync(tmp, { recursive: true, force: true }); }
}

export async function voiceFilm(browser: Browser, output: URL): Promise<void> {
  const file = (name: string, lang: string) => new URL(`ha/${name}${lang === 'fr' ? '-fr' : ''}.webp`, output).pathname;
  await Promise.all((['en', 'fr'] as const).map((lang) => film(browser, lang, file('voice-film', lang), file('voice', lang))));
}
