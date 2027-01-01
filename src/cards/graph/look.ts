/* ------------------------------------------------------------------ */
/* One look for every curve of Glasshaus: the Graph card and the       */
/* details windows (weather, sensor, thermostat)                       */
/* ------------------------------------------------------------------ */
/* .line: what is measured. .line.before: what it is compared with (yesterday, the temperature asked). .bead: where it is read */
export const CURVE_LOOK = `.line{fill:none;stroke:var(--_accent);stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}
    .line.before{stroke:var(--_muted);stroke-dasharray:4 5;opacity:.8}
    .bead{position:absolute;box-sizing:border-box;width:14px;height:14px;transform:translate(-50%,-50%);border-radius:50%;pointer-events:none;border:1.5px solid rgba(255,255,255,.9);
      background:radial-gradient(circle at 32% 26%,rgba(255,255,255,.95),rgba(255,255,255,.3) 42%,transparent 72%),color-mix(in srgb,var(--c,var(--_accent)) 70%,transparent);
      box-shadow:0 0 0 1px color-mix(in srgb,var(--c,var(--_accent)) 55%,transparent),0 3px 8px rgba(10,16,40,.35);transition:width .18s,height .18s}`;
