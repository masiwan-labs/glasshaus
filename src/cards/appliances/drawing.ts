import { html, svg, type TemplateResult } from 'lit';
import type { ApplianceKind } from '../../core/appliances.ts';
/* ------------------------------------------------------------------ */
/* Appliances, drawn from the front in a few glass strokes             */
/* ------------------------------------------------------------------ */
/* Everything follows the theme (currentColor and the shared variables). While the machine runs, what is inside moves
   gently: the laundry turns, the arms spray. */

const body = svg`<rect class="box" x="7" y="4" width="50" height="60" rx="8"/><line class="ln" x1="7" y1="17" x2="57" y2="17"/>`;
const knobs = svg`<circle class="dot" cx="15" cy="10.5" r="2.2"/><rect class="dot" x="38" y="8.7" width="13" height="3.6" rx="1.8"/>`;
const feet = svg`<path class="ln" d="M14 64v2.5M50 64v2.5"/>`;

const drum = (inside: unknown) => svg`${body}${knobs}
  <circle class="ring" cx="32" cy="40" r="17"/><circle class="glassy" cx="32" cy="40" r="12.5"/>${inside}
  <path class="shine" d="M23.5 36.5a9.5 9.5 0 0 1 6-6"/>${feet}`;
const DRAWINGS: Record<ApplianceKind, () => unknown> = {
  /* Water at the bottom of the drum, clothes turning in it */
  washer: () => drum(svg`<path class="water" d="M20.3 43.5c4-2.4 7.6-2.4 11.7 0s7.7 2.4 11.7 0A12.5 12.5 0 0 1 20.3 43.5z"/>
    <g class="turn"><path class="cloth" d="M27 35c2.5-2.6 6-2 6.6.6s-3.6 3-3 5.6-4.5 2.5-5-.6 0-4.3 1.4-5.6z"/><path class="cloth b" d="M36 41c1.8-1.5 4-.4 3.7 1.7S36.5 46.5 34.6 46s-.5-3.5 1.4-5z"/></g>`),
  /* Clothes tumbling, warm air */
  dryer: () => drum(svg`<g class="turn"><path class="cloth" d="M27 34.5c2.5-2.6 6-2 6.6.6s-3.6 3-3 5.6-4.5 2.5-5-.6 0-4.3 1.4-5.6z"/><path class="cloth b" d="M36 41c1.8-1.5 4-.4 3.7 1.7S36.5 46.5 34.6 46s-.5-3.5 1.4-5z"/></g>`),
  /* Plates in a rack, water drops */
  dishwasher: () => svg`${body}${knobs}<rect class="glassy" x="13" y="23" width="38" height="34" rx="5"/>
    <g class="ln thin"><path d="M18 44c0-9 3-13 4.5-13M25 44c0-9 3-13 4.5-13M32 44c0-9 3-13 4.5-13M39 44c0-9 3-13 4.5-13"/><path d="M16 46.5h32"/></g>
    <g class="drops"><circle cx="23" cy="50.5" r="1.3"/><circle cx="32" cy="52" r="1.3"/><circle cx="41" cy="50.5" r="1.3"/></g>${feet}`,
  oven: () => svg`${body}<circle class="dot" cx="17" cy="10.5" r="2.2"/><circle class="dot" cx="25" cy="10.5" r="2.2"/><rect class="dot" x="38" y="8.7" width="13" height="3.6" rx="1.8"/>
    <line class="ln" x1="16" y1="23" x2="48" y2="23"/><rect class="glassy" x="13" y="28" width="38" height="29" rx="5"/><path class="warm" d="M19 51h26"/><path class="ln thin" d="M16 43h32"/>${feet}`,
  other: () => svg`<rect class="box" x="9" y="10" width="46" height="50" rx="12"/><circle class="ring" cx="32" cy="35" r="14"/><circle class="dot" cx="26.5" cy="35" r="2.4"/><circle class="dot" cx="37.5" cy="35" r="2.4"/>`,
};

export const DRAWING_CSS = `
.dw{display:block;width:100%;height:100%;overflow:visible}
.dw *{vector-effect:non-scaling-stroke}
.dw .box{fill:var(--_chip);stroke:var(--_muted);stroke-width:1.3}
.dw .ln{stroke:var(--_muted);stroke-width:1.3;fill:none;stroke-linecap:round}.dw .thin{stroke-width:1.1;opacity:.75}
.dw .ring{fill:none;stroke:var(--_muted);stroke-width:1.3}
.dw .glassy{fill:rgba(var(--_fg),.06);stroke:var(--_muted);stroke-width:1.1;transition:fill .8s}
.dw .dot{fill:var(--_muted);opacity:.7}
.dw .shine{fill:none;stroke:var(--_text);stroke-width:1.2;stroke-linecap:round;opacity:.35}
.dw .water{fill:var(--_coolI);opacity:0;transition:opacity .8s}
.dw .cloth{fill:var(--_muted);opacity:.35;transition:fill .8s,opacity .8s}
.dw .warm{stroke:var(--_heatI);stroke-width:2;stroke-linecap:round;fill:none;opacity:.2;transition:opacity .8s}
.dw .drops{fill:var(--_coolI);opacity:0;transition:opacity .8s}
.dw.run .box{stroke:var(--_text)}.dw.run .ring{stroke:var(--_text)}
.dw.run.washer .glassy,.dw.run.dishwasher .glassy{fill:var(--_cool)}.dw.run.dryer .glassy,.dw.run.oven .glassy{fill:var(--_heat)}
.dw.run .water{opacity:.45}.dw.run .warm{opacity:.9}
.dw.run .cloth{fill:var(--_text);opacity:.8}.dw.run .cloth.b{opacity:.5}
.dw.run .drops{opacity:1}
.dw.run .turn{transform-origin:32px 40px;animation:ap-turn 7s linear infinite}
.dw.run .drops circle{animation:ap-drop 1.9s ease-in-out infinite}.dw.run .drops circle:nth-child(2){animation-delay:-.6s}.dw.run .drops circle:nth-child(3){animation-delay:-1.2s}
@keyframes ap-turn{to{transform:rotate(360deg)}}
@keyframes ap-drop{0%{transform:translateY(0);opacity:0}35%{opacity:1}100%{transform:translateY(-22px);opacity:0}}
`;
export const drawing = (kind: ApplianceKind, running: boolean): TemplateResult => html`<svg class="dw ${kind}${running ? ' run' : ''}" viewBox="0 0 64 68" aria-hidden="true">${DRAWINGS[kind]()}</svg>`;
