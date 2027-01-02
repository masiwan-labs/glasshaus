import { nothing, svg } from 'lit';
import { isHeating } from '../../core/heating.ts';
import { phaseOf } from '../../core/appliances.ts';
import { num } from '../../core/utils.ts';
import type { Drawing, Lamp, Scene } from './devices.ts';
import { airConditioner, bays, blades, cone, corner, floorLamp, flush, frame, glow, halo, outside, pendant, plant, radiator, robot, room, shade, shadow, speaker, spots, tableLamp, wallLamp, type K, type Light } from './draw.ts';
/* ------------------------------------------------------------------ */
/* Drawn rooms: the rooms                                              */
/* ------------------------------------------------------------------ */
/* Each room has a few places for each kind of lamp. Lamps left without a place become ceiling spots: none is forgotten. */
type Draw = (k: K, s: Scene, glazed: boolean) => unknown;
/** The lamps of the room, and a way to take `n` of a kind: what is taken has a place, the rest ends in `left` */
const sharing = (k: K, s: Scene) => {
  const rest = s.lamps.map((x) => ({ as: x.as, light: k.lamp(x.id) }));
  const take = (n: number, ...kinds: Lamp[]): Light[] => { const got: Light[] = []; for (let i = 0; i < rest.length && got.length < n;) if (kinds.includes(rest[i].as)) got.push(rest.splice(i, 1)[0].light); else i += 1; return got; };
  return { take, left: () => rest.map((x) => x.light) };
};
const warm = (k: K, id: string): boolean => { const st = k.st(id); return !!st && (id.startsWith('climate.') ? isHeating(st) : k.on(id)); };
const running = (k: K, id: string | undefined): boolean => { const st = k.st(id); return !!st && (st.attributes.device_class === 'power' ? Number(st.state) > 5 : st.state === 'on' || phaseOf(st.state) === 'running'); };
const pictures = (k: K) => svg`<g>${[[176, 96, 92, 118, '#9db7dd', '#f3c98b'], [284, 96, 92, 118, '#d9a48a', '#fbe6c0'], [392, 96, 62, 54, '#8fc0b4', '#f4efe7'], [392, 160, 62, 54, '#c9b6e0', '#f4efe7']].map(([x, y, w, h, c1, c2]: any) => svg`<rect x=${x} y=${y} width=${w} height=${h} rx="4" fill=${k.c('#fbf7f0', 0.45)}/><rect x=${x + 7} y=${y + 7} width=${w - 14} height=${h - 14} fill=${k.c(c1, 0.4)}/><circle cx=${x + w * 0.62} cy=${y + h * 0.36} r=${w * 0.12} fill=${k.c(c2, 0.3)}/>`)}</g>`;
const drapes = (k: K, s: Scene) => svg`${s.bays.some((c) => c.as === 'curtain') ? svg`<rect x="130" y="54" width="340" height="8" rx="4" fill=${k.c('#4a556e', 0.35)}/>` : svg`<g fill=${k.c('#f1ece6', 0.5)}><path d="M112 62h52q-6 150 6 290h-62q8-150 4-290z"/><path d="M436 62h52q-4 140 4 290h-62q12-140 6-290z"/></g>
    <g stroke="#000" opacity=".1" stroke-width="2">${[124, 138, 152, 450, 464, 478].map((x) => svg`<path d="M${x} 66V350"/>`)}</g><rect x="96" y="54" width="408" height="8" rx="4" fill=${k.c('#4a556e', 0.35)}/>`}`;

/* The living room; without its furniture, a room that could be any other: an office, a hall, a child's room… */
const living = (furnished: boolean): Draw => (k, s, glazed) => {
  const { take, left } = sharing(k, s);
  const hanging = take(3, 'ceiling', 'pendant'), walls = take(2, 'wall'), [strip] = take(1, 'strip');
  /* Two wall lamps frame the television: the floor lamp goes to the other side */
  const side = walls.length > 1 ? [118] : [512, 118], floors = take(s.radiator ? 1 : side.length, 'floor');
  const tables = take(!furnished || s.radiator || floors.length === 2 || (walls.length > 1 && floors.length) ? 1 : 2, 'table');
  const hangs = [[330], [262, 640], [200, 400, 640]][hanging.length - 1] || [];
  const tvId = s.tv, tv = k.st(tvId)?.state, tvOn = tv && !['off', 'standby', 'unavailable', 'unknown'].includes(tv);
  const shelf = furnished || tvId || s.speaker || tables.length;
  return svg`${room(k, 352, '#93a8cb', '#a98e7c')}
    ${glazed ? svg`${bays(k, s.bays, 150, 78, 300, 274, 4, 3)}${drapes(k, s)}` : pictures(k)}
    ${s.radiator ? radiator(k, s.radiator, 102, 176, 37, 156, warm(k, s.radiator)) : nothing}
    <!-- television, its strip, its unit -->
    ${strip ? (tvId ? svg`${glow(k, strip, 655, 196, 190, 140, 0.95)}<g ${k.hot(strip.id)} class="hot ${k.gone(strip.id)}"><rect class="lt" x="558" y="133" width="194" height="122" rx="12" fill=${strip.c} style="opacity:${strip.on ? 0.85 : 0}"/></g>` : svg`${halo(k, strip.c, strip.on ? 0.3 + strip.l * 0.5 : 0, 450, 20, 560, 120)}<g ${k.hot(strip.id)} class="hot ${k.gone(strip.id)}"><rect width="900" height="26" fill="transparent"/><rect y="12" width="900" height="7" fill=${k.c('#f4f6fa', 0.5)}/><rect class="lt" y="12" width="900" height="7" fill=${strip.c} style="opacity:${strip.on ? 1 : 0}"/></g>`) : nothing}
    ${tvId ? svg`<g ${k.hot(tvId)} class="hot ${k.gone(tvId)}"><rect x="564" y="138" width="182" height="112" rx="7" fill="#0b0f1a"/>
      ${tvOn ? svg`<clipPath id="${k.uid}tv"><rect x="569" y="143" width="172" height="102" rx="4"/></clipPath><g clip-path="url(#${k.uid}tv)"><rect x="569" y="143" width="172" height="102" fill="url(#${k.uid}film)"/><circle cx="672" cy="196" r="17" fill="#ffe2b0"/><path d="M569 212q50-26 90-6t82-8v50H569z" fill="#3c3560"/><path d="M569 226q60-16 100 0t72-4v28H569z" fill="#1f1e3d"/></g>` : svg`<path d="M569 143h80l-46 102h-34z" fill="#fff" opacity=".04"/>`}</g>` : svg`<rect x="592" y="128" width="130" height="122" rx="5" fill=${k.c('#fbf7f0', 0.45)}/><rect x="602" y="138" width="110" height="102" fill=${k.c('#9db7dd', 0.4)}/><circle cx="676" cy="168" r="14" fill=${k.c('#f3c98b', 0.3)}/><path d="M602 210q28-24 56-8t54-10v48H602z" fill=${k.c('#55719f', 0.4)}/>`}
    ${shelf ? svg`<rect x="536" y="300" width="246" height="46" rx="8" fill=${k.c('#f3ede4', 0.5)}/><path d="M659 304v38" stroke="#000" opacity=".15" stroke-width="2"/><path d="M552 346v10M766 346v10" stroke=${k.c('#4a556e', 0.3)} stroke-width="6"/>` : nothing}
    ${s.speaker ? speaker(k, s.speaker, 548, 300) : nothing}
    ${tables.length || !shelf ? nothing : svg`<g transform="translate(700 299)"><path d="M0 0h10v-22h-10z" fill=${k.c('#7fa3c9', 0.45)}/><path d="M12 0h8v-28h-8z" fill=${k.c('#e0b58c', 0.45)}/><path d="M22 0h11v-19h-11z" fill=${k.c('#f0eadf', 0.45)}/></g>`}
    ${s.ac ? airConditioner(k, s.ac, 590, 74) : nothing}
    ${corner(k, s, s.fan || s.purifier ? 782 : 824, 388)}
    <!-- rug, lamps, sofa, table -->
    <ellipse cx="400" cy="414" rx="330" ry="34" fill=${k.c('#dfe3ea', 0.55)} opacity=".75"/><ellipse cx="400" cy="414" rx="300" ry="28" fill="none" stroke=${k.c('#8fa3c4', 0.5)} stroke-width="2" opacity=".6"/>
    ${walls.map((w, n) => wallLamp(k, w, [784, 530][n], 150))}
    ${tables.map((w, n) => svg`${n ? svg`${shadow(116, 400, 38, 6)}<path d="M92 340l-6 58M140 340l6 58" stroke=${k.c('#8a7360', 0.4)} stroke-width="5"/><rect x="80" y="334" width="72" height="9" rx="4" fill=${k.c('#e9dccb', 0.45)}/>` : nothing}${tableLamp(k, w, [728, 116][n], [299, 334][n])}`)}
    ${floors.map((w, n) => floorLamp(k, w, side[n]))}
    ${furnished ? svg`${shadow(310, 400, 176, 11)}
    <g><rect x="160" y="276" width="300" height="88" rx="26" fill=${k.c('#6d86b4', 0.42)}/><path d="M172 290q138-16 276 0" stroke="#fff" opacity=".18" stroke-width="2" fill="none"/>
      <rect x="182" y="330" width="256" height="48" rx="14" fill=${k.c('#7f98c5', 0.42)}/><path d="M310 334v40" stroke="#000" opacity=".16" stroke-width="2"/>
      <rect x="140" y="312" width="52" height="78" rx="20" fill=${k.c('#7890be', 0.42)}/><rect x="428" y="312" width="52" height="78" rx="20" fill=${k.c('#7890be', 0.42)}/><path d="M166 390v10M454 390v10" stroke=${k.c('#39435a', 0.25)} stroke-width="6"/>
      <rect x="204" y="292" width="50" height="44" rx="10" transform="rotate(-9 229 314)" fill=${k.c('#f0c48e', 0.4)}/><rect x="244" y="298" width="44" height="38" rx="10" transform="rotate(6 266 317)" fill=${k.c('#f4efe7', 0.45)}/><rect x="378" y="294" width="48" height="42" rx="10" transform="rotate(9 402 315)" fill=${k.c('#8fc0b4', 0.45)}/></g>
    ${shadow(330, 440, 82, 8)}<ellipse cx="330" cy="414" rx="82" ry="13" fill=${k.c('#e9dccb', 0.45)}/><path d="M276 420l-8 20M384 420l8 20" stroke=${k.c('#8a7360', 0.4)} stroke-width="5"/><rect x="296" y="402" width="42" height="7" rx="2" fill=${k.c('#7fa3c9', 0.45)}/><path d="M352 410v-13h14v13z" fill=${k.c('#fbf7f0', 0.42)}/>` : nothing}
    ${s.robot ? robot(k, s.robot, 620, 420, 70, -190) : nothing}
    ${hanging.map((w, n) => svg`${cone(k, w, hangs[n], 62, 44, 420)}${pendant(k, w, hangs[n], 32, 60)}`)}
    ${spots(k, left())}`;
};
const kitchen: Draw = (k, s, glazed) => {
  const { take, left } = sharing(k, s), isles = take(3, 'pendant'), [ceil] = take(1, 'ceiling'), [strip] = take(1, 'strip'), [table] = take(1, 'table');
  /* One lamp over the island: three shades that light up together */
  const shades: [Light, number][] = isles.length === 1 ? [316, 450, 584].map((x) => [isles[0], x]) : isles.map((w, i) => [w, isles.length === 2 ? [370, 530][i] : [316, 450, 584][i]]);
  const fan = s.hood || s.extractor || s.fan;
  const hood = k.on(fan), coffee = k.on(s.coffee), oven = running(k, s.oven);
  const dish = running(k, s.dishwasher), fridge = k.st(s.fridge)?.state;
  const cab = k.c('#dfe7ee', 0.5), cab2 = k.c('#c8d4e0', 0.5), top = k.c('#fbf7f0', 0.46), steel = k.c('#aab6c6', 0.45);
  return svg`${room(k, 346, '#9fb6c4', '#b09a86')}
    <g stroke="#fff" opacity=".1" stroke-width="1.500">${[150, 176, 202, 228].map((y) => svg`<path d="M340 ${y}H640"/>`)}${Array.from({ length: 10 }, (_, i) => svg`<path d="M${350 + i * 31} 140V236"/>`)}</g>
    ${glazed ? bays(k, s.bays, 158, 84, 176, 140, 2, 2) : nothing}<rect x="148" y="224" width="196" height="8" rx="3" fill=${top}/>
    <g transform="translate(192 224)">${[0, 26, 52].map((x) => svg`<path d="M${x} 0h16l-2-13h-12z" fill=${k.c('#d99a6c', 0.45)}/><path d="M${x + 8} -12q-13-10-6-22q8 6 6 20q0-16 10-18q4 12-8 20z" fill=${k.c('#5f9f80', 0.45)}/>`)}</g>
    <!-- wall units, hood, hob, oven -->
    <rect x="352" y="66" width="92" height="74" rx="6" fill=${cab}/><rect x="546" y="66" width="92" height="74" rx="6" fill=${cab}/><path d="M398 72v62M592 72v62" stroke="#000" opacity=".12" stroke-width="2"/>
    <g ${k.hot(fan)} class=${fan ? 'hot' : ''}><path d="M474 0h42v92h-42z" fill=${steel}/><path d="M454 92h82l12 34h-106z" fill=${k.c('#bcc7d5', 0.42)}/><rect x="442" y="126" width="106" height="8" rx="3" fill=${k.c('#8b98ab', 0.4)}/>
      ${hood ? svg`<g class="steam" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".45"><path d="M478 210q-8-14 0-28t0-28"/><path d="M510 210q-8-14 0-28t0-28"/></g>` : nothing}</g>
    ${strip ? svg`${glow(k, strip, 495, 150, 210, 90, 0.9)}<g ${k.hot(strip.id)} class="hot ${k.gone(strip.id)}"><path d="M352 143h92M546 143h92" stroke="transparent" stroke-width="26"/><path d="M356 143h84M550 143h84" stroke=${k.c('#f4f6fa', 0.5)} stroke-width="5"/><path class="lt" d="M356 143h84M550 143h84" stroke=${strip.c} stroke-width="5" style="opacity:${strip.on ? 1 : 0}"/></g>` : nothing}
    <rect x="120" y="250" width="520" height="98" fill=${cab2}/><rect x="112" y="240" width="534" height="12" rx="4" fill=${top}/>
    <g stroke="#000" opacity=".12" stroke-width="2">${[204, 288, 372, 448, 542].map((x) => svg`<path d="M${x} 254v92"/>`)}</g>
    <rect x="454" y="234" width="82" height="7" rx="3" fill="#141a28"/>
    <rect x="454" y="262" width="82" height="76" rx="7" fill="#1a2130"/><rect x="463" y="282" width="64" height="44" rx="5" fill=${oven ? '#ff9f52' : '#0b0f19'} opacity=${oven ? 0.9 : 1}/><path d="M463 274h64" stroke="#8b98ab" stroke-width="3"/>
    <rect x="546" y="262" width="84" height="76" rx="7" fill=${steel}/><path d="M556 274h64" stroke="#000" opacity=".25" stroke-width="3"/>${dish ? svg`<circle class="blink" cx="616" cy="286" r="4" fill="#7ce0a3"/>` : nothing}
    ${s.coffee ? svg`<g ${k.hot(s.coffee)} class="hot ${k.gone(s.coffee)}"><rect x="360" y="192" width="46" height="48" rx="7" fill=${k.c('#2f394e', 0.25)}/><rect x="368" y="212" width="30" height="22" rx="3" fill="#0b0f19"/><path d="M376 234v-11h13v11z" fill="#fbf7f0"/><circle cx="398" cy="201" r="3.500" fill=${coffee ? '#ffc061' : '#59657c'}/>
      ${coffee ? svg`<g class="steam" stroke="#fff" stroke-width="2.500" stroke-linecap="round" fill="none" opacity=".6"><path d="M379 218q-4-6 0-12"/><path d="M386 218q-4-6 0-12"/></g>` : nothing}</g>` : nothing}
    ${table ? tableLamp(k, table, 412, 242) : nothing}
    <!-- fridge -->
    ${shadow(706, 352, 62, 7)}<rect x="652" y="86" width="108" height="266" rx="12" fill=${k.c('#e6ecf2', 0.48)}/><path d="M652 196h108" stroke="#000" opacity=".2" stroke-width="2.500"/><path d="M664 120v52M664 212v66" stroke=${k.c('#7c8aa0', 0.4)} stroke-width="5" stroke-linecap="round"/>
    ${fridge && Number.isFinite(Number(fridge)) ? svg`<rect x="686" y="218" width="52" height="28" rx="7" fill="#0e1626"/><text x="712" y="237" text-anchor="middle" font-size="14" font-weight="700" fill="#9fd4ff">${num(fridge, 1)}°</text>` : nothing}
    ${s.radiator ? radiator(k, s.radiator, 780, 176, 37, 160, warm(k, s.radiator)) : svg`${shadow(828, 374, 34)}${plant(k, 828, 330, 1)}`}
    ${s.ac ? airConditioner(k, s.ac, 640, 34) : nothing}
    <!-- island -->
    ${shadow(450, 452, 290, 12)}<rect x="196" y="364" width="508" height="96" rx="6" fill=${k.c('#53719c', 0.42)}/><g stroke="#000" opacity=".14" stroke-width="2">${[322, 450, 578].map((x) => svg`<path d="M${x} 374v86"/>`)}</g><rect x="178" y="350" width="544" height="17" rx="6" fill=${top}/>
    ${isles.length ? halo(k, isles[0].c, isles.some((x) => x.on) ? 0.4 + isles[0].l * 0.6 : 0, 450, 357, 270, 22) : nothing}
    <g transform="translate(500 350)"><path d="M-36-16h72q-5 17-22 17h-28q-17 0-22-17z" fill=${k.c('#f0e6da', 0.4)}/><circle cx="-16" cy="-20" r="10" fill=${k.c('#e8a34d', 0.25)}/><circle cx="4" cy="-22" r="11" fill=${k.c('#8fb95c', 0.3)}/><circle cx="20" cy="-18" r="9" fill=${k.c('#e8c34d', 0.25)}/></g>
    <g transform="translate(326 350)"><path d="M-26-5h52v5h-52z" fill=${k.c('#b98a5e', 0.35)}/><path d="M-18-5q0-17 18-17t18 17z" fill=${k.c('#d9a566', 0.3)}/></g>
    ${s.speaker ? speaker(k, s.speaker, 600, 350) : nothing}
    ${shades.map(([w, x]) => svg`${cone(k, w, x, 104, 26, 352)}${glow(k, w, x, 112, 92, 78, 0.8)}${pendant(k, w, x, 82, 42)}`)}
    ${ceil ? flush(k, ceil, 286, 480, 300) : nothing}
    ${s.robot ? robot(k, s.robot, 764, 420, 20, -6) : nothing}
    ${spots(k, left())}`;
};
const bedroom: Draw = (k, s, glazed) => {
  const { take, left } = sharing(k, s), beds = take(2, 'table'), walls = take(2, 'wall'), [hang] = take(1, 'ceiling', 'pendant'), [strip] = take(1, 'strip'), [floor] = take(s.fan || s.purifier ? 0 : 1, 'floor');
  const wood = k.c('#c7a17e', 0.45);
  const side = (x: number) => svg`<rect x=${x - 36} y="316" width="72" height="62" rx="7" fill=${wood}/><path d="M${x - 30} 346h60" stroke="#000" opacity=".2" stroke-width="2"/><circle cx=${x} cy="332" r="3" fill="#000" opacity=".3"/>`;
  return svg`${room(k, 352, '#8d9cc6', '#a68c80')}
    <rect x="230" y="0" width="440" height="343" fill="#000" opacity=".07"/><g stroke="#000" opacity=".09" stroke-width="2">${Array.from({ length: 12 }, (_, i) => svg`<path d="M${248 + i * 37} 0V343"/>`)}</g>
    <!-- window and its shutter -->
    ${glazed ? svg`${bays(k, s.bays, 52, 84, 160, 196, 2, 2)}<rect x="42" y="280" width="180" height="9" rx="3" fill=${k.c('#f4f6fa', 0.5)}/>` : nothing}
    ${s.radiator ? radiator(k, s.radiator, 66, 300, 98, 50, warm(k, s.radiator)) : nothing}
    ${s.ac ? airConditioner(k, s.ac, 610, 66) : nothing}
    <!-- pictures -->
    <g><rect x="368" y="70" width="74" height="92" rx="4" fill=${k.c('#fbf7f0', 0.45)}/><rect x="376" y="78" width="58" height="76" fill=${k.c('#9db7dd', 0.4)}/><circle cx="410" cy="106" r="12" fill=${k.c('#f3c98b', 0.3)}/><path d="M376 134q18-16 34-5t24-5v30h-58z" fill=${k.c('#55719f', 0.4)}/>
      <rect x="458" y="70" width="74" height="92" rx="4" fill=${k.c('#fbf7f0', 0.45)}/><rect x="466" y="78" width="58" height="76" fill=${k.c('#efe3d2', 0.45)}/><path d="M495 148V104M495 128q-18-4-18-22q16 2 18 18q2-18 20-22q0 20-20 30" fill=${k.c('#6ea08b', 0.4)} stroke=${k.c('#6ea08b', 0.4)} stroke-width="2"/></g>
    ${walls.map((w, n) => wallLamp(k, w, [238, 662][n], 168))}
    ${shadow(450, 428, 210, 14)}
    ${side(238)}${side(662)}${s.speaker && beds.length < 2 ? speaker(k, s.speaker, 649, 316) : nothing}
    ${beds.map((w, n) => svg`${tableLamp(k, w, [238, 662][n], 316)}${halo(k, w.c, w.on ? 0.9 : 0, [238, 662][n], 316, 60, 12)}`)}
    ${strip ? svg`${glow(k, strip, 450, 222, 300, 120, 0.9)}<g ${k.hot(strip.id)} class="hot ${k.gone(strip.id)}"><rect class="lt" x="282" y="205" width="336" height="120" rx="26" fill=${strip.c} style="opacity:${strip.on ? 0.85 : 0}"/></g>` : nothing}
    <!-- bed -->
    <rect x="288" y="212" width="324" height="160" rx="22" fill=${k.c('#7288b8', 0.4)}/><g stroke="#000" opacity=".12" stroke-width="2">${[369, 450, 531].map((x) => svg`<path d="M${x} 216v90"/>`)}</g>
    <rect x="312" y="262" width="128" height="58" rx="20" fill=${k.c('#ffffff', 0.45)}/><rect x="460" y="262" width="128" height="58" rx="20" fill=${k.c('#ffffff', 0.45)}/><rect x="402" y="280" width="96" height="44" rx="16" fill=${k.c('#f0c48e', 0.4)}/>
    <path d="M288 326q0-22 22-22h280q22 0 22 22l10 88q0 12-12 12H290q-12 0-12-12z" fill=${k.c('#eef1f7', 0.46)}/><path d="M287 340q163 20 326 0l8 74q0 12-12 12H291q-12 0-12-12z" fill=${k.c('#8ba0cc', 0.42)}/><path d="M360 352q8 40-2 74M470 354q-6 40 6 72M560 350q10 40 4 76" stroke="#000" opacity=".1" stroke-width="3" fill="none"/>
    <path d="M296 426v14M604 426v14" stroke=${wood} stroke-width="9"/>
    ${floor ? floorLamp(k, floor, 768) : corner(k, s, 778, 396)}
    ${s.robot ? robot(k, s.robot, 150, 428, -20, 40) : nothing}
    ${hang ? svg`${cone(k, hang, 450, 48, 44, 420)}${pendant(k, hang, 450, 14, 64)}` : nothing}
    ${spots(k, left())}`;
};
const bathroom: Draw = (k, s, glazed) => {
  const { take, left } = sharing(k, s), [mir] = take(1, 'wall'), [ceil] = take(1, 'ceiling', 'pendant'), [strip] = take(1, 'strip');
  const rail = s.towel || s.radiator, hot = !!rail && warm(k, rail), fan = s.extractor || s.fan, done = (id: string) => phaseOf(k.st(id)?.state) === 'done';
  const white = k.c('#f6f8fb', 0.46), chrome = k.c('#b9c5d4', 0.4), wood = k.c('#c7a17e', 0.45);
  const drum = (y: number, id: string, run = running(k, id)) => svg`<g ${k.hot(id)} class="hot ${k.gone(id)}"><rect x="700" y=${y} width="118" height="112" rx="10" fill=${white}/><rect x="710" y=${y + 8} width="34" height="11" rx="3" fill="#000" opacity=".14"/><circle cx="804" cy=${y + 14} r="4" class=${run ? 'blink' : ''} fill=${run ? '#7cc4ff' : done(id) ? '#7ce0a3' : '#7c8aa0'}/>
    <circle cx="759" cy=${y + 64} r="36" fill=${chrome}/><circle cx="759" cy=${y + 64} r="28" fill="#101a2e"/><g class=${run ? 'turn' : ''} style="transform-origin:759px ${y + 64}px"><path d="M737 ${y + 68}q11-12 22-2t22-2q0 22-22 24t-22-20z" fill="#7fb0dd" opacity=".75"/><path d="M748 ${y + 52}q8-8 18 0" stroke="#f0c48e" stroke-width="6" fill="none" stroke-linecap="round"/></g></g>`;
  return svg`${room(k, 350, '#8fb4bd', '#9fb0ba')}
    <g stroke="#fff" opacity=".1" stroke-width="1.500">${Array.from({ length: 8 }, (_, i) => svg`<path d="M0 ${30 + i * 42}H900"/>`)}${Array.from({ length: 21 }, (_, i) => svg`<path d="M${i * 44} 0V341"/>`)}</g>
    <!-- window, bath -->
    ${glazed ? bays(k, s.bays, 96, 74, 152, 124, 2, 1) : nothing}<rect x="86" y="198" width="172" height="8" rx="3" fill=${white}/>
    <g transform="translate(222 198)"><path d="M0 0h16l-2-14h-12z" fill=${k.c('#d99a6c', 0.45)}/><path d="M8 -13q-14-10-6-24q8 7 6 21q0-17 10-19q4 13-8 21z" fill=${k.c('#5f9f80', 0.45)}/></g>
    ${shadow(178, 400, 150, 10)}<path d="M36 276h284q0 118-62 118H98q-62 0-62-118z" fill=${white}/><rect x="28" y="268" width="300" height="14" rx="7" fill=${k.c('#ffffff', 0.4)}/><path d="M96 394v10M260 394v10" stroke=${chrome} stroke-width="8"/>
    <path d="M300 268v-38q0-14-16-14h-10" stroke=${chrome} stroke-width="7" fill="none" stroke-linecap="round"/><path d="M58 270q-2 46 6 64h56v-64z" fill=${k.c('#f0c48e', 0.42)}/><path d="M60 318h60" stroke="#fff" opacity=".4" stroke-width="3"/>
    <!-- mirror -->
    ${mir ? glow(k, mir, 450, 158, 300, 230, 1) : nothing}
    <g ${k.hot(mir?.id)} class=${mir ? `hot ${k.gone(mir.id)}` : ''}>${mir ? svg`<circle class="lt" cx="450" cy="156" r="86" fill=${mir.c} style="opacity:${mir.on ? 0.95 : 0}"/>` : nothing}<circle cx="450" cy="156" r="79" fill=${k.c('#cfe0ec', 0.55)}/><circle cx="450" cy="156" r="79" fill="url(#${k.uid}mirror)"/><path d="M404 192l62-98M426 206l66-104" stroke="#fff" opacity=".22" stroke-width="7" stroke-linecap="round"/></g>
    <!-- basin -->
    ${shadow(450, 372, 130, 8)}<rect x="336" y="290" width="228" height="70" rx="8" fill=${wood}/><path d="M450 294v62" stroke="#000" opacity=".18" stroke-width="2"/><path d="M420 312v18M480 312v18" stroke="#000" opacity=".3" stroke-width="4" stroke-linecap="round"/><rect x="326" y="280" width="248" height="13" rx="5" fill=${white}/>
    <path d="M396 254h108q-4 27-30 27h-48q-26 0-30-27z" fill=${k.c('#ffffff', 0.4)}/><path d="M518 280v-40q0-10-12-10h-20v10" stroke=${chrome} stroke-width="6" fill="none"/>
    <g transform="translate(352 280)"><rect x="0" y="-28" width="16" height="28" rx="4" fill=${k.c('#d9a566', 0.35)}/><rect x="5" y="-36" width="6" height="9" fill=${k.c('#39435a', 0.3)}/><path d="M24 0h14v-18h-14z" fill=${k.c('#fbf7f0', 0.4)}/><path d="M28-18l-3-16M34-18l4-14" stroke="#8fc0e8" stroke-width="3"/></g>
    <!-- towel warmer -->
    ${rail ? svg`<g ${k.hot(rail)} class="hot ${k.gone(rail)}">${halo(k, '#ff9a5c', hot ? 0.55 : 0, 632, 200, 110, 130)}<rect x="592" y="104" width="80" height="190" fill="transparent"/>
      <g stroke=${hot ? '#ffbe94' : chrome} stroke-width="6" stroke-linecap="round" style="transition:stroke .6s"><path d="M598 110v176M668 110v176"/>${[124, 148, 172, 196, 220, 244, 268].map((y) => svg`<path d="M598 ${y}h70"/>`)}</g>
      <path d="M606 142h54v74h-54z" fill=${k.c('#f4f0e8', 0.35)}/><path d="M606 200h54" stroke=${k.c('#7f98c5', 0.35)} stroke-width="5"/><path d="M606 142q27 7 54 0" stroke="#000" opacity=".15" stroke-width="2" fill="none"/></g>` : nothing}
    ${strip ? svg`${glow(k, strip, 450, 366, 220, 60, 0.9)}<g ${k.hot(strip.id)} class="hot ${k.gone(strip.id)}"><rect x="336" y="350" width="228" height="24" fill="transparent"/><rect x="340" y="360" width="220" height="5" fill=${k.c('#f4f6fa', 0.5)}/><rect class="lt" x="340" y="360" width="220" height="5" fill=${strip.c} style="opacity:${strip.on ? 1 : 0}"/></g>` : nothing}
    <!-- laundry -->
    ${s.washer || s.dryer ? svg`${shadow(759, 396, 72, 8)}${s.washer && s.dryer ? svg`${drum(166, s.dryer)}${drum(282, s.washer)}` : svg`${drum(282, (s.washer || s.dryer)!)}${plant(k, 759, 246, 0.8)}`}` : corner(k, { purifier: s.purifier }, 752, 396)}
    <!-- extractor, ceiling light -->
    ${fan ? svg`<g ${k.hot(fan)} class="hot ${k.gone(fan)}"><rect x="556" y="26" width="52" height="52" rx="10" fill=${white}/>${blades(k, 582, 52, 1, k.on(fan))}</g>` : nothing}
    <ellipse cx="450" cy="410" rx="120" ry="20" fill=${k.c('#e9eef4', 0.5)}/>
    ${s.speaker ? speaker(k, s.speaker, 536, 280) : nothing}
    ${s.robot ? robot(k, s.robot, 600, 424, 30, -60) : nothing}
    ${ceil ? flush(k, ceil, 300, 430, 320) : nothing}
    ${spots(k, left())}`;
};

/* Outside: the front of the house, its wall lamps, and lamps along the path */
const garden: Draw = (k, s) => {
  const { take, left } = sharing(k, s), walls = take(2, 'wall', 'ceiling', 'pendant'), posts = [...take(4, 'floor', 'table', 'spot', 'strip')];
  posts.push(...left().slice(0, 4 - posts.length));
  const tree = (x: number, y: number, r: number) => svg`<path d="M${x} ${y}v${r * 1.5}" stroke=${k.c('#8a7360', 0.4)} stroke-width="9"/><circle cx=${x} cy=${y} r=${r} fill=${k.c('#5f9a7c', 0.5)}/><circle cx=${x - r * 0.5} cy=${y + r * 0.35} r=${r * 0.7} fill=${k.c('#6fab8a', 0.5)}/>`;
  return svg`${outside(k, 0, 0, 900, 460)}<path d="M0 352q220-34 460-16t440-10v134H0z" fill=${k.c('#7fb089', 0.6)}/><path d="M700 460q-60-62 10-96l30 0q-50 40 60 96z" fill=${k.c('#e5dccb', 0.5)}/>
    ${tree(214, 232, 58)}${tree(112, 282, 38)}
    <!-- the house -->
    ${shadow(640, 366, 210, 9)}<path d="M446 364V196h390v168z" fill=${k.c('#e9e2d6', 0.5)}/><path d="M424 200l60-76h320l58 76z" fill=${k.c('#6b7894', 0.4)}/>
    <rect x="700" y="246" width="76" height="118" rx="5" fill=${k.c('#8a6d58', 0.4)}/><circle cx="764" cy="308" r="4" fill="#ffd9a0"/>
    ${s.bays.length ? bays(k, s.bays, 486, 240, 152, 80, 2, 2) : svg`<rect x="486" y="240" width="152" height="80" fill=${k.night ? '#ffd596' : '#bcd6ea'}/>${frame(k, 486, 240, 152, 80, 2)}`}
    ${walls.map((w, n) => wallLamp(k, w, [669, 462][n], 262))}
    ${posts.map((w, n) => { const x = [330, 410, 150, 250][n]; return svg`${glow(k, w, x, 352, 120, 90, 0.95)}${halo(k, w.c, w.on ? 0.7 : 0, x, 408, 90, 16)}<g ${k.hot(w.id)} class="hot ${k.gone(w.id)}"><rect x=${x - 26} y="330" width="52" height="84" fill="transparent"/><path d=${`M${x} 408v-44`} stroke=${k.c('#39435a', 0.3)} stroke-width="6"/><rect x=${x - 10} y="340" width="20" height="26" rx="6" fill=${k.c('#f2e6d3', 0.45)}/>${shade(k, w, `M${x - 10} 342h20v22h-20z`)}</g>`; })}`;
};

export const DRAWINGS: Record<Drawing, Draw> = { living: living(true), plain: living(false), kitchen, bedroom, bathroom, garden };
