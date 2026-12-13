import { bucket, fetchHistory, since } from './historique.ts';
import { DOMAIN_FR, HVAC_ACTION_FR, STATE_FR, WEATHER_FR, WEATHER_ICON, defaultIcon, domainOf, entIcon, esc, fire, icon, isActive, num, stateLabel, toggleEntity } from '../socle/outils.ts';
import { BASE_CSS } from '../socle/styles.ts';
/* ------------------------------------------------------------------ */
/* Panneau de détails glass (remplace la fenêtre « more-info »)        */
/* ------------------------------------------------------------------ */
export const HVAC_FR = { off: ['Éteint', 'mdi:power'], heat: ['Chauffage', 'mdi:fire'], cool: ['Froid', 'mdi:snowflake'], heat_cool: ['Auto', 'mdi:sun-snowflake-variant'], auto: ['Auto', 'mdi:thermostat-auto'], dry: ['Sec', 'mdi:water-percent'], fan_only: ['Ventilation', 'mdi:fan'] };
export const PRESET_FR = { eco: 'Éco', comfort: 'Confort', away: 'Absent', sleep: 'Nuit', boost: 'Boost', home: 'Maison', none: 'Aucun', activity: 'Activité' };
export const SWATCHES = [[255, 180, 107], [255, 236, 200], [255, 255, 255], [255, 120, 80], [255, 70, 140], [170, 110, 255], [80, 150, 255], [70, 220, 170]];

export const R2 = (root: ParentNode) => root.querySelectorAll<HTMLElement>('.orb');
export class GlassPopup extends HTMLElement {
  declare _drag: any;
  declare _fc: any;
  declare _hass: any;
  declare _hist: any;
  declare _id: any;
  declare _key: any;
  declare _lastState: any;
  declare _node: any;
  declare _openedAt: any;
  declare _orbChg: any;
  declare _range: any;
  declare _subs: any;
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._range = 24;
    this._key = (e) => { if (e.key === 'Escape') this.close(); };
    /* Garde-fou : un clic qui arrive juste après l'ouverture vient du geste
       qui a ouvert le panneau, il ne doit ni le fermer ni appuyer sur un bouton. */
    this.shadowRoot.addEventListener('click', (e) => {
      if (performance.now() - (this._openedAt || 0) < 350) { e.stopPropagation(); e.preventDefault(); }
    }, true);
  }
  get isOpen() { return !!this._id; }
  open(hass, entityId, node) {
    this._openedAt = performance.now(); this._hass = hass; this._id = entityId; this._node = node; this._hist = null; this._fc = {}; this._range = 24; this._lastState = undefined;
    document.addEventListener('keydown', this._key);
    this._render(true);
    this._loadExtra();
  }
  close() {
    const w = this.shadowRoot.querySelector<HTMLElement>('.wrap');
    document.removeEventListener('keydown', this._key);
    (this._subs || []).forEach((p) => p.then((u) => { if (typeof u === 'function') u(); }));
    this._subs = null;
    if (w) { w.classList.remove('in'); setTimeout(() => { if (!this._id) this.shadowRoot.innerHTML = ''; }, 260); }
    this._id = null;
  }
  set hass(h) {
    const old = this._hass; this._hass = h;
    if (!this._id || this._drag) return;
    if (!old || old.states[this._id] !== h.states[this._id]) this._render(false);
  }
  get st() { return this._hass && this._hass.states[this._id]; }
  async _loadExtra() {
    const st = this.st; if (!st) return;
    const d = domainOf(this._id);
    if (d === 'sensor' || d === 'binary_sensor' || d === 'climate') {
      try { this._hist = await fetchHistory(this._hass, this._id, this._range); this._render(false); } catch (e) { /* ignore */ }
    }
    if (d === 'weather' && this._hass.connection) {
      this._subs = ['hourly', 'daily'].map((type) => this._hass.connection
        .subscribeMessage((ev) => { this._fc[type] = ev.forecast; this._render(false); }, { type: 'weather/subscribe_forecast', forecast_type: type, entity_id: this._id })
        .catch(() => null));
    }
  }
  call(domain, service, data = {}) { return this._hass.callService(domain, service, { entity_id: this._id, ...data }); }

  css() {
    return `.wrap{position:fixed;inset:0;z-index:1000;display:flex;align-items:flex-end;justify-content:center;opacity:0;transition:opacity .25s}
    .wrap.in{opacity:1}
    .bd{position:absolute;inset:0;background:rgba(0,0,0,.35);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
    .sheet{position:relative;width:100%;max-width:460px;max-height:92vh;overflow-y:auto;border-radius:32px 32px 0 0;padding:14px 20px calc(24px + env(safe-area-inset-bottom));
      transform:translateY(40px);transition:transform .28s cubic-bezier(.2,.8,.2,1);--_glass:var(--gc-popup,var(--gc-glass,rgba(30,36,52,.6)))}
    .wrap.in .sheet{transform:none}
    .sheet.card{background:var(--gc-popup-background,color-mix(in srgb,var(--primary-background-color,#0c1322) 55%,transparent))}
    @media (min-width:700px){.wrap{align-items:center}.sheet{border-radius:32px;padding-bottom:24px}}
    .grab{width:40px;height:5px;border-radius:3px;background:var(--_muted);opacity:.5;margin:0 auto 12px}
    .top{display:flex;align-items:center;gap:12px;margin-bottom:18px}.top .t{flex:1;min-width:0}
    .top h2{margin:0;font-size:19px;font-weight:700;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .x{background:var(--_chip);border:0;color:var(--_text);width:40px;height:40px;border-radius:50%;cursor:pointer;display:flex;align-items:center;justify-content:center}
    .main{display:flex;gap:18px;align-items:stretch;justify-content:center;margin:6px 0 18px}
    .side{display:flex;flex-direction:column;gap:12px;justify-content:center}
    .vs{position:relative;width:112px;height:290px;border-radius:34px;background:var(--_chip);overflow:hidden;cursor:pointer;touch-action:none;border:1px solid var(--_stroke)}
    .vs .vf{position:absolute;left:0;right:0;bottom:0;height:var(--v);background:var(--_fillc,var(--_on));transition:height .12s}
    .vs .vl{position:absolute;left:0;right:0;top:18px;text-align:center;font-weight:800;font-size:20px;mix-blend-mode:normal}
    .vs ha-icon{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);--mdc-icon-size:26px;color:var(--_onT)}
    .hs{position:relative;height:46px;border-radius:23px;background:var(--_chip);overflow:hidden;cursor:pointer;touch-action:none;border:1px solid var(--_stroke)}
    .hs .vf{position:absolute;left:0;top:0;bottom:0;width:var(--v);background:var(--_fillc,var(--_text));opacity:.9}
    .hs .vl{position:absolute;inset:0;display:flex;align-items:center;justify-content:space-between;padding:0 16px;font-size:13px;font-weight:700;mix-blend-mode:difference;color:#fff}
    .hs.ct{background:linear-gradient(90deg,#ffb46b,#fff3e0,#cfe3ff)}.hs.ct .vf{background:none;border-right:4px solid #1b2233}
    .sec{margin-top:16px}.sec h3{margin:0 0 8px;font-size:13px;font-weight:600;color:var(--_muted)}
    .chips{display:flex;flex-wrap:wrap;gap:8px}
    .chip{display:flex;align-items:center;gap:6px;padding:10px 14px;border-radius:999px;background:var(--_chip);border:1px solid var(--_stroke);color:var(--_text);font:inherit;font-size:13px;font-weight:600;cursor:pointer;min-height:44px}
    .chip ha-icon{--mdc-icon-size:18px}.chip.on{background:var(--_on);color:var(--_onT);border-color:transparent}
    .sw{width:44px;height:44px;border-radius:50%;border:2px solid var(--_stroke);cursor:pointer}
    .big{font-size:64px;font-weight:800;letter-spacing:-2px;line-height:1;text-align:center}
    .bigrow{display:flex;align-items:center;justify-content:center;gap:22px;margin:10px 0 6px}
    .bigrow .rb{width:60px;height:60px}.bigrow .rb ha-icon{--mdc-icon-size:26px}
    .center{text-align:center}.sub{font-size:14px;margin-top:6px}
    .orb{width:150px;height:150px;border-radius:50%;margin:10px auto 8px;display:flex;align-items:center;justify-content:center;cursor:pointer;border:1px solid var(--_stroke);
      background:var(--_chip);color:var(--_text);transition:background .3s,transform .15s;font:inherit}
.orb{transition:background .4s,color .4s,box-shadow .4s,transform .15s}.orb.on{box-shadow:0 0 40px -10px var(--_on)}
    .orb:active{transform:scale(.96)}.orb ha-icon{--mdc-icon-size:54px}.orb.on{background:var(--_on);color:var(--_onT)}.orb.ok{background:var(--_ok);color:var(--_okI)}.orb.heat{background:var(--_heat);color:var(--_heatI)}
    .art{width:220px;height:220px;border-radius:28px;margin:4px auto 16px;background:conic-gradient(from 40deg,#6b4c8a,#d58a5a,#3a5f8a,#6b4c8a);background-size:cover;background-position:center;box-shadow:0 18px 40px rgba(0,0,0,.35)}
    .ctl{display:flex;justify-content:center;gap:14px;margin:14px 0}.ctl .rb{width:58px;height:58px}.ctl .rb.main{width:70px;height:70px;background:var(--_accent);color:var(--_accentT);border-color:transparent}
    .graph{width:100%;height:140px;display:block}
    .stats{display:flex;justify-content:space-between;margin-top:10px;font-size:13px}.stats b{display:block;font-size:16px}
    .tl{display:flex;height:26px;border-radius:8px;overflow:hidden;background:var(--_chip)}.tl div{height:100%}
    .rows{display:flex;flex-direction:column;gap:2px}.row{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--_stroke);font-size:14px}
    .row:last-child{border:0}.row span:last-child{font-weight:600;text-align:right}
    .day{display:grid;grid-template-columns:56px 32px 38px 1fr 38px;align-items:center;gap:8px;padding:8px 0;font-size:14px;font-weight:600}
    .day .rng{height:6px;border-radius:3px;background:var(--_chip);position:relative}.day .rng div{position:absolute;top:0;bottom:0;border-radius:3px;background:linear-gradient(90deg,var(--_coolI),var(--_heatI))}
    .foot{display:flex;justify-content:space-between;align-items:center;margin-top:20px;font-size:12px}
    .link{background:none;border:0;color:var(--_accent);font:inherit;font-weight:700;cursor:pointer;padding:10px 0}`;
  }

  vslider(key, v, label, iconName) { return `<div class="vs" data-k="${key}" style="--v:${v}%" role="slider" aria-valuenow="${Math.round(v)}" aria-label="${esc(label)}" tabindex="0"><div class="vf"></div><div class="vl">${esc(label)}</div>${iconName ? icon(iconName) : ''}</div>`; }
  hslider(key, v, left, right, cls = '') { return `<div class="hs ${cls}" data-k="${key}" style="--v:${v}%" role="slider" aria-valuenow="${Math.round(v)}" tabindex="0"><div class="vf"></div><div class="vl"><span>${esc(left)}</span><span>${esc(right)}</span></div></div>`; }

  body(st) {
    const d = domainOf(this._id); const a = st.attributes; const s = st.state;
    const on = isActive(st);
    switch (d) {
      case 'light': {
        const modes = a.supported_color_modes || [];
        const dim = modes.some((m) => m !== 'onoff') || a.brightness != null;
        const br = s === 'on' ? (a.brightness != null ? Math.round(a.brightness / 2.55) : 100) : 0;
        const ct = modes.includes('color_temp');
        const col = modes.some((m) => ['hs', 'rgb', 'xy', 'rgbw', 'rgbww'].includes(m));
        const fill = a.rgb_color ? `rgb(${a.rgb_color.join(',')})` : 'var(--_on)';
        let h = `<div class="main" style="--_fillc:${fill}">${dim ? this.vslider('brightness', br, s === 'on' ? `${br} %` : 'Éteinte', 'mdi:lightbulb') : ''}
          <div class="side"><button class="orb ${on ? 'on' : ''}" data-act="toggle" aria-label="Allumer ou éteindre" style="width:${dim ? 92 : 150}px;height:${dim ? 92 : 150}px">${icon(on ? 'mdi:lightbulb-on' : 'mdi:lightbulb-outline')}</button></div></div>`;
        if (ct) {
          const mn = a.min_color_temp_kelvin || 2000; const mx = a.max_color_temp_kelvin || 6500; const k = a.color_temp_kelvin || mn;
          h += `<div class="sec"><h3>Température de blanc</h3>${this.hslider('kelvin', ((k - mn) / (mx - mn)) * 100, 'Chaud', 'Froid', 'ct')}</div>`;
        }
        if (col) h += `<div class="sec"><h3>Couleur</h3><div class="chips">${SWATCHES.map((c, i) => `<button class="sw" data-sw="${i}" aria-label="Couleur ${i + 1}" style="background:rgb(${c.join(',')})"></button>`).join('')}</div></div>`;
        return h;
      }
      case 'climate': {
        const step = a.target_temp_step || 0.5;
        const t = a.temperature;
        let h = `<div class="center"><div class="lbl m">${esc(HVAC_ACTION_FR[a.hvac_action] || STATE_FR[s] || s)} · actuellement ${num(a.current_temperature, 1)}°${a.current_humidity != null ? ` · ${num(a.current_humidity, 0)} %` : ''}</div></div>
          <div class="bigrow"><button class="rb" data-step="-${step}" aria-label="Baisser">${icon('mdi:minus')}</button><div class="big">${t != null ? num(t, 1) + '°' : '—'}</div><button class="rb" data-step="${step}" aria-label="Monter">${icon('mdi:plus')}</button></div>`;
        if (a.hvac_modes) h += `<div class="sec"><h3>Mode</h3><div class="chips">${a.hvac_modes.map((m) => `<button class="chip ${m === s ? 'on' : ''}" data-hvac="${esc(m)}">${icon((HVAC_FR[m] || [])[1] || 'mdi:thermostat')}${esc((HVAC_FR[m] || [m])[0])}</button>`).join('')}</div></div>`;
        if (a.preset_modes) h += `<div class="sec"><h3>Préréglage</h3><div class="chips">${a.preset_modes.map((m) => `<button class="chip ${m === a.preset_mode ? 'on' : ''}" data-preset="${esc(m)}">${esc(PRESET_FR[m] || m)}</button>`).join('')}</div></div>`;
        h += this.historyBlock('Température (24 h)');
        return h;
      }
      case 'cover': {
        const pos = a.current_position;
        return `<div class="main" style="--_fillc:var(--_coolI)">${pos != null ? this.vslider('position', pos, pos === 0 ? 'Fermé' : `${pos} %`, 'mdi:window-shutter-open') : ''}
          <div class="side"><button class="rb" style="width:64px;height:64px" data-svc="open_cover" aria-label="Ouvrir">${icon('mdi:arrow-up')}</button>
          <button class="rb" style="width:64px;height:64px" data-svc="stop_cover" aria-label="Stop">${icon('mdi:stop')}</button>
          <button class="rb" style="width:64px;height:64px" data-svc="close_cover" aria-label="Fermer">${icon('mdi:arrow-down')}</button></div></div>`;
      }
      case 'fan': {
        let h = `<button class="orb ${on ? `on spin${(a.percentage ?? 50) >= 67 ? ' fast' : (a.percentage ?? 50) < 34 ? ' slow' : ''}` : ''}" data-act="toggle" aria-label="Marche / arrêt">${icon('mdi:fan')}</button><div class="center sub m">${esc(stateLabel(this._hass, st))}</div>`;
        if (a.percentage != null) h += `<div class="sec"><h3>Vitesse</h3>${this.hslider('percentage', on ? a.percentage : 0, 'Vitesse', `${on ? a.percentage : 0} %`)}</div>`;
        if (a.oscillating != null) h += `<div class="sec chips"><button class="chip ${a.oscillating ? 'on' : ''}" data-osc="1">${icon('mdi:arrow-oscillating')}Oscillation</button></div>`;
        if (a.preset_modes) h += `<div class="sec"><h3>Mode</h3><div class="chips">${a.preset_modes.map((m) => `<button class="chip ${m === a.preset_mode ? 'on' : ''}" data-fpreset="${esc(m)}">${esc(PRESET_FR[m] || m)}</button>`).join('')}</div></div>`;
        return h;
      }
      case 'media_player': {
        const pic = a.entity_picture_local || a.entity_picture;
        const playing = s === 'playing';
        const vol = a.volume_level != null ? Math.round(a.volume_level * 100) : null;
        let h = `<div class="art" ${pic ? `style="background-image:url('${esc(pic)}')"` : ''}></div>
          <div class="center"><div style="font-size:22px;font-weight:800">${esc(a.media_title || (s === 'off' ? 'Éteint' : 'Rien en lecture'))}</div><div class="sub m">${esc(a.media_artist || stateLabel(this._hass, st))}</div></div>
          <div class="ctl"><button class="rb" data-svc="media_previous_track" aria-label="Précédent">${icon('mdi:skip-previous')}</button>
          <button class="rb main" data-svc="media_play_pause" aria-label="${playing ? 'Pause' : 'Lecture'}">${icon(playing ? 'mdi:pause' : 'mdi:play')}</button>
          <button class="rb" data-svc="media_next_track" aria-label="Suivant">${icon('mdi:skip-next')}</button></div>`;
        if (vol != null) h += `<div class="sec">${this.hslider('volume', vol, a.is_volume_muted ? 'Muet' : 'Volume', `${vol} %`)}</div>`;
        if (a.source_list) h += `<div class="sec"><h3>Source</h3><div class="chips">${a.source_list.map((x) => `<button class="chip ${x === a.source ? 'on' : ''}" data-src="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>`;
        h += `<div class="sec chips"><button class="chip" data-svc="${s === 'off' ? 'turn_on' : 'turn_off'}">${icon('mdi:power')}${s === 'off' ? 'Allumer' : 'Éteindre'}</button>${vol != null ? `<button class="chip ${a.is_volume_muted ? 'on' : ''}" data-mute="1">${icon('mdi:volume-off')}Muet</button>` : ''}</div>`;
        return h;
      }
      case 'lock': {
        const locked = s === 'locked';
        return `<button class="orb ${locked ? 'ok' : 'heat'}" data-act="toggle" aria-label="${locked ? 'Déverrouiller' : 'Verrouiller'}">${icon(locked ? 'mdi:lock' : 'mdi:lock-open-variant')}</button>
          <div class="center"><div style="font-size:24px;font-weight:800">${esc(stateLabel(this._hass, st))}</div><div class="sub m">Appuyer pour ${locked ? 'déverrouiller' : 'verrouiller'}</div></div>`;
      }
      case 'vacuum':
        return `<button class="orb ${on ? 'on' : ''}" data-act="toggle">${icon('mdi:robot-vacuum')}</button><div class="center sub m">${esc(stateLabel(this._hass, st))}${a.battery_level != null ? ` · batterie ${a.battery_level} %` : ''}</div>
          <div class="ctl"><button class="rb" data-svc="start" aria-label="Démarrer">${icon('mdi:play')}</button><button class="rb" data-svc="pause" aria-label="Pause">${icon('mdi:pause')}</button><button class="rb" data-svc="return_to_base" aria-label="Retour à la base">${icon('mdi:home-import-outline')}</button></div>`;
      case 'scene': case 'script': case 'button': case 'input_button':
        return `<button class="orb" data-act="toggle" aria-label="Lancer">${icon(defaultIcon(st))}</button><div class="center sub m">Appuyer pour lancer</div>`;
      case 'sensor': {
        const numeric = !Number.isNaN(Number(s));
        return `<div class="center"><div class="big" style="font-size:52px">${esc(stateLabel(this._hass, st))}</div></div>${numeric ? this.historyBlock() : ''}`;
      }
      case 'binary_sensor': return `<div class="center"><div class="big" style="font-size:44px">${esc(stateLabel(this._hass, st))}</div></div>${this.timelineBlock(st)}`;
      case 'weather': return this.weatherBlock(st);
      case 'person': case 'device_tracker':
        return `<div class="orb ${s === 'home' ? 'ok' : ''}" style="cursor:default">${icon(s === 'home' ? 'mdi:home-account' : 'mdi:account-arrow-right')}</div><div class="center" style="font-size:22px;font-weight:800">${esc(stateLabel(this._hass, st))}</div>`;
      case 'switch': case 'input_boolean': case 'automation':
        return `<button class="orb ${on ? 'on' : ''}" data-act="toggle" aria-label="Allumer ou éteindre">${icon(defaultIcon(st))}</button><div class="center" style="font-size:22px;font-weight:800">${esc(stateLabel(this._hass, st))}</div>`;
      default:
        return `<div class="center"><div class="big" style="font-size:40px">${esc(stateLabel(this._hass, st))}</div></div>
          <div class="sec rows">${Object.entries(a).filter(([k]) => !['friendly_name', 'icon', 'entity_picture'].includes(k)).slice(0, 12).map(([k, v]) => `<div class="row"><span class="m">${esc(k)}</span><span>${esc(typeof v === 'object' ? JSON.stringify(v) : v)}</span></div>`).join('')}</div>`;
    }
  }
  historyBlock(title?: string) {
    const ranges = [[6, '6 h'], [24, '24 h'], [168, '7 j']];
    const pts = this._hist ? bucket(this._hist, this._range, 48).filter((v) => v != null) : [];
    let g = '<div class="center m lbl" style="padding:40px 0">Chargement de l\'historique…</div>';
    if (pts.length > 1) {
      const lo = Math.min(...pts); const hi = Math.max(...pts); const sp = hi - lo || 1;
      const xy = pts.map((v, i) => [(i / (pts.length - 1)) * 300, 110 - ((v - lo) / sp) * 95]);
      const line = xy.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
      const avg = pts.reduce((x, y) => x + y, 0) / pts.length;
      const unit = (this.st.attributes.unit_of_measurement || (domainOf(this._id) === 'climate' ? '°' : '')).replace('°C', '°');
      g = `<svg class="graph" viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--_accent)" stop-opacity=".45"/><stop offset="1" stop-color="var(--_accent)" stop-opacity="0"/></linearGradient></defs>
        <path d="${line} L300 120 L0 120Z" fill="url(#ga)"/><path d="${line}" fill="none" stroke="var(--_accent)" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>
        <div class="stats"><div><span class="m">Min</span><b>${num(lo, 1)} ${esc(unit)}</b></div><div><span class="m">Moyenne</span><b>${num(avg, 1)} ${esc(unit)}</b></div><div style="text-align:right"><span class="m">Max</span><b>${num(hi, 1)} ${esc(unit)}</b></div></div>`;
    }
    return `<div class="sec"><h3>${esc(title || 'Historique')}</h3><div class="chips" style="margin-bottom:10px">${ranges.map(([h, l]) => `<button class="chip ${h === this._range ? 'on' : ''}" data-range="${h}">${l}</button>`).join('')}</div>${g}</div>`;
  }
  timelineBlock(st) {
    if (!this._hist || !this._hist.length) return '<div class="sec center m lbl">Chargement de l\'historique…</div>';
    const end = Date.now(); const start = end - this._range * 3600e3;
    const segs = this._hist.map((p, i) => {
      const a = Math.max(p.t, start); const b = i + 1 < this._hist.length ? this._hist[i + 1].t : end;
      return `<div style="width:${(Math.max(0, b - a) / (end - start)) * 100}%;background:${p.s === 'on' ? 'var(--_heatI)' : 'transparent'}"></div>`;
    }).join('');
    const n = this._hist.filter((p) => p.s === 'on').length;
    return `<div class="sec"><h3>Dernières 24 h · ${n} déclenchement${n > 1 ? 's' : ''}</h3><div class="tl">${segs}</div>
      <div class="stats m"><span>il y a 24 h</span><span>maintenant</span></div></div>`;
  }
  weatherBlock(st) {
    const a = st.attributes; const daily = this._fc.daily || []; const hourly = (this._fc.hourly || []).slice(0, 12);
    const lo = Math.min(...daily.map((f) => f.templow)); const hi = Math.max(...daily.map((f) => f.temperature)); const sp = hi - lo || 1;
    return `<div class="center"><ha-icon icon="${WEATHER_ICON[st.state] || 'mdi:weather-partly-cloudy'}" style="--mdc-icon-size:56px"></ha-icon>
        <div class="big">${num(a.temperature, 0)}°</div><div class="sub m">${esc(WEATHER_FR[st.state] || st.state)}${a.humidity != null ? ` · humidité ${num(a.humidity, 0)} %` : ''}${a.wind_speed != null ? ` · vent ${num(a.wind_speed, 0)} ${esc(a.wind_speed_unit || 'km/h')}` : ''}</div></div>
      ${hourly.length ? `<div class="sec"><h3>Prochaines heures</h3><div class="chips" style="flex-wrap:nowrap;overflow-x:auto">${hourly.map((f) => `<div class="chip" style="flex-direction:column;border-radius:20px;min-width:58px">${new Date(f.datetime).getHours()}h${icon(WEATHER_ICON[f.condition] || 'mdi:weather-partly-cloudy')}${num(f.temperature, 0)}°</div>`).join('')}</div></div>` : ''}
      ${daily.length ? `<div class="sec"><h3>Prochains jours</h3>${daily.slice(0, 7).map((f, i) => `<div class="day"><span>${i === 0 ? 'Auj.' : new Date(f.datetime).toLocaleDateString('fr-FR', { weekday: 'short' })}</span>${icon(WEATHER_ICON[f.condition] || 'mdi:weather-partly-cloudy')}<span class="m">${num(f.templow, 0)}°</span><div class="rng"><div style="left:${((f.templow - lo) / sp) * 100}%;right:${100 - ((f.temperature - lo) / sp) * 100}%"></div></div><span>${num(f.temperature, 0)}°</span></div>`).join('')}</div>` : ''}`;
  }

  _render(first) {
    const st = this.st;
    if (!this._id) return;
    const prev = this._lastState; this._lastState = st && st.state;
    this._orbChg = !first && st && prev !== undefined && prev !== st.state ? (isActive(st) || st.state === 'locked' ? 'chg-on' : 'chg-off') : '';
    const name = st ? st.attributes.friendly_name || this._id : this._id;
    const scroll = this.shadowRoot.querySelector<HTMLElement>('.sheet') ? this.shadowRoot.querySelector<HTMLElement>('.sheet').scrollTop : 0;
    this.shadowRoot.innerHTML = `<style>${BASE_CSS}${this.css()}</style>
      <div class="wrap ${first ? '' : 'in'}"><div class="bd"></div>
      <div class="sheet card" role="dialog" aria-modal="true" aria-label="${esc(name)}"><div class="grab"></div>
        <div class="top"><div class="ic ${st && isActive(st) && domainOf(this._id) === 'light' ? 'on' : ''}">${entIcon(st, undefined, 22, 'pop')}</div>
          <div class="t"><div class="lbl m">${esc(DOMAIN_FR[domainOf(this._id)] || '')}</div><h2>${esc(name)}</h2></div>
          <button class="x" aria-label="Fermer">${icon('mdi:close')}</button></div>
        ${st ? this.body(st) : '<div class="center m">Entité introuvable</div>'}
        <div class="foot"><span class="m">${st ? 'Modifié ' + esc(since(st.last_changed)) : ''}</span><button class="link" data-native="1">Plus d'options</button></div>
      </div></div>`;
    const sheet = this.shadowRoot.querySelector<HTMLElement>('.sheet');
    sheet.scrollTop = scroll;
    if (first) requestAnimationFrame(() => requestAnimationFrame(() => this.shadowRoot.querySelector<HTMLElement>('.wrap').classList.add('in')));
    if (this._orbChg) R2(this.shadowRoot).forEach((o) => o.classList.add(this._orbChg));
    this.shadowRoot.querySelectorAll<HTMLElement>('.spin,.moving').forEach((el) => el.style.setProperty('--ph', `-${Math.round(performance.now())}ms`));
    this.shadowRoot.querySelectorAll<HTMLElement>('[data-tf]').forEach((el) => requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transform = el.dataset.tf; })));
    this.bind();
  }

  bind() {
    const R = this.shadowRoot; const st = this.st; const d = domainOf(this._id);
    R.querySelector<HTMLElement>('.bd').addEventListener('click', () => this.close());
    R.querySelector<HTMLElement>('.x').addEventListener('click', () => this.close());
    R.querySelector<HTMLElement>('[data-native]').addEventListener('click', () => { const id = this._id; const n = this._node; this.close(); fire(n || document.body, 'hass-more-info', { entityId: id, native: true }); });
    if (!st) return;
    const a = st.attributes;
    R.querySelectorAll<HTMLElement>('[data-act="toggle"]').forEach((b) => b.addEventListener('click', () => toggleEntity(this._hass, this._id)));
    R.querySelectorAll<HTMLElement>('[data-svc]').forEach((b) => b.addEventListener('click', () => this.call(d, b.dataset.svc)));
    R.querySelectorAll<HTMLElement>('[data-step]').forEach((b) => b.addEventListener('click', () => {
      const t = Math.round((Number(this.st.attributes.temperature) + Number(b.dataset.step)) * 10) / 10;
      this.call('climate', 'set_temperature', { temperature: t });
    }));
    R.querySelectorAll<HTMLElement>('[data-hvac]').forEach((b) => b.addEventListener('click', () => this.call('climate', 'set_hvac_mode', { hvac_mode: b.dataset.hvac })));
    R.querySelectorAll<HTMLElement>('[data-preset]').forEach((b) => b.addEventListener('click', () => this.call('climate', 'set_preset_mode', { preset_mode: b.dataset.preset })));
    R.querySelectorAll<HTMLElement>('[data-fpreset]').forEach((b) => b.addEventListener('click', () => this.call('fan', 'set_preset_mode', { preset_mode: b.dataset.fpreset })));
    R.querySelectorAll<HTMLElement>('[data-osc]').forEach((b) => b.addEventListener('click', () => this.call('fan', 'oscillate', { oscillating: !a.oscillating })));
    R.querySelectorAll<HTMLElement>('[data-src]').forEach((b) => b.addEventListener('click', () => this.call('media_player', 'select_source', { source: b.dataset.src })));
    R.querySelectorAll<HTMLElement>('[data-mute]').forEach((b) => b.addEventListener('click', () => this.call('media_player', 'volume_mute', { is_volume_muted: !a.is_volume_muted })));
    R.querySelectorAll<HTMLElement>('[data-sw]').forEach((b) => b.addEventListener('click', () => this.call('light', 'turn_on', { rgb_color: SWATCHES[Number(b.dataset.sw)] })));
    R.querySelectorAll<HTMLElement>('[data-range]').forEach((b) => b.addEventListener('click', async () => {
      this._range = Number(b.dataset.range); this._hist = null; this._render(false);
      try { this._hist = await fetchHistory(this._hass, this._id, this._range); this._render(false); } catch (e) { /* ignore */ }
    }));
    const commit = (k, v) => {
      if (k === 'brightness') return v <= 0 ? this.call('light', 'turn_off') : this.call('light', 'turn_on', { brightness_pct: Math.round(v) });
      if (k === 'kelvin') { const mn = a.min_color_temp_kelvin || 2000; const mx = a.max_color_temp_kelvin || 6500; return this.call('light', 'turn_on', { color_temp_kelvin: Math.round(mn + (v / 100) * (mx - mn)) }); }
      if (k === 'position') return this.call('cover', 'set_cover_position', { position: Math.round(v) });
      if (k === 'volume') return this.call('media_player', 'volume_set', { volume_level: Math.round(v) / 100 });
      if (k === 'percentage') return this.call('fan', 'set_percentage', { percentage: Math.round(v) });
      return null;
    };
    const label = (k, v) => (k === 'brightness' ? (v <= 0 ? 'Éteinte' : `${Math.round(v)} %`) : k === 'position' ? (v <= 0 ? 'Fermé' : `${Math.round(v)} %`) : null);
    R.querySelectorAll<HTMLElement>('.vs,.hs').forEach((el) => {
      const vert = el.classList.contains('vs');
      const k = el.dataset.k;
      const at = (e) => {
        const r = el.getBoundingClientRect();
        const f = vert ? (r.bottom - e.clientY) / r.height : (e.clientX - r.left) / r.width;
        return Math.max(0, Math.min(100, f * 100));
      };
      const show = (v) => {
        el.style.setProperty('--v', `${v}%`);
        const l = label(k, v); const vl = el.querySelector<HTMLElement>('.vl');
        if (l && vert) vl.textContent = l; else if (!vert && (k === 'volume' || k === 'percentage')) vl.lastElementChild.textContent = `${Math.round(v)} %`;
      };
      let cur = null;
      el.addEventListener('pointerdown', (e) => { this._drag = true; el.setPointerCapture(e.pointerId); cur = at(e); show(cur); });
      el.addEventListener('pointermove', (e) => { if (cur == null) return; cur = at(e); show(cur); });
      const end = () => { if (cur == null) return; const v = cur; cur = null; this._drag = false; commit(k, v); };
      el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
      el.addEventListener('keydown', (e) => {
        const now = parseFloat(el.style.getPropertyValue('--v')) || 0;
        const delta = { ArrowUp: 5, ArrowRight: 5, ArrowDown: -5, ArrowLeft: -5 }[e.key];
        if (delta) { e.preventDefault(); const v = Math.max(0, Math.min(100, now + delta)); show(v); commit(k, v); }
      });
    });
  }
}
customElements.get('glass-popup') || customElements.define('glass-popup', GlassPopup);
export let POPUP = null;
export const openPopup = (hass, entityId, node) => {
  if (!POPUP) { POPUP = document.createElement('glass-popup'); document.body.appendChild(POPUP); }
  POPUP.open(hass, entityId, node);
};

