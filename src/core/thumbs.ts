import { html, svg, type SVGTemplateResult } from 'lit';
/* ------------------------------------------------------------------ */
/* Layout thumbnails of the visual editor                              */
/* ------------------------------------------------------------------ */
/* Small drawings (96 × 60) of each layout a card offers (EditorDef.presets): a glance says what a choice does.
   Drawn with currentColor only, so they follow Home Assistant's theme, light or dark. */

const card = (x: number, y: number, w: number, h: number, r = 8) => svg`<rect class="c" x=${x} y=${y} width=${w} height=${h} rx=${r}/>`;
const bar = (x: number, y: number, w: number, h = 4) => svg`<rect class="t" x=${x} y=${y} width=${w} height=${h} rx=${h / 2}/>`;
const dot = (x: number, y: number, r: number, on = false) => svg`<circle class=${on ? 'a' : 't'} cx=${x} cy=${y} r=${r}/>`;
const fill = (x: number, y: number, w: number, h: number, r = 3) => svg`<rect class="a" x=${x} y=${y} width=${w} height=${h} rx=${r}/>`;
const line = (d: string) => svg`<path class="l" d=${d}/>`;

export const THUMBS: Record<string, SVGTemplateResult> = {
  /* Tile */
  'tile-standard': svg`${card(22, 6, 52, 48)}${dot(32, 17, 5, true)}${bar(28, 29, 30)}${bar(28, 36, 20, 3)}${fill(28, 45, 28, 4, 2)}${bar(56, 45, 12, 4)}`,
  'tile-compact': svg`${card(22, 14, 52, 32)}${dot(32, 24, 5, true)}${bar(42, 21, 24)}${bar(42, 27, 16, 3)}${fill(28, 37, 26, 4, 2)}${bar(54, 37, 14, 4)}`,
  'tile-tall': svg`${card(28, 2, 40, 56)}${dot(38, 13, 5, true)}${bar(34, 36, 26)}${bar(34, 43, 18, 3)}${fill(34, 50, 18, 3, 2)}${bar(52, 50, 10, 3)}`,
  'tile-button': svg`${card(22, 10, 52, 40)}${dot(48, 23, 7, true)}${bar(36, 36, 24)}${bar(40, 42, 16, 3)}`,
  /* Header */
  'header-one': svg`${card(14, 4, 68, 52)}${dot(24, 14, 4.5)}${bar(33, 12, 26)}${fill(20, 23, 56, 9, 4)}${bar(20, 37, 40, 3)}${[24, 40, 56, 72].map((x) => dot(x, 48, 3))}`,
  'header-simple': svg`${card(14, 12, 68, 18)}${dot(24, 21, 4.5)}${bar(33, 19, 26)}${card(14, 36, 32, 13, 6)}${card(50, 36, 32, 13, 6)}${dot(22, 42.5, 3)}${dot(58, 42.5, 3)}`,
  /* Weather */
  'weather-full': svg`${card(14, 2, 68, 56)}${dot(26, 13, 5, true)}${bar(36, 10, 18, 6)}${line('M20 32 C30 24 40 30 48 26 S66 22 76 28')}${bar(20, 40, 56, 3)}${bar(20, 46, 56, 3)}${bar(20, 52, 56, 3)}`,
  'weather-today': svg`${card(14, 8, 68, 44)}${dot(26, 19, 5, true)}${bar(36, 16, 18, 6)}${line('M20 40 C30 32 40 38 48 34 S66 30 76 36')}`,
  'weather-week': svg`${card(14, 4, 68, 52)}${dot(26, 15, 5, true)}${bar(36, 12, 18, 6)}${[26, 32, 38, 44, 50].map((y) => svg`${bar(20, y, 14, 3)}${fill(40, y, 36 - (y % 3) * 6, 3, 1.5)}`)}`,
  'weather-compact': svg`${card(14, 15, 68, 30)}${dot(25, 25, 4.5, true)}${bar(34, 22, 12, 6)}${bar(51, 21, 22, 3)}${bar(51, 26, 15, 3)}${[20, 35, 50, 65].map((x) => bar(x, 37, 11, 3))}`,
  'weather-line': svg`${card(14, 21, 68, 18)}${dot(25, 30, 4.5, true)}${bar(34, 27, 12, 6)}${bar(51, 26, 22, 3)}${bar(51, 31, 15, 3)}`,
  /* Media */
  'media-standard': svg`${card(14, 10, 68, 40)}${fill(20, 16, 18, 18, 4)}${bar(44, 18, 28)}${bar(44, 25, 18, 3)}${dot(36, 42, 3)}${dot(48, 42, 4, true)}${dot(60, 42, 3)}`,
  'media-video': svg`${card(10, 18, 76, 24)}${fill(15, 23, 24, 14, 3)}${bar(43, 25, 22)}${bar(43, 31, 16, 3)}${dot(76, 30, 4, true)}`,
  'media-line': svg`${card(14, 21, 68, 18)}${fill(18, 24.5, 11, 11, 3)}${bar(34, 26, 26)}${bar(34, 32, 17, 3)}${dot(73, 30, 4.5, true)}`,
  'media-large': svg`${card(22, 2, 52, 56)}${fill(28, 8, 40, 30, 5)}${bar(30, 42, 26)}${dot(36, 51, 3)}${dot(48, 51, 4, true)}${dot(60, 51, 3)}`,
  /* Navigation */
  'nav-floating': svg`${card(6, 2, 84, 56, 6)}${bar(14, 10, 40)}${bar(14, 18, 60, 3)}${card(20, 42, 56, 11, 5.5)}${dot(30, 47.5, 2.5, true)}${dot(43, 47.5, 2.5)}${dot(56, 47.5, 2.5)}${dot(68, 47.5, 2.5)}`,
  'nav-docked': svg`${card(6, 2, 84, 56, 6)}${bar(14, 10, 40)}${bar(14, 18, 60, 3)}${svg`<rect class="c" x="6" y="45" width="84" height="13"/>`}${dot(24, 51.5, 2.5, true)}${dot(40, 51.5, 2.5)}${dot(56, 51.5, 2.5)}${dot(72, 51.5, 2.5)}`,
  /* Calendar and tasks */
  'calendar-list': svg`${card(18, 2, 60, 56)}${[12, 27, 42].map((y, i) => svg`${bar(24, y, 9, 7)}${fill(38, y - 1, 2, 9, 1)}${bar(43, y, 26 - i * 5)}${bar(43, y + 5, 14, 3)}`)}`,
  'calendar-week': svg`${card(14, 6, 68, 48)}${[0, 1, 2, 3, 4, 5, 6].map((i) => dot(22 + i * 8.7, 18, 3, i === 2))}${fill(20, 30, 2, 8, 1)}${bar(26, 31, 34)}${fill(20, 42, 2, 8, 1)}${bar(26, 43, 26)}`,
  'calendar-month': svg`${card(18, 2, 60, 56)}${[0, 1, 2, 3, 4].flatMap((y) => [0, 1, 2, 3, 4, 5, 6].map((x) => dot(25 + x * 7.7, 12 + y * 9, 2, x === 3 && y === 2)))}`,
  'calendar-tasks': svg`${card(18, 4, 60, 52)}${[16, 30, 44].map((y, i) => svg`${dot(28, y, 4, i === 0)}${bar(37, y - 2, 32 - i * 6)}`)}`,
  /* Heating */
  'heating-rooms': svg`${card(16, 2, 64, 56)}${fill(22, 8, 16, 7, 3.5)}${bar(40, 8, 16, 7)}${bar(58, 8, 16, 7)}${[25, 37, 49].map((y, i) => svg`${dot(26, y, 3.5, i === 0)}${bar(34, y - 2, 20 - i * 3)}${bar(62, y - 2, 12)}`)}`,
  'heating-compact': svg`${card(14, 14, 68, 32)}${bar(20, 20, 24)}${fill(20, 31, 17, 8, 4)}${bar(39.5, 31, 17, 8)}${bar(59, 31, 17, 8)}`,
  /* Air quality */
  'air-rooms': svg`${card(16, 2, 64, 56)}${fill(22, 8, 52, 11, 4)}${[27, 38, 49].map((y, i) => svg`${dot(26, y, 3.5, i === 0)}${bar(34, y - 2, 18 - i * 2)}${bar(60, y - 1.5, 14, 3)}`)}`,
  'air-details': svg`${card(16, 2, 64, 56)}${fill(22, 8, 52, 11, 4)}${[27, 38, 49].map((y, i) => svg`${bar(22, y - 3, 16, 3)}${bar(22, y + 2, 52, 3)}${dot(34 + i * 12, y + 3.5, 2.5, true)}`)}`,
  /* Security */
  'security-full': svg`${card(16, 2, 64, 56)}${dot(27, 12, 5, true)}${bar(36, 8, 22)}${bar(36, 14, 14, 3)}${bar(22, 22, 52, 8)}${fill(23, 23, 13, 6)}${[38, 50].map((y) => svg`${dot(26, y, 3.5)}${bar(34, y - 2, 20)}${bar(62, y - 3, 12, 6)}`)}`,
  'security-compact': svg`${card(14, 14, 68, 32)}${dot(25, 25, 5, true)}${bar(34, 21, 22)}${bar(34, 27, 14, 3)}${bar(20, 35, 56, 7)}${fill(21, 36, 13, 5, 2.5)}`,
  /* Energy flow */
  'energy-ring': svg`${card(14, 2, 68, 56)}${dot(30, 16, 6, true)}${dot(66, 16, 6)}${dot(30, 44, 6)}${dot(66, 44, 6)}${line('M36 16 H60 M30 22 V38 M36 44 H60 M66 22 V38')}${svg`<circle class="l" cx="48" cy="30" r="7"/>`}`,
  'energy-flows': svg`${card(14, 2, 68, 56)}${dot(30, 16, 6, true)}${dot(66, 16, 6)}${dot(30, 44, 6)}${dot(66, 44, 6)}${line('M36 16 H60 M30 22 V38 M36 44 H60 M66 22 V38')}`,
  /* Appliances */
  'appliances-list': svg`${card(14, 4, 68, 52)}${[17, 41].map((y, i) => svg`${dot(26, y, 6, i === 0)}${bar(38, y - 6, 26)}${bar(38, y, 18, 3)}${fill(38, y + 5, i ? 12 : 24, 3, 1.5)}`)}`,
  'appliances-compact': svg`${[10, 50].map((x, i) => svg`${card(x, 8, 36, 44)}${dot(x + 18, 21, 7, i === 0)}${bar(x + 8, 34, 20)}${fill(x + 6, 43, i ? 10 : 18, 3, 1.5)}`)}`,
  'appliances-line': svg`${card(12, 20, 72, 20)}${[20, 43, 66].map((x, i) => svg`${dot(x + 1, 30, 4, i === 0)}${bar(x + 7, 26, 9, 3)}${bar(x + 7, 31, 6, 3)}`)}`,
  /* Alerts */
  'alerts-list': svg`${[5, 23, 41].map((y, i) => svg`${card(14, y, 68, 15, 6)}${dot(23, y + 7.5, 4, i === 0)}${bar(32, y + 4, 28, 3)}${bar(32, y + 9, 18, 3)}`)}`,
  'alerts-line': svg`${card(14, 21, 68, 18)}${dot(25, 30, 5, true)}${bar(35, 26, 16)}${bar(35, 32, 30, 3)}${line('M71 28.5 L74 31.5 L77 28.5')}`,
  /* Robot vacuum */
  'vacuum-full': svg`${card(18, 2, 60, 56)}${dot(30, 14, 6, true)}${bar(42, 9, 24)}${bar(42, 16, 16, 3)}${fill(24, 25, 48, 8, 4)}${[24, 41, 58].map((x) => bar(x, 39, 14, 14))}`,
  'vacuum-compact': svg`${card(14, 12, 68, 36)}${dot(26, 23, 5, true)}${bar(36, 19, 20)}${bar(36, 25, 14, 3)}${dot(72, 23, 5, true)}${[20, 40, 60].map((x) => bar(x, 36, 16, 6))}`,
  /* Drawn room */
  'scene-full': svg`${card(10, 4, 76, 52)}${fill(18, 14, 24, 22, 3)}${dot(60, 18, 7, true)}${bar(52, 34, 26, 6)}${[18, 28, 38].map((x) => bar(x, 44, 7, 7))}`,
  'scene-compact': svg`${card(14, 14, 68, 32)}${fill(20, 20, 16, 13, 2)}${dot(60, 24, 5, true)}${[20, 29, 38].map((x) => bar(x, 37, 6, 5))}`,
  /* People */
  'people-list': svg`${card(18, 4, 60, 52)}${[16, 30, 44].map((y, i) => svg`${dot(28, y, 4, i === 0)}${bar(36, y - 3, 26)}${bar(36, y + 2, 16, 3)}`)}`,
  'people-compact': svg`${card(14, 16, 68, 28)}${[28, 43, 58].map((x, i) => svg`${dot(x, 27, 5, i < 2)}${bar(x - 6, 35, 12, 3)}`)}${bar(66, 25, 10, 4)}`,
};

/** The thumbnail of a layout, framed for the editor's layout picker */
export const thumb = (id: string) => html`<svg viewBox="0 0 96 60" aria-hidden="true">${THUMBS[id] ?? card(22, 10, 52, 40)}</svg>`;
