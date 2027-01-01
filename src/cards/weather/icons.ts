/* ------------------------------------------------------------------ */
/* The weather in small coloured drawings (card and window)            */
/* ------------------------------------------------------------------ */
/* Their colours come from where they are: --cl cloud, --fl snowflake, --mo moon, --rain */
const cloud = (x: number, y: number, k: number, fill = 'var(--cl,#dfe6f2)') => `<path transform="translate(${x} ${y}) scale(${k})" d="M8 20a6 6 0 0 1-.6-12A8 8 0 0 1 22.5 7 6.600 6.600 0 0 1 23 20Z" fill="${fill}"/>`;
const sun = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r + 3.5}" fill="#ffc94d" opacity=".25"/><circle cx="${x}" cy="${y}" r="${r}" fill="#ffc94d"/>`;
const moon = '<path d="M21 6a10 10 0 1 0 6 14A9 9 0 0 1 21 6Z" fill="var(--mo,#e9ecff)"/>';
const top = cloud(1, 1, 0.98);
const drops = (...x: number[]) => `<path d="${x.map((v) => `M${v} 24l-1.600 4`).join('')}" stroke="var(--rain,#6bb8ff)" stroke-width="2.200" stroke-linecap="round"/>`;
const flakes = (...at: [number, number][]) => `<g fill="var(--fl,#fff)">${at.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.700"/>`).join('')}</g>`;
const bolt = (x: number) => `<path d="M${x} 19l-4 6h3l-1 5 5-7h-3l2-4Z" fill="#ffc94d"/>`;
const wind = '<path d="M5 12h14a3.500 3.500 0 1 0-3.500-3.500M5 17h19a3.500 3.500 0 1 1-3.500 3.500M5 22h9a3 3 0 1 1-3 3" fill="none" stroke="var(--cl,#dfe6f2)" stroke-width="2.400" stroke-linecap="round"/>';
const DRAWN: Record<string, string> = {
  sunny: sun(16, 16, 7), 'clear-night': moon, partlycloudy: sun(20.5, 11, 5.5) + cloud(2, 7, 0.92),
  'partlycloudy-night': `<g transform="translate(9 -1) scale(.62)">${moon}</g>${cloud(2, 7, 0.92)}`,
  cloudy: cloud(8, 3, 0.72, '#a9b6cc') + cloud(1, 7, 0.95), rainy: top + drops(10, 16, 22), pouring: top + drops(7, 12, 17, 22, 26),
  snowy: top + flakes([10, 26], [16, 28], [22, 26]), 'snowy-rainy': top + drops(10, 22) + flakes([16, 27]), hail: top + flakes([9, 25], [14, 29], [19, 25], [24, 29]),
  lightning: top + bolt(17), 'lightning-rainy': top + bolt(20) + drops(9, 13), windy: wind, 'windy-variant': wind, exceptional: wind,
  fog: `${cloud(3, 0, 0.9)}<path d="M5 23h22M8 28h16" stroke="var(--cl,#dfe6f2)" stroke-width="2.400" stroke-linecap="round" opacity=".8"/>`,
};
/** The drawing of a condition, as the text of an SVG */
export const weatherDrawing = (cond: string, night = false, size = 30): string =>
  `<svg class="wx" width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true">${(night && DRAWN[cond === 'sunny' ? 'clear-night' : `${cond}-night`]) || DRAWN[cond] || DRAWN.cloudy}</svg>`;
