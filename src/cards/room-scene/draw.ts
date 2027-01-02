import { nothing, svg } from 'lit';
import type { HassEntity } from '../../types.ts';
import type { Bay } from './devices.ts';
/* ------------------------------------------------------------------ */
/* Drawn rooms: the pieces they share                                  */
/* ------------------------------------------------------------------ */
/* Every drawing is 900 x 460. On a phone the sides are cut: what matters stays between 100 and 800. */
export type Light = { id: string; on: boolean; /** Brightness, 0 to 1 */ l: number; c: string };
/** What the card gives its drawings */
export interface K {
  night: boolean; rain: boolean; cloudy: boolean;
  /** Prefix of the ids of this card's gradients */
  uid: string;
  lamp: (id: string) => Light;
  st: (id: string | undefined) => HassEntity | undefined;
  on: (id: string | undefined) => boolean;
  /** Tap and long press on the object of a device */
  hot: (id: string | undefined) => unknown;
  /** 'lost': it no longer answers, it is drawn faintly */
  gone: (id: string) => string;
  /** A colour of the day, as it looks now: darker at night, warmer when the lamps are on */
  c: (day: string, dark?: number) => string;
}

export const halo = (k: K, c: string, op: number, x: number, y: number, rx: number, ry: number) => { const id = `${k.uid}h${x}-${y}-${rx}`;
  return svg`<radialGradient id=${id}><stop stop-color=${c} stop-opacity=".85"/><stop offset=".35" stop-color=${c} stop-opacity=".36"/><stop offset="1" stop-color=${c} stop-opacity="0"/></radialGradient><ellipse class="lt" cx=${x} cy=${y} rx=${rx} ry=${ry} fill="url(#${id})" style="opacity:${op}"/>`; };
export const glow = (k: K, lamp: Light, x: number, y: number, rx: number, ry: number, force = 1) => halo(k, lamp.c, lamp.on ? (0.25 + 0.75 * lamp.l) * force * (k.night ? 1.25 : 0.6) : 0, x, y, rx, ry);
export const shade = (k: K, lamp: Light, d: string) => { const id = `${k.uid}s${d.replace(/[^0-9a-z]/gi, '')}`; return svg`<linearGradient id=${id} x2="0" y2="1"><stop stop-color=${lamp.c}/><stop offset="1" stop-color="#fff4dc"/></linearGradient><path class="lt" d=${d} fill="url(#${id})" style="opacity:${lamp.on ? 1 : 0}"/>`; };
/* What is seen through a window */
export const outside = (k: K, x: number, y: number, w: number, h: number) => {
  const id = `${k.uid}w${x}`;
  return svg`<clipPath id=${id}><rect x=${x} y=${y} width=${w} height=${h} rx="6"/></clipPath><g clip-path="url(#${id})">
    <rect x=${x} y=${y} width=${w} height=${h} fill="url(#${k.uid}sky)"/>
    ${k.night ? svg`${k.cloudy ? nothing : Array.from({ length: 16 }, (_, i) => svg`<circle cx=${x + ((i * 73) % w)} cy=${y + ((i * 41) % (h * 0.6))} r=${0.7 + (i % 3) * 0.45} fill="#fff" opacity=${0.4 + (i % 4) * 0.15}/>`)}<circle cx=${x + w * 0.72} cy=${y + h * 0.22} r="13" fill="#f6efd8"/><circle cx=${x + w * 0.72} cy=${y + h * 0.22} r="34" fill="#f6efd8" opacity=".12"/>`
      : svg`<circle cx=${x + w * 0.72} cy=${y + h * 0.24} r="18" fill="#fff6d8"/><circle cx=${x + w * 0.72} cy=${y + h * 0.24} r="46" fill="#fff6d8" opacity=".3"/>
        <g fill="#fff" opacity=".85"><ellipse cx=${x + w * 0.3} cy=${y + h * 0.27} rx="30" ry="8"/><ellipse cx=${x + w * 0.36} cy=${y + h * 0.23} rx="18" ry="9"/></g>`}
    <path d="M${x} ${y + h * 0.66}q${w * 0.28} ${-h * 0.2} ${w * 0.55} ${-h * 0.04}t${w * 0.45} ${-h * 0.05}V${y + h}H${x}Z" fill=${k.night ? '#1b2a52' : '#86a9a3'}/>
    <path d="M${x} ${y + h * 0.8}q${w * 0.3} ${-h * 0.12} ${w * 0.6} ${-h * 0.01}t${w * 0.4} ${-h * 0.03}V${y + h}H${x}Z" fill=${k.night ? '#111c3a' : '#5d8674'}/>
    ${[0.12, 0.22, 0.86].map((p, i) => svg`<path d="M${x + w * p} ${y + h * (0.5 + i * 0.03)}l${11 + i * 2} ${h * 0.3}h${-22 - i * 4}z" fill=${k.night ? '#0c1530' : '#3f6858'}/>`)}
    ${k.rain ? Array.from({ length: 14 }, (_, i) => svg`<path d="M${x + ((i * 53) % w)} ${y + ((i * 37) % h)}l-4 14" stroke="#cfe0f5" stroke-width="1.2" opacity=".5"/>`) : nothing}
    <path d="M${x + w * 0.1} ${y}h${w * 0.16}l${-w * 0.3} ${h}h${-w * 0.16}z" fill="#fff" opacity=".05"/></g>`;
};
export const frame = (k: K, x: number, y: number, w: number, h: number, n: number) => svg`<g fill="none" stroke=${k.c('#f4f6fa', 0.5)} stroke-width="7"><rect x=${x} y=${y} width=${w} height=${h} rx="7"/>
  ${Array.from({ length: n - 1 }, (_, i) => svg`<path d="M${x + (w / n) * (i + 1)} ${y}v${h}"/>`)}</g>`;
/* One window per shutter or curtain, each at its own height. A cover that never says where it is (many radio shutters) is drawn faintly, half way, with a question mark.
   A window sensor draws its window ajar. */
export const bays = (k: K, all: Bay[], x0: number, y: number, width: number, h: number, max: number, panes: number) => { const list = all.slice(0, max).length ? all.slice(0, max) : [{} as Bay], gap = 12, w = (width - gap * (list.length - 1)) / list.length;
  return list.map(({ id, as, sensor }, i) => { const x = Math.round(x0 + i * (w + gap)), ww = Math.round(w), st = k.st(id), p = st?.attributes.current_position, known = !id || p != null || ['open', 'closed', 'opening', 'closing'].includes(st?.state || ''), open = (id ? p ?? (st?.state === 'open' ? 100 : st?.state === 'closed' ? 0 : 50) : 100) / 100, clip = `${k.uid}b${x}`;
    const cloth = k.c('#e8d9c4', 0.42), half = ww / 2;
    return svg`<g ${k.hot(id || sensor)} class="hot ${id && known ? k.gone(id) : ''}">${outside(k, x, y, ww, h)}<clipPath id=${clip}><rect x=${x} y=${y} width=${ww} height=${h}/></clipPath>
      ${as === 'curtain' || !id ? nothing : svg`<g clip-path="url(#${clip})" opacity=${known ? 1 : 0.45}><g style="transform:translateY(${-h * open}px)" class="slide"><rect x=${x} y=${y} width=${ww} height=${h} fill=${k.c('#c5cddb', 0.42)}/>${Array.from({ length: Math.round(h / 14) - 1 }, (_, n) => svg`<path d="M${x} ${y + (n + 1) * (h / Math.round(h / 14))}h${ww}" stroke="#000" opacity=".22" stroke-width="2"/>`)}<rect x=${x} y=${y + h - 7} width=${ww} height="7" fill=${k.c('#eef2f8', 0.4)}/></g></g>`}
      ${frame(k, x, y, ww, h, list.length === 1 ? panes : list.length === 2 ? 2 : 1)}
      ${sensor && k.on(sensor) ? svg`<path d=${`M${x + ww} ${y}l-${Math.round(ww * 0.36)} 16v${h - 32}l${Math.round(ww * 0.36)} 16z`} fill="#cfe6fb" opacity=".34"/><path d=${`M${x + ww} ${y}l-${Math.round(ww * 0.36)} 16v${h - 32}l${Math.round(ww * 0.36)} 16`} fill="none" stroke=${k.c('#ffffff', 0.25)} stroke-width="6"/>` : nothing}
      ${as === 'curtain' ? [0, 1].map((side) => svg`<g style="transform-origin:${side ? x + ww : x}px 0;transform:scaleX(${0.2 + 0.8 * (1 - open)})" class="slide"><rect x=${side ? x + half : x} y=${y - 14} width=${half} height=${h + 20} fill=${cloth}/>${[0.17, 0.34, 0.5, 0.67, 0.84].map((f) => svg`<path d="M${(side ? x + half : x) + half * f} ${y - 12}v${h + 16}" stroke="#000" opacity=".13" stroke-width="3"/>`)}</g>`) : nothing}
      ${known ? nothing : svg`<circle cx=${x + half} cy=${y + h * 0.3} r=${Math.min(17, half - 4)} fill="#0e1626" opacity=".8"/><text x=${x + half} y=${y + h * 0.3 + 7} text-anchor="middle" font-size="20" font-weight="800" fill="#fff">?</text>`}</g>`; }); };
export const room = (k: K, floorY: number, wall: string, floor: string) => svg`
  <rect width="900" height="460" fill=${k.c(wall)}/><rect width="900" height=${floorY} fill="url(#${k.uid}wall)"/>
  <rect y=${floorY} width="900" height=${460 - floorY} fill=${k.c(floor)}/><rect y=${floorY} width="900" height=${460 - floorY} fill="url(#${k.uid}floor)"/>
  ${Array.from({ length: 11 }, (_, i) => svg`<path d="M${450 + (i - 5) * 96} ${floorY}L${450 + (i - 5) * 190} 460" stroke="#000" opacity=".09" stroke-width="1.6"/>`)}
  <rect y=${floorY - 9} width="900" height="9" fill=${k.c('#eef2f8', 0.62)}/>`;
/* A hanging lamp: wire, shade, light on the shade when it is on */
export const pendant = (k: K, lamp: Light, x: number, y: number, w: number) => svg`<g ${k.hot(lamp.id)} class="hot ${k.gone(lamp.id)}"><rect x=${x - w} y="0" width=${w * 2} height=${y + w} fill="transparent"/>
  <path d="M${x} 0V${y}" stroke=${k.c('#39435a', 0.3)} stroke-width="2.5"/>
  <path d="M${x - w * 0.16} ${y}h${w * 0.32}q${w * 0.36} ${w * 0.1} ${w * 0.36} ${w * 0.5}h${-w * 1.04}q0 ${-w * 0.4} ${w * 0.36} ${-w * 0.5}z" fill=${k.c('#394763', 0.45)}/>
  <path class="lt" d="M${x - w * 0.16} ${y}h${w * 0.32}q${w * 0.36} ${w * 0.1} ${w * 0.36} ${w * 0.5}h${-w * 1.04}q0 ${-w * 0.4} ${w * 0.36} ${-w * 0.5}z" fill=${lamp.c} style="opacity:${lamp.on ? 0.55 : 0}"/>
  <ellipse class="lt" cx=${x} cy=${y + w * 0.5} rx=${w * 0.5} ry=${w * 0.11} fill="#fff8e6" style="opacity:${lamp.on ? 1 : 0.18}"/></g>`;
export const cone = (k: K, lamp: Light, x: number, y: number, w: number, bottom: number) => svg`<linearGradient id="${k.uid}c${x}" x2="0" y2="1"><stop stop-color=${lamp.c} stop-opacity=".75"/><stop offset="1" stop-color=${lamp.c} stop-opacity="0"/></linearGradient><path class="lt" d="M${x - w * 0.45} ${y}H${x + w * 0.45}L${x + w * 2.2} ${bottom}H${x - w * 2.2}Z" fill="url(#${k.uid}c${x})" style="opacity:${lamp.on ? (0.15 + lamp.l * 0.4) * (k.night ? 1 : 0.5) : 0}"/>`;
export const plant = (k: K, x: number, y: number, s: number) => svg`<g transform="translate(${x} ${y}) scale(${s})"><g fill=${k.c('#4f8f78', 0.5)}>
  ${[[-62, 0.8], [-38, 1], [-14, 1.15], [12, 1.1], [36, 1], [60, 0.8]].map(([a, l]) => svg`<path transform="rotate(${a}) scale(${l})" d="M0 0C-17 -30 -15 -72 0 -104C15 -72 17 -30 0 0Z"/>`)}</g>
  <g stroke=${k.c('#86c2a8', 0.5)} stroke-width="1.5" opacity=".6">${[-38, -14, 12, 36].map((a) => svg`<path transform="rotate(${a})" d="M0 -6V-96"/>`)}</g>
  <path d="M-24 -6H24L18 44H-18Z" fill=${k.c('#f0e6da', 0.5)}/><path d="M-26 -10H26V2H-26Z" fill=${k.c('#fffaf2', 0.48)}/></g>`;
export const shadow = (x: number, y: number, rx: number, ry = 9) => svg`<ellipse cx=${x} cy=${y} rx=${rx} ry=${ry} fill="#000" opacity=".26"/>`;

/* ---- devices that can be in any room ---- */
export const radiator = (k: K, id: string, x: number, y: number, w: number, h: number, warm: boolean) => svg`${halo(k, '#ff9a5c', warm ? 0.6 : 0, x + w / 2, y + h / 2, 100, 130)}<g ${k.hot(id)} class="hot ${k.gone(id)}"><rect x=${x - 6} y=${y - 6} width=${w + 12} height=${h + 12} fill="transparent"/>
  ${Array.from({ length: Math.round(w / 10) }, (_, i) => svg`<rect x=${x + i * 10} y=${y} width="7" height=${h} rx="3.5" fill=${warm ? k.c('#ffc6a0', 0.2) : k.c('#eef2f8', 0.45)}/>`)}<path d=${`M${x} ${y + h * 0.12}h${w}M${x} ${y + h * 0.88}h${w}`} stroke=${k.c('#aab6c6', 0.4)} stroke-width="4"/></g>`;
const breath = (d: string[], color: string) => svg`<g class="steam" stroke=${color} stroke-width="3" stroke-linecap="round" fill="none" opacity=".55">${d.map((x) => svg`<path d=${x}/>`)}</g>`;
export const airConditioner = (k: K, id: string, x: number, y: number) => svg`<g ${k.hot(id)} class="hot ${k.gone(id)}"><rect x=${x} y=${y} width="132" height="36" rx="9" fill=${k.c('#f6f8fb', 0.46)}/><path d="M${x + 12} ${y + 26}h108" stroke="#000" opacity=".25" stroke-width="3"/><circle cx=${x + 120} cy=${y + 11} r="3" fill=${k.on(id) ? '#7cc4ff' : '#7c8aa0'}/>
  ${k.on(id) ? breath([32, 66, 100].map((n) => `M${x + n} ${y + 42}q-6 8 0 16`), k.st(id)?.state === 'heat' ? '#ffc6a0' : '#bfe6ff') : nothing}</g>`;
export const standingFan = (k: K, id: string, x: number, y: number) => svg`<g ${k.hot(id)} class="hot ${k.gone(id)}">${shadow(x, y + 2, 28, 6)}<path d="M${x} ${y}V${y - 116}" stroke=${k.c('#39435a', 0.25)} stroke-width="6"/><ellipse cx=${x} cy=${y} rx="24" ry="6" fill=${k.c('#39435a', 0.25)}/><circle cx=${x} cy=${y - 138} r="34" fill=${k.c('#dfe6f0', 0.5)} fill-opacity=".5" stroke=${k.c('#f4f6fa', 0.45)} stroke-width="4"/>${blades(k, x, y - 138, 1.5, k.on(id))}</g>`;
export const blades = (k: K, x: number, y: number, s: number, on: boolean) => svg`<g class=${on ? 'turn' : ''} style="transform-origin:${x}px ${y}px" fill=${k.c('#6c7c94', 0.3)}>${[0, 90, 180, 270].map((a) => svg`<path transform="translate(${x} ${y}) rotate(${a}) scale(${s})" d="M0 0q-9 -9 -3 -19q12 4 3 19z"/>`)}</g>`;
export const purifier = (k: K, id: string, x: number, y: number) => svg`<g ${k.hot(id)} class="hot ${k.gone(id)}">${shadow(x, y + 2, 40, 7)}<rect x=${x - 34} y=${y - 106} width="68" height="106" rx="20" fill=${k.c('#f4f6fa', 0.48)}/><path d="M${x - 22} ${y - 90}h44" stroke="#000" opacity=".25" stroke-width="5" stroke-linecap="round"/><g stroke="#000" opacity=".12" stroke-width="3">${[64, 52, 40, 28].map((n) => svg`<path d="M${x - 20} ${y - n}h40"/>`)}</g><circle cx=${x} cy=${y - 78} r="4" fill=${k.on(id) ? '#7ce0a3' : '#7c8aa0'}/>
  ${k.on(id) ? breath([-12, 2, 16].map((n) => `M${x + n} ${y - 114}q-8 -12 0 -24`), '#bfe6ff') : nothing}</g>`;
/** What stands in a corner: a fan, a purifier, or a plant */
export const corner = (k: K, s: { fan?: string; purifier?: string }, x: number, y: number) => (s.fan ? standingFan(k, s.fan, x, y) : s.purifier ? purifier(k, s.purifier, x, y) : svg`${shadow(x, y - 2, 34)}${plant(k, x, y - 48, 1.1)}`);
export const robot = (k: K, id: string, x: number, y: number, from: number, to: number) => svg`<g ${k.hot(id)} class="hot ${k.gone(id)} ${k.on(id) ? 'roam' : ''}" style="--from:${from}px;--to:${to}px">${shadow(x, y + 10, 36, 6)}<path d="M${x - 34} ${y}v6a34 9 0 0 0 68 0v-6z" fill=${k.c('#39435a', 0.3)}/><ellipse cx=${x} cy=${y} rx="34" ry="9" fill=${k.c('#f4f6fa', 0.45)}/><ellipse cx=${x} cy=${y - 2} rx="10" ry="3" fill=${k.c('#39435a', 0.3)}/><circle cx=${x + 20} cy=${y + 1} r="2" fill=${k.on(id) ? '#7cc4ff' : '#7ce0a3'}/></g>`;
export const speaker = (k: K, id: string, x: number, y: number) => svg`<g ${k.hot(id)} class="hot ${k.gone(id)}"><rect x=${x - 8} y=${y - 46} width="42" height="50" fill="transparent"/><rect x=${x} y=${y - 38} width="26" height="38" rx="8" fill=${k.c('#45516d', 0.35)}/><circle cx=${x + 13} cy=${y - 16} r="8" fill="#000" opacity=".3"/><circle cx=${x + 13} cy=${y - 30} r="3.5" fill="#000" opacity=".3"/></g>
  ${k.st(id)?.state === 'playing' ? svg`<g class="notes" transform="translate(${x - 590} ${y - 278})" fill="#fff" opacity=".8"><path d="M584 262v-16l9-3v15a4 3 0 1 1-2-2.5v-9l-5 1.7v14a4 3 0 1 1-2-2z"/></g>` : nothing}`;
/** Small spots in the ceiling: the lamps that have no better place */
export const spots = (k: K, list: Light[]) => list.map((w, n) => { const x = 450 + (n - (list.length - 1) / 2) * Math.min(130, 640 / list.length); return svg`${cone(k, w, x, 8, 22, 300)}<g ${k.hot(w.id)} class="hot ${k.gone(w.id)}"><rect x=${x - 24} y="0" width="48" height="34" fill="transparent"/><path d=${`M${x - 15} 0h30l-4 9h-22z`} fill=${k.c('#39435a', 0.3)}/><ellipse class="lt" cx=${x} cy="9" rx="12" ry="3.5" fill="#fff8e6" style="opacity:${w.on ? 1 : 0.25}"/></g>`; });
/** A lamp flat against the ceiling */
export const flush = (k: K, w: Light, x: number, rx: number, ry: number) => svg`${glow(k, w, x, 60, rx, ry, 0.65)}<g ${k.hot(w.id)} class="hot ${k.gone(w.id)}"><rect x=${x - 60} y="0" width="120" height="32" fill="transparent"/><path d=${`M${x - 50} 0h100q-5 19-27 19h-46q-22 0-27-19z`} fill=${k.c('#f4f6fa', 0.5)}/><path class="lt" d=${`M${x - 50} 0h100q-5 19-27 19h-46q-22 0-27-19z`} fill="#fff6df" style="opacity:${w.on ? 1 : 0}"/></g>`;
export const wallLamp = (k: K, w: Light, x: number, y: number) => svg`${glow(k, w, x, y, 190, 200, 0.9)}<g ${k.hot(w.id)} class="hot ${k.gone(w.id)}"><rect x=${x - 30} y=${y - 50} width="60" height="90" fill="transparent"/><rect x=${x - 5} y=${y - 22} width="10" height="42" rx="4" fill=${k.c('#39435a', 0.3)}/><path d=${`M${x - 20} ${y - 30}h40l-7 32h-26z`} fill=${k.c('#f2e6d3', 0.48)}/>${shade(k, w, `M${x - 20} ${y - 30}h40l-7 32h-26z`)}</g>`;
export const tableLamp = (k: K, w: Light, x: number, y: number) => svg`${glow(k, w, x, y - 42, 180, 160, 0.9)}<g ${k.hot(w.id)} class="hot ${k.gone(w.id)}"><rect x=${x - 30} y=${y - 74} width="60" height="74" fill="transparent"/><path d=${`M${x} ${y - 3}v-34`} stroke=${k.c('#d99a6c', 0.4)} stroke-width="9" stroke-linecap="round"/><path d=${`M${x - 14} ${y - 70}h28l11 36h-50z`} fill=${k.c('#f4ead9', 0.5)}/>${shade(k, w, `M${x - 14} ${y - 70}h28l11 36h-50z`)}</g>`;
export const floorLamp = (k: K, w: Light, x: number) => { const d = `M${x - 20} 150h40l14 46h-68z`; return svg`${glow(k, w, x, 190, 260, 210, 0.9)}<g ${k.hot(w.id)} class="hot ${k.gone(w.id)}"><rect x=${x - 38} y="140" width="76" height="250" fill="transparent"/>${shadow(x, 388, 24, 6)}<path d=${`M${x} 386V190`} stroke=${k.c('#39435a', 0.25)} stroke-width="4.5"/><ellipse cx=${x} cy="386" rx="20" ry="5" fill=${k.c('#39435a', 0.25)}/><path d=${d} fill=${k.c('#f2e6d3', 0.48)}/>${shade(k, w, d)}</g>`; };
