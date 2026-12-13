/* ------------------------------------------------------------------ */
/* Styles communs                                                      */
/* ------------------------------------------------------------------ */
export const BASE_CSS = `
:host{display:block;
  /* Sans thème Glasshaus (thème HA par défaut, clair ou sombre), chaque couleur retombe sur celles de HA :
     la card reste lisible au lieu d'afficher du texte clair sur fond clair. */
  --_fg:var(--rgb-primary-text-color,244,246,251);
  --_glass:var(--gh-glass,var(--ha-card-background,var(--card-background-color,rgba(255,255,255,.07))));
  --_stroke:var(--gh-stroke,var(--divider-color,rgba(255,255,255,.14)));
  --_hl:var(--gh-highlight,rgba(var(--_fg),.10));--_shadow:var(--gh-shadow,rgba(0,0,0,.18));
  --_text:var(--gh-text,var(--primary-text-color,#f4f6fb));--_muted:var(--gh-muted,var(--secondary-text-color,rgba(236,240,250,.68)));
  --_chip:var(--gh-chip,rgba(var(--_fg),.07));
  --_btn:var(--gh-button,rgba(var(--_fg),.08));--_btnT:var(--gh-button-text,var(--primary-text-color,#f4f6fb));
  --_on:var(--gh-on,#f2c46d);--_onT:var(--gh-on-text,#2a1d05);--_warm:var(--gh-warm,rgba(242,180,90,.28));
  --_ok:var(--gh-ok,rgba(70,190,130,.22));--_okI:var(--gh-ok-icon,var(--success-color,#43a047));--_heat:var(--gh-heat,rgba(240,110,70,.22));
  --_heatI:var(--gh-heat-icon,var(--state-climate-heat-color,#ff8100));--_cool:var(--gh-cool,rgba(90,160,240,.22));--_coolI:var(--gh-cool-icon,var(--state-climate-cool-color,#2b9af9));
  --_accent:var(--gh-accent,var(--primary-color,#7cc4ff));--_accentT:var(--gh-accent-text,var(--text-primary-color,#ffffff));--_glow:var(--gh-media-glow,rgba(242,160,90,.35));
  --_blur:var(--gh-blur,24px);--_r:var(--gh-radius,28px);
  font-family:var(--gh-font,Manrope,'Segoe UI',system-ui,sans-serif);color:var(--_text)}
*{box-sizing:border-box}
.card{background:var(--_glass);border:1px solid var(--_stroke);backdrop-filter:blur(var(--_blur)) saturate(160%);
  -webkit-backdrop-filter:blur(var(--_blur)) saturate(160%);border-radius:var(--_r);
  box-shadow:inset 0 1px 0 var(--_hl),0 12px 32px var(--_shadow);position:relative;overflow:hidden;color:var(--_text)}
.m{color:var(--_muted)}
.ic{width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--_chip);color:var(--_text);flex:none;position:relative;transition:background .25s,color .25s}
.ic ha-icon{--mdc-icon-size:22px}
.ic.on{background:var(--_on);color:var(--_onT)}
.ic.ok{color:var(--_okI)} .ic.heat{color:var(--_heatI)} .ic.cool{color:var(--_coolI)}
.rb{width:var(--gh-room-button,44px);height:var(--gh-room-button,44px);border-radius:50%;display:flex;align-items:center;justify-content:center;
  background:var(--_btn);color:var(--_btnT);border:1px solid var(--_stroke);flex:none;cursor:pointer;transition:background .25s,color .25s,transform .15s;padding:0;font:inherit}
.rb ha-icon{--mdc-icon-size:20px}
.rb.on{background:var(--_on);color:var(--_onT);border-color:transparent}
.rb:active,.press:active{transform:scale(.96)}
.press{cursor:pointer;-webkit-tap-highlight-color:transparent;user-select:none;transition:transform .15s}
.press:focus-visible,.rb:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
.fill{position:absolute;top:0;bottom:0;left:0;transition:width .4s ease,background .3s;pointer-events:none}
.lbl{font-size:12px;line-height:1.3}
.name{font-size:15px;font-weight:700;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pill{display:flex;align-items:center;gap:8px;border-radius:999px}
.shut .slats{transition:transform .9s cubic-bezier(.3,.7,.3,1)}
/* Micro-animations : discrètes, surtout au changement d'état */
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
:host(.noanim) *,:host(.noanim){animation:none!important;transition:none!important}
@media (prefers-reduced-motion:reduce){*,:host{animation:none!important;transition:none!important}}
`;

