/* Weather backgrounds: one drawing per scene (sky, mountains, sea, forest, city, glass house), all lit by the same
   sky. The colours of the ground are mixed with the colour of the horizon, so that far things fade into the air. */
export const SCENES = ['sky', 'mountains', 'sea', 'forest', 'city', 'house'] as const;
export type Scene = typeof SCENES[number];
export type Moment = 'dawn' | 'day' | 'dusk' | 'night';

type Sky = { top: string; mid: string; low: string; sun: string; cloud: string; shade: string; cover: number; moment: Moment; cond: string; snow: boolean; lit: boolean };

const mix = (a: string, b: string, t: number): string => {
  const ch = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * t).toString(16).padStart(2, '0')).join('')}`;
};
/* Always the same "random" numbers, so that a card never changes when it is drawn again */
const rnd = (seed: number) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
const list = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('');
const r1 = (n: number) => Math.round(n * 10) / 10;

const CLEAR: Record<Moment, string[]> = {
  dawn: ['#4a6aa8', '#c397b4', '#ffd3a8'], day: ['#2f74c4', '#6aa6df', '#cbe2f3'],
  dusk: ['#2c3068', '#9c5580', '#ff9f66'], night: ['#070d22', '#121d42', '#30406f'],
};
const GREY: Record<string, string[]> = {
  cloud: ['#62738a', '#8997aa', '#bcc6d0'], rain: ['#38475c', '#56667b', '#8a98a8'], snow: ['#7f90a8', '#a5b3c6', '#dde5ee'],
  storm: ['#1f2338', '#383c58', '#6d6a88'], fog: ['#8794a4', '#a7b2be', '#d0d7dd'],
};
/* Which grey, how much of it, and how many clouds */
const WEATHER: Record<string, [string, number, number]> = {
  sunny: ['cloud', 0, 0], 'clear-night': ['cloud', 0, 0], partlycloudy: ['cloud', 0.12, 1], windy: ['cloud', 0.1, 1], 'windy-variant': ['cloud', 0.45, 2],
  cloudy: ['cloud', 0.75, 2], fog: ['fog', 0.85, 0], rainy: ['rain', 0.85, 2], pouring: ['rain', 1, 2], snowy: ['snow', 0.85, 2],
  'snowy-rainy': ['snow', 0.9, 2], hail: ['rain', 0.7, 2], lightning: ['storm', 0.95, 2], 'lightning-rainy': ['storm', 1, 2],
};

const skyOf = (cond: string, moment: Moment): Sky => {
  const [kind, t, cover] = WEATHER[cond] || WEATHER.partlycloudy;
  const night = moment === 'night';
  const grey = GREY[kind].map((c, i) => (night ? mix(c, '#0a1026', 0.78) : moment === 'day' ? c : mix(c, CLEAR[moment][i], 0.38)));
  const [top, mid, low] = CLEAR[moment].map((c, i) => mix(c, grey[i], t));
  const sun = { dawn: '#ffe3bd', day: '#fff6d8', dusk: '#ffd09a', night: '#eef1ff' }[moment];
  const wet = kind === 'rain' || kind === 'storm';
  return { top, mid, low, sun, cover, moment, cond, snow: /snow/.test(cond), lit: night || moment === 'dusk' || wet,
    cloud: night ? mix(mid, '#aab8e0', 0.3) : wet ? mix(low, '#ffffff', 0.12) : mix('#ffffff', low, moment === 'day' ? 0.05 : 0.35),
    shade: wet ? mix(top, mid, 0.4) : mix(mid, top, 0.25) };
};

/* Colour of something on the ground: "far" from 0 (near) to 1 (lost in the air) */
const tone = (k: Sky, base: string, far: number, snowy = 0.88): string => {
  let c = k.snow ? mix(base, '#edf2f9', snowy) : base;
  if (k.moment === 'night') c = mix(c, '#080e22', k.snow ? 0.62 : 0.74);
  else if (k.moment === 'dusk') c = mix(c, '#2b1b3f', 0.5);
  else if (k.moment === 'dawn') c = mix(c, '#5a4a74', 0.3);
  else if (/rain|pour|light|hail/.test(k.cond)) c = mix(c, '#2b3546', 0.35);
  return mix(c, k.low, k.cond === 'fog' ? Math.min(1, far * 0.75 + 0.3) : far);
};

/* A soft cloud: round puffs that fade at the edge (no blur filter, too slow on old tablets) */
const cloud = (x: number, y: number, s: number, o: number, cls = '') => `<g class="cloud ${cls}"><g transform="translate(${x} ${y}) scale(${s})" opacity="${o}">
  <ellipse cx="4" cy="15" rx="92" ry="21" fill="url(#gCs)"/>${[[-52, 8, 27], [-26, -4, 33], [10, -13, 41], [44, -1, 32], [68, 9, 22], [-6, 7, 40], [30, 8, 34]]
    .map(([a, b, r]) => `<ellipse cx="${a}" cy="${b}" rx="${r}" ry="${r1(r * 0.8)}" fill="url(#gC)"/>`).join('')}</g></g>`;

/* A mountain or hill line: "rough" adds small rocks to the large shapes */
const ridge = (seed: number, y: number, amp: number, rough: number, step = 8, peak = 0) => {
  const rand = rnd(seed); const p = [rand() * 6, rand() * 6, rand() * 6];
  let d = `M-10 640L-10 ${y}`;
  for (let x = -10; x <= 610; x += step) {
    const big = Math.sin(x / 83 + p[0]) * 0.55 + Math.sin(x / 41 + p[1]) * 0.3 + Math.sin(x / 19 + p[2]) * 0.15 * rough;
    const top = peak ? Math.max(0, 1 - Math.abs(x - 395) / 150) * peak : 0;
    d += `L${x} ${r1(y - big * amp - top - (rand() - 0.5) * rough * 9)}`;
  }
  return `${d}L610 640Z`;
};
const hill = (y: number, a: number, b: number) => `M-10 640V${y}C120 ${y - a} 220 ${y + b} 330 ${y - b * 0.4}S520 ${y - a} 610 ${y - a * 0.4}V640Z`;
const mist = (k: Sky, y: number, o: number, h = 46) => `<rect x="-10" y="${y}" width="620" height="${h}" fill="url(#gM)" opacity="${k.cond === 'fog' ? Math.min(1, o + 0.3) : o}"/>`;

const pine = (x: number, y: number, h: number, w = 0.4) => {
  const n = 5; let l = ''; let r = '';
  for (let i = 1; i <= n; i++) {
    const yy = y - h + (h * 0.93 * i) / n; const ww = (h * w * i) / n / 1.6;
    l += `L${r1(x - ww)} ${r1(yy)}L${r1(x - ww * 0.55)} ${r1(yy - h * 0.035)}`;
    r = `L${r1(x + ww * 0.55)} ${r1(yy - h * 0.035)}L${r1(x + ww)} ${r1(yy)}${r}`;
  }
  return `M${x} ${r1(y - h)}${l}L${x - 1.2} ${y}L${x + 1.2} ${y}${r}Z`;
};
const pines = (seed: number, y: number, h: number, gap: number, wave = 10) => {
  const rand = rnd(seed); let d = '';
  for (let x = -14; x < 614; x += gap * (0.6 + rand() * 0.8)) d += pine(r1(x), r1(y + Math.sin(x / 70 + seed) * wave), r1(h * (0.6 + rand() * 0.6)));
  return `${d}M-10 640V${y - 6}Q150 ${y - 6 - wave} 300 ${y - 4}T610 ${y - 6}V640Z`;
};

const sunAt = (k: Sky, y: number) => (k.moment === 'day' || k.moment === 'night' ? [408, 88] : [392, y]);

const SCENE: Record<Scene, (k: Sky) => string> = {
  /* Above the clouds: nothing but air */
  sky: () => {
    const front = `${cloud(60, 236, 1.3, 0.95)}${cloud(520, 240, 1.4, 0.95, 'c2')}${cloud(250, 250, 1.4, 0.95, 'c2')}${cloud(400, 262, 1.5, 1)}${cloud(120, 282, 1.8, 1)}${cloud(560, 292, 1.9, 1, 'c2')}${cloud(320, 304, 2, 1)}`;
    return `${cloud(170, 190, 0.8, 0.6, 'c2')}${cloud(455, 184, 1, 0.8)}${cloud(330, 206, 0.9, 0.75, 'c2')}${cloud(30, 200, 1, 0.7)}${cloud(570, 208, 1, 0.8)}
      <rect x="-10" y="225" width="620" height="415" fill="url(#gKf)"/>${front.replaceAll('url(#gC)', 'url(#gK)')}`;
  },

  /* A high summit and its lake */
  mountains: (k) => {
    const rock = tone(k, '#51627e', 0.34); const light = mix(rock, k.sun, k.moment === 'night' ? 0.1 : 0.2);
    const cap = mix(tone(k, '#ffffff', 0.12), k.sun, 0.1); const capShade = mix(cap, rock, 0.45);
    const land = `<path d="${ridge(11, 168, 22, 0.8)}" fill="${tone(k, '#6d7f9c', 0.66)}"/>
      <path d="M205 216L262 164L290 172L332 118L346 122L392 74L418 104L432 100L478 152L500 146L590 216Z" fill="${rock}"/>
      <path d="M392 74L384 108L398 128L380 158L394 184L386 216H205L262 164L290 172L332 118L346 122Z" fill="${light}"/>
      <path d="M392 74L418 104L432 100L456 127L438 122L428 134L414 120L404 130L397 124L384 108Z" fill="${capShade}"/>
      <path d="M392 74L384 108L398 126L386 130L374 118L362 134L350 124L336 138L332 118L346 122Z" fill="${cap}"/>
      <path d="${ridge(29, 186, 12, 0.5)}" fill="${tone(k, '#40586a', 0.3)}"/>${mist(k, 160, 0.4)}
      <path d="${pines(7, 214, 24, 9, 4)}" fill="${tone(k, '#1f3d3a', 0.1, 0.35)}"/>`;
    return `${land}<g><rect x="-10" y="213" width="620" height="427" fill="${mix(k.low, k.top, 0.45)}"/>
      <svg x="-10" y="213" width="620" height="427" viewBox="-10 213 620 427"><g transform="translate(0 426) scale(1 -1)" opacity=".42">${land}</g></svg>
      <rect x="-10" y="213" width="620" height="427" fill="url(#gW)"/>
      <g stroke="${k.sun}" stroke-linecap="round" opacity=".3">${list(9, (i) => `<path class="star" style="animation-delay:-${i * 0.7}s" d="M${330 + ((i * 47) % 120)} ${221 + i * 8}h${16 + (i * 13) % 34}" stroke-width="1.2"/>`)}</g></g>`;
  },

  /* The open sea, a cape and its lighthouse */
  sea: (k) => {
    const [sx] = sunAt(k, 0); const water = mix(mix('#2a7fa6', k.mid, 0.4), '#07101f', k.moment === 'night' ? 0.6 : k.moment === 'day' ? 0 : 0.3);
    const rock = tone(k, '#34454f', 0.08, 0.5); const white = tone(k, '#f7f4ee', 0.05, 0); const red = tone(k, '#d0533f', 0.05, 0);
    return `<path d="M-10 172C60 158 120 152 190 160S260 170 290 172Z" fill="${tone(k, '#6c8296', 0.6)}"/>
      <rect x="-10" y="170" width="620" height="470" fill="${water}"/><rect x="-10" y="170" width="620" height="470" fill="url(#gW)"/>
      <rect x="-10" y="169" width="620" height="22" fill="url(#gH)" opacity=".55"/>
      ${k.cover < 2 && k.cond !== 'fog' ? `<g fill="${k.sun}">${list(26, (i) => { const w = 6 + i * 1.5 + (i * 7) % 12; return `<rect class="star" style="animation-delay:-${(i * 1.3) % 5}s" x="${r1(sx - w / 2 + ((i * 37) % 17 - 8) * (0.4 + i / 14))}" y="${r1(173 + i * i * 0.17 + i * 0.7)}" width="${r1(w)}" height="${r1(1 + i * 0.05)}" rx="1" opacity="${r1(0.75 - i * 0.02)}"/>`; })}</g>` : ''}
      <g fill="none" stroke="${mix(water, '#ffffff', 0.4)}" stroke-linecap="round" opacity=".35">${list(16, (i) => `<path d="M${(i * 137) % 600} ${184 + ((i * 53) % 108)}q${8 + (i % 4) * 4} -3 ${18 + (i % 4) * 8} 0" stroke-width="1.1"/>`)}</g>
      <g class="boat"><path d="M296 166L296 143Q311 154 312 166Z" fill="${white}"/><path d="M293 166V148Q284 158 283 166Z" fill="${mix(white, water, 0.25)}"/><path d="M279 168H315L309 174.500H285Z" fill="${tone(k, '#2b3542', 0.05, 0)}"/></g>
      <path d="M402 186C408 170 420 168 428 164C442 157 470 160 492 150S560 138 610 134V206C540 200 470 200 402 186Z" fill="${rock}"/>
      <path d="M428 164C442 157 470 160 492 150S560 138 610 134V140C560 146 510 154 486 162S446 164 428 164Z" fill="${tone(k, '#6f8f62', 0.08, 0.85)}"/>
      ${k.lit ? '<path class="beam" d="M439 108L240 74V130Z" fill="url(#gB)"/>' : ''}
      <path d="M433 162L435 114H443L445 162Z" fill="${white}"/><path d="M434.300 130L434.800 120H443.200L443.700 130ZM433.500 148L434 139H444L444.500 148Z" fill="${red}"/>
      <path d="M432.500 114H445.500V111.500H432.500Z" fill="${rock}"/><rect x="435.500" y="103" width="7" height="9" fill="${k.lit ? '#ffe2a0' : mix(white, k.mid, 0.4)}"/><path d="M434 103.500Q439 95 444 103.500Z" fill="${red}"/>
      <path d="M448 161V152L455 147L462 152V160Z" fill="${mix(white, rock, 0.15)}"/>${k.lit ? '<rect x="453" y="153" width="3.500" height="4" fill="#ffd58a"/>' : ''}`;
  },

  /* Fir trees, one row behind the other in the mist */
  forest: (k) => `<path d="${ridge(17, 140, 24, 0.35)}" fill="${tone(k, '#5d7f86', 0.74)}"/>${mist(k, 128, 0.5)}
    <path d="${pines(3, 170, 34, 9, 12)}" fill="${tone(k, '#3f6b68', 0.58, 0.5)}"/>${mist(k, 152, 0.6)}
    <path d="${pines(8, 202, 54, 14, 10)}" fill="${tone(k, '#2c5852', 0.34, 0.45)}"/>${mist(k, 190, 0.5, 60)}
    <path d="${pines(14, 246, 84, 24, 8)}" fill="${tone(k, '#1d443e', 0.14, 0.35)}"/>${mist(k, 240, 0.32, 60)}
    <path d="${pine(462, 306, 176)}${pine(505, 310, 214)}${pine(548, 306, 160)}${pine(432, 310, 112)}${pine(40, 312, 120)}${pine(78, 312, 88)}${pine(8, 312, 150)}${pine(590, 310, 200)}" fill="${tone(k, '#12302c', 0.02, 0.22)}"/>`,

  /* A town at the water's edge: its windows light up when it gets dark */
  city: (k) => {
    const block = (seed: number, y: number, hMin: number, hMax: number, w: number, base: string, far: number, windows: boolean) => {
      const rand = rnd(seed); const fill = tone(k, base, far, 0.12); let d = ''; let lights = ''; let roofs = '';
      for (let x = -10; x < 610;) {
        const bw = Math.round(w * (0.7 + rand() * 0.8)); const near = Math.max(0, 1 - Math.abs(x + bw / 2 - 385) / 210);
        const h = Math.round(hMin + (hMax - hMin) * (0.25 * rand() + 0.75 * near * (0.45 + rand() * 0.55))); const top = y - h;
        d += `M${x} ${y}V${top}H${x + bw}V${y}Z`;
        const kind = Math.floor(rand() * 5);
        if (kind === 0) d += `M${x + bw / 2 - 0.7} ${top}V${top - 16}H${x + bw / 2 + 0.7}V${top}Z`;
        if (kind === 1) d += `M${x} ${top}L${x + bw} ${r1(top - bw * 0.2)}V${top}Z`;
        if (kind === 2) d += `M${x + 3} ${top}V${top - 5}H${x + bw - 3}V${top}Z`;
        if (kind === 3) d += `M${x} ${top}Q${x + bw / 2} ${r1(top - bw * 0.45)} ${x + bw} ${top}Z`;
        if (k.snow && kind !== 1 && kind !== 3) roofs += `<rect x="${x}" y="${top - 1.500}" width="${bw}" height="3" rx="1.500"/>`;
        if (windows) for (let wy = top + 6; wy < y - 5; wy += 7) for (let wx = x + 4; wx < x + bw - 4; wx += 5.500) {
          const on = rand(); if (on < (k.moment === 'night' ? 0.42 : k.lit ? 0.34 : 0.7)) lights += `<rect x="${wx}" y="${wy}" width="2.200" height="3.200" opacity="${r1(0.45 + on)}"/>`;
        }
        x += bw + (rand() < 0.3 ? 2 : 0);
      }
      return `<path d="${d}" fill="${fill}"/><g fill="${tone(k, '#ffffff', far * 0.6)}">${roofs}</g><g fill="${k.lit ? '#ffd694' : mix(fill, '#ffffff', 0.32)}">${lights}</g>`;
    };
    return `${block(5, 214, 26, 118, 24, '#7489a6', 0.7, false)}${mist(k, 160, 0.45, 60)}${block(21, 214, 18, 92, 26, '#526884', 0.4, true)}
      ${block(43, 216, 10, 46, 30, '#2f4258', 0.14, true)}
      <rect x="-10" y="214" width="620" height="426" fill="${mix(tone(k, '#2d5270', 0.25, 0), k.mid, 0.25)}"/><rect x="-10" y="214" width="620" height="426" fill="url(#gW)"/>
      <rect x="-10" y="213" width="620" height="2.500" fill="${tone(k, '#1b2836', 0.05, 0.5)}"/>
      <g fill="${k.lit ? '#ffd08a' : k.sun}">${list(34, (i) => `<rect class="${i % 3 ? '' : 'star'}" style="animation-delay:-${i % 5}s" x="${(i * 83) % 600}" y="${r1(219 + (i * 31) % 46)}" width="${k.lit ? 2.2 : 14}" height="${k.lit ? 7 + (i % 4) * 4 : 1}" rx="1" opacity="${k.lit ? 0.32 : 0.22}"/>`)}</g>`;
  },

  /* The glass house of the logo, alone on its hill */
  house: (k) => {
    const wood = tone(k, '#2b3440', 0.04, 0); const glass = k.lit ? '#ffc873' : mix(k.mid, '#ffffff', 0.42);
    return `<path d="${hill(176, 34, 18)}" fill="${tone(k, '#8aa7a4', 0.7)}"/>${mist(k, 146, 0.4)}
      <path d="${hill(196, 26, -14)}" fill="${tone(k, '#6f967c', 0.46)}"/>${mist(k, 176, 0.35)}
      ${k.lit ? '<ellipse cx="384" cy="150" rx="120" ry="66" fill="url(#gL)"/>' : ''}
      <path d="M-10 640V232C90 226 170 214 250 188S350 171 392 172S500 186 610 222V640Z" fill="${tone(k, '#517a5c', 0.2)}"/>
      <path d="${pine(318, 184, 44)}${pine(304, 190, 32)}${pine(452, 180, 52)}${pine(468, 184, 36)}" fill="${tone(k, '#2b5246', 0.14, 0.4)}"/>
      <path d="M350 175V136Q350 131 354 128L380 110Q385 107 390 110L416 128Q420 131 420 136V175Z" fill="${glass}" opacity="${k.lit ? 0.95 : 0.8}"/>
      ${k.lit ? '<path d="M350 175V136Q350 131 354 128L380 110Q385 107 390 110L416 128Q420 131 420 136V175Z" fill="url(#gI)"/>' : `<path d="M354 172L382 113L396 116L370 172Z" fill="#fff" opacity=".35"/>`}
      <g fill="${mix(wood, k.lit ? '#8a5a2a' : '#8799a8', 0.4)}"><rect x="358" y="163" width="17" height="6" rx="2.500"/><rect x="358" y="158" width="4" height="10" rx="2"/><path d="M399 172V150H400.200V172ZM395.500 151L397.500 144H401.700L403.700 151Z"/></g>
      <g fill="none" stroke="${wood}" stroke-linejoin="round"><path d="M350 175V136Q350 131 354 128L380 110Q385 107 390 110L416 128Q420 131 420 136V175" stroke-width="2.800"/><path d="M350 142H420M373.500 175V115M396.500 175V115" stroke-width="1.300"/></g>
      ${k.snow ? '<path d="M348 132L380 108Q385 104.500 390 108L422 132Q421 128 417 124L391 104Q385 100 379 104L353 124Q349 127 348 132Z" fill="#fff" opacity=".9"/>' : ''}
      <rect x="342" y="174" width="86" height="3" rx="1.500" fill="${wood}"/>
      <path d="M-10 640V262C80 256 180 236 270 222S430 206 610 252V640Z" fill="${tone(k, '#3a6349', 0.06)}"/>
      <path d="M384 177C380 188 350 196 344 208S392 236 372 262S300 290 300 310C300 350 250 392 170 440S10 580 -10 640H230C300 540 372 410 372 310C376 292 412 270 402 246S362 220 366 208S392 190 390 177Z" fill="${tone(k, '#d8cba8', 0.14, 0.4)}" opacity=".55"/>`;
  },
};

/** The background as SVG text. The ground goes on far below the frame: a card taller than the drawing (a phone) shows it under the forecast. */
export const sceneArt = (scene: Scene, cond: string, moment: Moment): string => {
  const k = skyOf(cond, moment); const night = moment === 'night'; const clear = k.cover < 2 && cond !== 'fog';
  const [sx, sy] = sunAt(k, scene === 'sky' ? 172 : scene === 'sea' ? 158 : 142);
  const stop = (o: number, c: string, a = 1) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`;
  /* The sea of clouds takes the colour of the sky: pure white would turn grey under the shade of the forecast */
  const bank = night || moment === 'day' ? mix(k.mid, '#ffffff', night ? 0.2 : 0.5) : mix(k.mid, k.low, 0.7);
  const defs = `<linearGradient id="gS" x1="0" y1="0" x2="0" y2="1">${stop(0, k.top)}${stop(0.42, k.mid)}${stop(0.76, k.low)}</linearGradient>
    <radialGradient id="gG">${stop(0, k.sun, night ? 0.32 : 0.8)}${stop(0.25, k.sun, night ? 0.13 : 0.34)}${stop(1, k.sun, 0)}</radialGradient>
    <radialGradient id="gC">${stop(0, k.cloud, 0.95)}${stop(0.5, k.cloud, 0.72)}${stop(1, k.cloud, 0)}</radialGradient>
    <radialGradient id="gK">${stop(0, bank, 1)}${stop(0.62, bank, 0.85)}${stop(1, bank, 0)}</radialGradient>
    <linearGradient id="gKf" gradientUnits="userSpaceOnUse" x1="0" y1="225" x2="0" y2="300">${stop(0, bank, 0)}${stop(1, bank, 1)}</linearGradient>
    <radialGradient id="gCs">${stop(0, k.shade, 0.7)}${stop(1, k.shade, 0)}</radialGradient>
    <linearGradient id="gM" x1="0" y1="0" x2="0" y2="1">${stop(0, k.low, 0)}${stop(0.6, k.low, 0.9)}${stop(1, k.low, 0)}</linearGradient>
    <linearGradient id="gH" x1="0" y1="0" x2="0" y2="1">${stop(0, k.low, 1)}${stop(1, k.low, 0)}</linearGradient>
    <linearGradient id="gW" gradientUnits="userSpaceOnUse" x1="0" y1="190" x2="0" y2="310">${stop(0, k.low, 0.3)}${stop(1, night ? '#050a18' : '#0c2236', 0.6)}</linearGradient>
    <linearGradient id="gB" x1="1" y1="0" x2="0" y2="0">${stop(0, '#ffe9b0', 0.6)}${stop(1, '#ffe9b0', 0)}</linearGradient>
    <radialGradient id="gL">${stop(0, '#ffb65c', 0.5)}${stop(1, '#ffb65c', 0)}</radialGradient>
    <linearGradient id="gI" x1="0" y1="0" x2="0" y2="1">${stop(0, '#fff0c4', 0.1)}${stop(0.6, '#fff0c4', 0.6)}${stop(1, '#f08c3a', 0.5)}</linearGradient>`;
  const stars = night && clear ? `<g fill="#fff">${list(60, (i) => `<circle ${i % 5 ? '' : `class="star" style="animation-delay:-${i % 7}s"`} cx="${(i * 97) % 600}" cy="${(i * 61) % 165 + 3}" r="${0.4 + (i % 4) * 0.25}" opacity="${0.35 + (i % 4) * 0.18}"/>`)}</g>` : '';
  const orb = !clear ? '' : `<circle class="halo" cx="${sx}" cy="${sy}" r="${night ? 90 : 150}" fill="url(#gG)"/>${night
    ? `<circle cx="${sx}" cy="${sy}" r="14" fill="#f3f1e6"/><g fill="#c9cad6" opacity=".55"><circle cx="${sx - 4}" cy="${sy - 4}" r="3.200"/><circle cx="${sx + 5}" cy="${sy + 2}" r="2.400"/><circle cx="${sx - 2}" cy="${sy + 6}" r="1.800"/></g>`
    : `<circle cx="${sx}" cy="${sy}" r="${moment === 'day' ? 17 : 21}" fill="${mix(k.sun, '#ffffff', moment === 'day' ? 0.5 : 0.2)}"/>`}`;
  const o = night ? 0.8 : 1;
  const clouds = k.cover === 0 ? '' : k.cover === 1 ? cloud(330, 62, 0.62, 0.7 * o, 'c2') + cloud(448, 106, 0.72, 0.95 * o) + cloud(120, 92, 0.7, 0.55 * o)
    : cloud(90, 30, 1.5, 0.75 * o, 'c2') + cloud(300, 18, 1.7, 0.8 * o) + cloud(500, 34, 1.6, 0.85 * o, 'c2') + cloud(410, 74, 1, 0.9 * o) + cloud(215, 84, 0.95, 0.5 * o, 'c2') + cloud(560, 100, 0.9, 0.6 * o);
  const heavy = /pour|lightning-rainy/.test(cond);
  const rain = /rain|pour|hail/.test(cond) ? `<g stroke="#e4edf8" stroke-linecap="round">${list(heavy ? 110 : 72, (i) => { const near = i % 3 === 0; const x = (i * 71) % 620; const y = (i * 43) % 400; const l = (near ? 17 : 10) * (heavy ? 1.3 : 1);
    return `<path class="drop" style="animation-delay:-${((i * 0.37) % 1.4).toFixed(2)}s" d="M${x} ${y}l${r1(-l * 0.22)} ${r1(l)}" stroke-width="${near ? 1.3 : 0.8}" opacity="${near ? 0.6 : 0.36}"/>`; })}</g>` : '';
  const snow = /snow|hail/.test(cond) ? `<g fill="#fff">${list(100, (i) => `<circle class="flake" style="animation-delay:-${((i * 0.83) % 9).toFixed(2)}s" cx="${(i * 67) % 600}" cy="${(i * 41) % 410}" r="${[0.9, 1.4, 2.1, 1.1, 2.8][i % 5]}" opacity="${[0.6, 0.75, 0.85, 0.6, 0.55][i % 5]}"/>`)}</g>` : '';
  const fog = cond === 'fog' ? list(4, (i) => `<g class="cloud ${i % 2 ? 'c2' : ''}"><ellipse cx="${[180, 430, 260, 480][i]}" cy="${[118, 150, 196, 232][i]}" rx="330" ry="30" fill="url(#gC)" opacity=".5"/></g>`) : '';
  const wind = /windy/.test(cond) ? `<g fill="none" stroke="#fff" stroke-width="1.500" stroke-linecap="round" opacity=".5">${[[300, 84], [350, 122], [250, 142]].map(([x, y]) => `<path class="cloud" d="M${x} ${y}h78q12 0 12 -9t-9 -8"/>`).join('')}</g>` : '';
  const bolt = /lightning/.test(cond) ? '<g class="bolt"><path d="M398 72L376 112H390L372 152L412 102H396L412 72Z" fill="#fff3c0"/></g><rect class="flash" width="600" height="640" fill="#dfe4ff"/>' : '';
  return `<svg class="art" viewBox="0 0 600 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${defs}</defs>
    <rect width="600" height="300" fill="url(#gS)"/>${stars}${orb}${clouds}${bolt}${SCENE[scene](k)}${fog}${rain}${snow}${wind}</svg>`;
};

/** The clouds, rain, snow and stars of the drawings move (on .art) */
export const SCENE_CSS = `.art .cloud{animation:gh-drift 70s ease-in-out infinite alternate}.art .c2{animation-duration:90s;animation-direction:alternate-reverse}
    .art .drop{animation:gh-rain 1.4s linear infinite}.art .flake{animation:gh-snow 9s linear infinite}
    .art .star{animation:gh-twinkle 5s ease-in-out infinite}.art .halo{transform-box:fill-box;transform-origin:center;animation:gh-halo 8s ease-in-out infinite}
    .art .boat{animation:gh-bob 6s ease-in-out infinite alternate}.art .beam{transform-origin:439px 108px;animation:gh-beam 8s ease-in-out infinite}.art .bolt{opacity:0;animation:gh-bolt 9s linear infinite}
    @keyframes gh-bob{from{transform:translate(-3px,.5px)}to{transform:translate(3px,-.8px)}}@keyframes gh-beam{0%,100%{opacity:.35;transform:rotate(5deg)}50%{opacity:1;transform:rotate(-6deg)}}@keyframes gh-bolt{0%,92.500%,98%,100%{opacity:0}93%,95%{opacity:1}}
    .art .flash{opacity:0;animation:gh-flash 9s linear infinite}
    @keyframes gh-drift{from{transform:translateX(-18px)}to{transform:translateX(18px)}}
    @keyframes gh-rain{from{transform:translate(3px,-24px);opacity:0}25%{opacity:1}to{transform:translate(-5px,36px);opacity:0}}
    @keyframes gh-snow{from{transform:translate(0,-18px);opacity:0}15%{opacity:1}50%{transform:translate(6px,18px)}to{transform:translate(-2px,52px);opacity:0}}
    @keyframes gh-twinkle{50%{opacity:.15}}@keyframes gh-halo{50%{transform:scale(1.08);opacity:.28}}
    @keyframes gh-flash{0%,93%,100%{opacity:0}94%{opacity:.35}95%{opacity:0}96%{opacity:.2}}`;
