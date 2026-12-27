import { html, svg, type TemplateResult } from 'lit';
/* ------------------------------------------------------------------ */
/* The robot, seen from above, with its battery as a ring around it     */
/* ------------------------------------------------------------------ */
const R = 33, TURN = 2 * Math.PI * R;

export const ROBOT_CSS = `
.rob{display:block;width:100%;height:100%;overflow:visible}
.rob .track,.rob .lvl{fill:none;stroke-width:3.2}
.rob .track{stroke:var(--_track)}
.rob .lvl{stroke:var(--_okI);stroke-linecap:round;transition:stroke-dashoffset 1s ease,stroke .6s}
.rob.low .lvl{stroke:var(--_heatI)}
.rob .shell{fill:var(--_chip);stroke:var(--_muted);stroke-width:1.3;transition:stroke .8s}
.rob .ln{fill:none;stroke:var(--_muted);stroke-width:1.3;stroke-linecap:round;transition:stroke .8s}
.rob .eye{fill:rgba(var(--_fg),.06);stroke:var(--_muted);stroke-width:1.3;transition:fill .8s,stroke .8s}
.rob .led{fill:var(--_muted);opacity:.6;transition:fill .8s,opacity .8s}
.rob .brush{transform-origin:53px 25px;opacity:.7}
.rob.run .shell,.rob.run .ln,.rob.run .eye{stroke:var(--_text)}
.rob.run .eye{fill:var(--_cool)}
.rob.run .led{fill:var(--_okI);opacity:1}
.rob.bad .led{fill:var(--_heatI);opacity:1}
.rob .bot{transform-origin:36px 36px}
.rob.run .bot{animation:vc-steer 7s ease-in-out infinite}
.rob.run .brush{animation:vc-brush 2.4s linear infinite}
@keyframes vc-steer{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(7deg)}}
@keyframes vc-brush{to{transform:rotate(360deg)}}
`;

/** level: battery in % (undefined: no ring) */
export const robot = (level: number | undefined, running: boolean, bad: boolean): TemplateResult => {
  const v = Math.max(0, Math.min(100, level ?? 0));
  return html`<svg class="rob${running ? ' run' : ''}${bad ? ' bad' : ''}${level !== undefined && v <= 20 ? ' low' : ''}" viewBox="0 0 72 72" aria-hidden="true">
    ${level === undefined ? '' : svg`<circle class="track" cx="36" cy="36" r=${R}/>${v > 0 ? svg`<circle class="lvl" cx="36" cy="36" r=${R} transform="rotate(-90 36 36)" stroke-dasharray=${TURN} stroke-dashoffset=${TURN * (1 - v / 100)}/>` : ''}`}
    <g class="bot">
      <g class="brush"><path class="ln" d="M53 25l4.6-3M53 25l.4 5.4M53 25l-5-2.2"/></g>
      <circle class="shell" cx="36" cy="36" r="24"/>
      <path class="ln" d="M16.5 29.5a20.5 20.5 0 0 1 39 0"/>
      <circle class="eye" cx="36" cy="34" r="7.5"/><circle class="led" cx="36" cy="34" r="2"/>
      <path class="ln" d="M30 50h12"/>
    </g></svg>`;
};
