/* ------------------------------------------------------------------ */
/* Styles communs                                                      */
/* ------------------------------------------------------------------ */
/** One slider for a light, a fan, a white, a volume (details windows, media card): a lying capsule and a round button, the shapes
    of the switch and the thermostat. --v: 0 to 100, --b: its height, --c: its colour */
export const BEAM_CSS = `.beam{position:relative;height:60px;--b:60px;border-radius:30px;background:var(--_track);box-shadow:inset 0 0 0 1px var(--_line);overflow:hidden;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none}
    .beam .vf{position:absolute;left:0;top:0;bottom:0;width:calc(var(--b) + (100% - var(--b)) * var(--v) / 100);border-radius:inherit;background:linear-gradient(90deg,var(--c,var(--_on)),color-mix(in srgb,var(--c,var(--_on)) 72%,#fff))}.beam.none .vf{display:none}
    .beam b{position:absolute;top:5px;left:calc(5px + (100% - var(--b)) * var(--v) / 100);width:calc(var(--b) - 10px);height:calc(var(--b) - 10px);border-radius:50%;display:grid;place-items:center;background:#fff;color:#4a3208;box-shadow:0 2px 8px rgba(0,0,0,.2)}.beam ha-icon{--mdc-icon-size:24px}.beam.none b{background:var(--_btn);color:var(--_btnT)}`;
export const BASE_CSS = `
:host{display:block;
  /* Without a Glasshaus theme (default HA theme, light or dark), each colour falls back to HA's:
     the card stays readable instead of showing light text on a light background. */
  --_fg:var(--rgb-primary-text-color,244,246,251);
  --_glass:var(--gh-glass,var(--ha-card-background,var(--card-background-color,rgba(255,255,255,.07))));
  --_stroke:var(--gh-stroke,var(--divider-color,rgba(255,255,255,.14)));
  /* Lines and edges inside a card: the white edge of the glass would vanish there on a light theme */
  --_line:var(--gh-line,var(--_stroke));--_ring:inset 0 0 0 1px var(--gh-ring,transparent);
  --_hl:var(--gh-highlight,rgba(var(--_fg),.10));--_shadow:var(--gh-shadow,rgba(0,0,0,.18));
  --_text:var(--gh-text,var(--primary-text-color,#f4f6fb));--_muted:var(--gh-muted,var(--secondary-text-color,rgba(236,240,250,.68)));
  --_chip:var(--gh-chip,rgba(var(--_fg),.07));--_track:var(--gh-track,var(--_chip));
  --_btn:var(--gh-button,rgba(var(--_fg),.08));--_btnT:var(--gh-button-text,var(--primary-text-color,#f4f6fb));
  --_on:var(--gh-on,#f2c46d);--_onI:var(--gh-on-icon,var(--_on));--_onT:var(--gh-on-text,#2a1d05);--_warm:var(--gh-warm,rgba(242,180,90,.28));
  --_ok:var(--gh-ok,rgba(70,190,130,.22));--_okI:var(--gh-ok-icon,var(--success-color,#43a047));--_heat:var(--gh-heat,rgba(240,110,70,.22));
  --_heatI:var(--gh-heat-icon,var(--state-climate-heat-color,#ff8100));--_cool:var(--gh-cool,rgba(90,160,240,.22));--_coolI:var(--gh-cool-icon,var(--state-climate-cool-color,#2b9af9));
  --_accent:var(--ghs-accent,var(--gh-accent,var(--primary-color,#7cc4ff)));--_accentT:var(--ghs-accent-text,var(--gh-accent-text,var(--text-primary-color,#ffffff)));--_glow:var(--gh-media-glow,rgba(242,160,90,.35));
  --_heatG:color-mix(in srgb,var(--_heatI) 45%,#ffd2b3);--_coolG:color-mix(in srgb,var(--_coolI) 45%,#c9dbff);
  --_blur:var(--gh-blur,24px);--_r:var(--ghs-radius,var(--gh-radius,28px));
  font-family:var(--gh-font,Manrope,'Segoe UI',system-ui,sans-serif);color:var(--_text)}
*{box-sizing:border-box}
/* No blur on the cards: on the themes' soft gradient backgrounds it hardly shows, and redrawing it on every frame
   is what makes old tablets stutter. The translucent fill gives the glass look. A theme can bring the blur back
   with gh-card-backdrop: blur(24px) saturate(160%). Surfaces with content passing under them (floating bar,
   details panel) keep their blur: .frost. The Glasshaus panel's settings (--ghs-*, settings.ts) come before the theme's. */
.card{background:var(--_glass);border:1px solid var(--_stroke);backdrop-filter:var(--ghs-card-backdrop,var(--gh-card-backdrop,none));
  -webkit-backdrop-filter:var(--ghs-card-backdrop,var(--gh-card-backdrop,none));border-radius:var(--_r);
  box-shadow:inset 0 1px 0 var(--_hl),0 12px 32px var(--_shadow);position:relative;overflow:hidden;color:var(--_text)}
.card.frost{backdrop-filter:blur(var(--_blur)) saturate(160%);-webkit-backdrop-filter:blur(var(--_blur)) saturate(160%)}
.m{color:var(--_muted)}
.ic{width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--_chip);box-shadow:var(--_ring);color:var(--_text);flex:none;position:relative;transition:background .25s,color .25s}
.ic ha-icon{--mdc-icon-size:22px}
.ic.on{background:var(--_on);color:var(--_onT)}
.ic.ok{color:var(--_okI)} .ic.heat{color:var(--_heatI)} .ic.cool{color:var(--_coolI)}
/* A device that no longer answers: its icon turns grey, with a bar across it (stateIcon in utils.ts) */
.gone{position:relative;display:inline-flex;color:var(--_muted)}
.gone>*{-webkit-mask-image:linear-gradient(45deg,#000 46.8%,transparent 46.8% 58.4%,#000 58.4%);mask-image:linear-gradient(45deg,#000 46.8%,transparent 46.8% 58.4%,#000 58.4%)}
.gone::after{content:'';position:absolute;left:-4%;top:50%;width:108%;height:max(1.8px,8%);margin-top:-1px;border-radius:2px;background:currentColor;transform:rotate(45deg)}
.rb{width:var(--gh-room-button,44px);height:var(--gh-room-button,44px);border-radius:50%;display:flex;align-items:center;justify-content:center;
  background:var(--_btn);color:var(--_btnT);border:1px solid var(--_line);flex:none;cursor:pointer;transition:background .25s,color .25s,transform .15s;padding:0;font:inherit}
.rb ha-icon{--mdc-icon-size:20px}
.rb.on{background:var(--_on);color:var(--_onT);border-color:transparent}
.rb:active,.press:active{transform:scale(.96)}
.press{cursor:pointer;-webkit-tap-highlight-color:transparent;user-select:none;transition:transform .15s}
.press:focus-visible,.rb:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
.fill{position:absolute;top:0;bottom:0;left:0;transition:width .4s ease,background .3s;pointer-events:none}
.lbl{font-size:12px;line-height:1.3}
.name{font-size:15px;font-weight:700;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cap{position:relative;display:flex;align-items:center;border-radius:999px;background:var(--_btn);border:1px solid var(--_line);box-shadow:inset 0 1px 0 var(--_hl);color:var(--_btnT)}
.cap .rb{width:46px;height:44px;background:none;border:0;border-radius:999px;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.cap .rb:active{background:var(--_chip)}
.head{display:flex;align-items:baseline;justify-content:space-between;gap:10px;padding:0 2px 12px;position:relative}.head .lbl{white-space:nowrap}
.pill{display:flex;align-items:center;gap:8px;border-radius:999px}
.shut .slats{transition:transform .9s cubic-bezier(.3,.7,.3,1)}
/* Micro-animations: subtle, mostly on state changes */
:host(.gh-enter){animation:gh-in .55s cubic-bezier(.2,.8,.2,1) both;animation-delay:var(--gh-delay,0ms)}
@keyframes gh-in{from{opacity:0;transform:translateY(8px)}}
.ic.on,.rb.on{box-shadow:0 0 22px -6px var(--_on)}
.chg-on ha-icon{animation:gh-pop .5s cubic-bezier(.2,.8,.2,1)}
.chg-on{animation:gh-glow 1s ease-out}
.chg-off ha-icon{animation:gh-dim .45s ease-out}
.chg-up ha-icon{animation:gh-up .6s ease-out}.chg-down ha-icon{animation:gh-down .6s ease-out}
.chg-lock ha-icon{animation:gh-click .45s ease-out}
.spin ha-icon,.moving ha-icon{animation-delay:var(--ph,0ms)!important}
.spin ha-icon{animation:gh-spin 4s linear infinite}.spin.slow ha-icon{animation-duration:6s}.spin.fast ha-icon{animation-duration:2.8s}
.moving ha-icon{animation:gh-bob 1.6s ease-in-out infinite}
.moving.up ha-icon{animation:gh-rise 1.1s ease-in-out infinite}.moving.down ha-icon{animation:gh-fall 1.1s ease-in-out infinite}
@keyframes gh-pop{0%{transform:scale(.8)}60%{transform:scale(1.08)}}
@keyframes gh-glow{0%{box-shadow:0 0 0 0 var(--_on)}100%{box-shadow:0 0 22px -6px var(--_on)}}
@keyframes gh-dim{0%{transform:scale(1.06);opacity:.6}}
@keyframes gh-up{0%{transform:translateY(4px);opacity:.5}}@keyframes gh-down{0%{transform:translateY(-4px);opacity:.5}}
@keyframes gh-click{30%{transform:rotate(-8deg)}60%{transform:rotate(5deg)}}
@keyframes gh-spin{to{transform:rotate(360deg)}}@keyframes gh-bob{50%{transform:translateY(2px)}}
@keyframes gh-rise{0%{transform:translateY(4px);opacity:.35}60%{opacity:1}100%{transform:translateY(-4px);opacity:.35}}
@keyframes gh-fall{0%{transform:translateY(-4px);opacity:.35}60%{opacity:1}100%{transform:translateY(4px);opacity:.35}}
/* Shows a device that a voice command has just changed (lightUp in base.ts) */
.card{transition:border-color .4s}
:host(.gh-lit) .card{border-color:var(--_accent);box-shadow:inset 0 0 0 1px var(--_accent),inset 0 1px 0 var(--_hl),0 12px 32px var(--_shadow)}
/* Heating or cooling: light in the glass, and an edge that breathes. Only opacity and transform move, no blur. */
.air{position:absolute;inset:0;overflow:hidden;border-radius:inherit;pointer-events:none;opacity:0;transition:opacity 1.6s ease;--c:var(--_heatG)}
.air.on{opacity:1}.air.cold{--c:var(--_coolG)}
.air::before,.air::after{content:'';position:absolute}
.air::before{inset:20% -15% -50%;background:radial-gradient(closest-side,var(--c),transparent);opacity:.3;animation:gh-warmth 6s ease-in-out infinite}
.air.cold::before{inset:-50% -15% 20%}
.air::after{inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px var(--c),inset 0 0 18px -4px var(--c);opacity:.35;animation:gh-breathe 5s ease-in-out infinite}
.air:not(.on)::before,.air:not(.on)::after{animation:none}
@keyframes gh-warmth{50%{opacity:.45;transform:scale(1.05,1.15)}}
@keyframes gh-breathe{0%,100%{opacity:.12}50%{opacity:.6}}
/* Off screen: continuous animations wait */
:host(.off) *,:host(.off) *::before,:host(.off) *::after{animation-play-state:paused!important}
:host(.noanim) *,:host(.noanim) *::before,:host(.noanim) *::after,:host(.noanim){animation:none!important;transition:none!important}
@media (prefers-reduced-motion:reduce){*,*::before,*::after,:host{animation:none!important;transition:none!important}}
`;

