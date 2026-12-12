/*!
 * Glass Cards for Home Assistant
 * Bibliothèque de cards "glass" élégantes et minimalistes.
 * Un seul fichier, sans dépendance. Thèmes : Glass Midnight, Glass Frost, Glass Pastel.
 * Fichier généré par scripts/build-cards.mjs depuis src/ : ne pas modifier à la main.
 */
(() => {
  const VERSION = '0.1.0'; // x-release-please-version

  /* ------------------------------------------------------------------ */
  /* Police                                                              */
  /* ------------------------------------------------------------------ */
  if (!document.getElementById('glass-cards-font')) {
    const link = document.createElement('link');
    link.id = 'glass-cards-font';
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap';
    document.head.appendChild(link);
  }

  /* ------------------------------------------------------------------ */
  /* Outils                                                              */
  /* ------------------------------------------------------------------ */
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const domainOf = (id) => String(id || '').split('.')[0];
  const fire = (node, type, detail) => node.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
  const num = (v, d = 0) => {
    const n = Number(v);
    return Number.isFinite(n) ? n.toLocaleString('fr-FR', { maximumFractionDigits: d, minimumFractionDigits: 0 }) : v;
  };
  const icon = (name, cls = '') => `<ha-icon class="${cls}" icon="${esc(name)}"></ha-icon>`;

  /* Icône de volet dessinée : le tablier descend réellement selon la position (0 = fermé, 100 = ouvert) */
  const SHUT_PREV = {};
  const shutterIcon = (id, pos, size = 22) => {
    id = `${id}:${size}:${shutterIcon.ctx || ''}`;
    const ty = -Math.round((Math.max(0, Math.min(100, pos)) / 100) * 15 * 10) / 10;
    const from = SHUT_PREV[id] ?? ty; SHUT_PREV[id] = ty;
    const slats = Array.from({ length: 6 }, (_, i) => `<line x1="5" x2="19" y1="${6.2 + i * 2.5}" y2="${6.2 + i * 2.5}"/>`).join('');
    return `<svg class="shut" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
      <rect x="3.5" y="3" width="17" height="18" rx="2"/><line x1="3.5" y1="5" x2="20.5" y2="5"/>
      <svg x="4.5" y="5" width="15" height="15" viewBox="4.5 5 15 15" overflow="hidden"><g class="slats" style="transform:translateY(${from}px)" data-tf="translateY(${ty}px)">
        <rect x="4.5" y="5" width="15" height="15" fill="currentColor" fill-opacity=".22" stroke="none"/>${slats}</g></svg></svg>`;
  };
  const isShutter = (st, cfgIcon) => !cfgIcon && st && domainOf(st.entity_id) === 'cover' && !['garage', 'gate', 'door'].includes(st.attributes.device_class);
  const coverPos = (st) => (st.attributes.current_position != null ? st.attributes.current_position : ['open', 'opening'].includes(st.state) ? 100 : 0);
  const entIcon = (st, cfgIcon, size, ctx) => { shutterIcon.ctx = ctx; return (isShutter(st, cfgIcon) ? shutterIcon(st.entity_id, coverPos(st), size) : icon(cfgIcon || defaultIcon(st))); };

  const navigate = (path, replace = false) => {
    if (!path) return;
    if (window.__glassDemo) { window.__glassDemo.navigate(path); return; }
    if (replace) history.replaceState(null, '', path); else history.pushState(null, '', path);
    fire(window, 'location-changed', { replace });
  };

  const ACTIVE = new Set(['on', 'open', 'opening', 'unlocked', 'playing', 'home', 'heat', 'cool', 'heat_cool', 'auto', 'dry', 'fan_only', 'cleaning', 'jammed']);
  const isActive = (st) => !!st && ACTIVE.has(st.state);

  const STATE_FR = {
    on: 'Allumé', off: 'Éteint', locked: 'Verrouillée', unlocked: 'Déverrouillée', locking: 'Verrouillage…',
    unlocking: 'Déverrouillage…', jammed: 'Bloquée', open: 'Ouvert', closed: 'Fermé', opening: 'Ouverture…',
    closing: 'Fermeture…', playing: 'En lecture', paused: 'En pause', idle: 'Inactif', standby: 'En veille',
    buffering: 'Chargement…', home: 'À la maison', not_home: 'Absent', unavailable: 'Indisponible', unknown: 'Inconnu',
    heat: 'Chauffage', cool: 'Climatisation', heat_cool: 'Auto', auto: 'Auto', dry: 'Déshumidification',
    fan_only: 'Ventilation', cleaning: 'Nettoyage', docked: 'À la base', returning: 'Retour à la base',
    above_horizon: 'Jour', below_horizon: 'Nuit',
  };
  const BIN_FR = {
    door: ['Ouverte', 'Fermée'], garage_door: ['Ouverte', 'Fermée'], window: ['Ouverte', 'Fermée'], opening: ['Ouvert', 'Fermé'],
    motion: ['Mouvement', 'Calme'], occupancy: ['Occupé', 'Libre'], presence: ['Présent', 'Absent'],
    moisture: ['Fuite', 'Sec'], smoke: ['Fumée !', 'OK'], connectivity: ['Connecté', 'Déconnecté'],
    battery: ['Faible', 'OK'], lock: ['Déverrouillé', 'Verrouillé'], plug: ['Branché', 'Débranché'],
  };
  const HVAC_ACTION_FR = { heating: 'Chauffe', cooling: 'Refroidit', idle: 'En attente', off: 'Éteint', drying: 'Sèche', fan: 'Ventile' };
  const WEATHER_FR = {
    'clear-night': 'Nuit claire', cloudy: 'Nuageux', exceptional: 'Exceptionnel', fog: 'Brouillard', hail: 'Grêle',
    lightning: 'Orageux', 'lightning-rainy': 'Orages et pluie', partlycloudy: 'Partiellement nuageux', pouring: 'Averses',
    rainy: 'Pluvieux', snowy: 'Neigeux', 'snowy-rainy': 'Neige et pluie', sunny: 'Ensoleillé', windy: 'Venteux', 'windy-variant': 'Venteux et nuageux',
  };
  const WEATHER_ICON = {
    'clear-night': 'mdi:weather-night', cloudy: 'mdi:weather-cloudy', exceptional: 'mdi:alert-circle-outline', fog: 'mdi:weather-fog',
    hail: 'mdi:weather-hail', lightning: 'mdi:weather-lightning', 'lightning-rainy': 'mdi:weather-lightning-rainy',
    partlycloudy: 'mdi:weather-partly-cloudy', pouring: 'mdi:weather-pouring', rainy: 'mdi:weather-rainy', snowy: 'mdi:weather-snowy',
    'snowy-rainy': 'mdi:weather-snowy-rainy', sunny: 'mdi:weather-sunny', windy: 'mdi:weather-windy', 'windy-variant': 'mdi:weather-windy-variant',
  };

  const stateLabel = (hass, st) => {
    if (!st) return 'Introuvable';
    const d = domainOf(st.entity_id);
    const s = st.state;
    const unit = st.attributes.unit_of_measurement;
    if (d === 'light') return s === 'on' ? (st.attributes.brightness != null ? `${Math.round(st.attributes.brightness / 2.55)} %` : 'Allumée') : s === 'off' ? 'Éteinte' : (STATE_FR[s] || s);
    if (d === 'binary_sensor') {
      const pair = BIN_FR[st.attributes.device_class];
      if (pair && (s === 'on' || s === 'off')) return s === 'on' ? pair[0] : pair[1];
      return s === 'on' ? 'Actif' : s === 'off' ? 'Inactif' : (STATE_FR[s] || s);
    }
    if (d === 'cover' && st.attributes.current_position != null && s === 'open') {
      const p = st.attributes.current_position;
      return p >= 100 ? 'Ouvert' : `Ouvert ${p} %`;
    }
    if (d === 'climate') return st.attributes.temperature != null ? `${num(st.attributes.temperature, 1)}°` : (STATE_FR[s] || s);
    if (d === 'person' || d === 'device_tracker') return s === 'home' ? 'À la maison' : s === 'not_home' ? 'Absent' : s;
    if (unit !== undefined && !Number.isNaN(Number(s))) {
      const dec = Math.abs(Number(s)) >= 100 ? 0 : 1;
      return `${num(s, dec)}${unit === '%' ? ' %' : unit === '°C' || unit === '°F' ? '°' : ' ' + unit}`;
    }
    if (STATE_FR[s]) return STATE_FR[s];
    if (hass && hass.formatEntityState) { try { return hass.formatEntityState(st); } catch (e) { /* ignore */ } }
    return s;
  };

  const defaultIcon = (st) => {
    if (!st) return 'mdi:help-circle-outline';
    if (st.attributes.icon) return st.attributes.icon;
    const d = domainOf(st.entity_id);
    const on = isActive(st);
    const dc = st.attributes.device_class;
    switch (d) {
      case 'light': return on ? 'mdi:lightbulb' : 'mdi:lightbulb-outline';
      case 'switch': return dc === 'outlet' ? 'mdi:power-socket-eu' : on ? 'mdi:toggle-switch' : 'mdi:toggle-switch-off-outline';
      case 'input_boolean': return on ? 'mdi:toggle-switch' : 'mdi:toggle-switch-off-outline';
      case 'fan': return 'mdi:fan';
      case 'lock': return st.state === 'locked' ? 'mdi:lock' : 'mdi:lock-open-variant';
      case 'cover': return dc === 'garage' ? (on ? 'mdi:garage-open' : 'mdi:garage') : dc === 'curtain' ? (on ? 'mdi:curtains' : 'mdi:curtains-closed') : (on ? 'mdi:window-shutter-open' : 'mdi:window-shutter');
      case 'climate': return 'mdi:thermostat';
      case 'media_player': return dc === 'tv' ? 'mdi:television' : 'mdi:speaker';
      case 'person': return 'mdi:account';
      case 'scene': return 'mdi:palette-outline';
      case 'script': return 'mdi:play-circle-outline';
      case 'vacuum': return 'mdi:robot-vacuum';
      case 'weather': return WEATHER_ICON[st.state] || 'mdi:weather-partly-cloudy';
      case 'button': case 'input_button': return 'mdi:gesture-tap-button';
      case 'sensor':
        return {
          temperature: 'mdi:thermometer', humidity: 'mdi:water-percent', power: 'mdi:flash', energy: 'mdi:lightning-bolt',
          battery: 'mdi:battery', illuminance: 'mdi:brightness-5', co2: 'mdi:molecule-co2', carbon_dioxide: 'mdi:molecule-co2',
          pm25: 'mdi:blur', pressure: 'mdi:gauge', voltage: 'mdi:sine-wave', current: 'mdi:current-ac',
        }[dc] || 'mdi:eye-outline';
      case 'binary_sensor':
        return {
          door: on ? 'mdi:door-open' : 'mdi:door-closed', garage_door: on ? 'mdi:garage-open' : 'mdi:garage',
          window: on ? 'mdi:window-open-variant' : 'mdi:window-closed-variant', motion: on ? 'mdi:motion-sensor' : 'mdi:motion-sensor-off',
          occupancy: on ? 'mdi:home-account' : 'mdi:home-outline', presence: on ? 'mdi:home-account' : 'mdi:home-outline',
          moisture: on ? 'mdi:water-alert' : 'mdi:water-off', smoke: on ? 'mdi:smoke-detector-alert' : 'mdi:smoke-detector',
        }[dc] || (on ? 'mdi:checkbox-marked-circle' : 'mdi:checkbox-blank-circle-outline');
      default: return 'mdi:circle-outline';
    }
  };

  const DOMAIN_FR = {
    light: 'Lumière', switch: 'Appareil', fan: 'Ventilateur', lock: 'Serrure', cover: 'Volet', climate: 'Thermostat',
    media_player: 'Média', sensor: 'Capteur', binary_sensor: 'Capteur', person: 'Personne', vacuum: 'Aspirateur',
    input_boolean: 'Interrupteur', scene: 'Scène', script: 'Script',
  };

  const toggleEntity = (hass, id) => {
    const d = domainOf(id);
    const st = hass.states[id];
    if (d === 'lock') return hass.callService('lock', st && st.state === 'locked' ? 'unlock' : 'lock', { entity_id: id });
    if (d === 'cover') return hass.callService('cover', 'toggle', { entity_id: id });
    if (d === 'scene' || d === 'script') return hass.callService(d, 'turn_on', { entity_id: id });
    if (d === 'button' || d === 'input_button') return hass.callService(d, 'press', { entity_id: id });
    if (d === 'media_player') return hass.callService('media_player', 'media_play_pause', { entity_id: id });
    if (d === 'vacuum') return hass.callService('vacuum', st && st.state === 'cleaning' ? 'return_to_base' : 'start', { entity_id: id });
    return hass.callService('homeassistant', 'toggle', { entity_id: id });
  };

  const TOGGLEABLE = new Set(['light', 'switch', 'fan', 'input_boolean', 'lock', 'cover', 'scene', 'script', 'button', 'input_button', 'media_player', 'vacuum', 'automation']);

  const runAction = (node, hass, action, entityId) => {
    const a = action || { action: TOGGLEABLE.has(domainOf(entityId)) ? 'toggle' : 'more-info' };
    switch (a.action) {
      case 'toggle': if (entityId) toggleEntity(hass, a.entity || entityId); break;
      case 'more-info': {
        const id = a.entity || entityId;
        if (!id) break;
        if (a.native || (window.GlassCards && window.GlassCards.nativeMoreInfo)) fire(node, 'hass-more-info', { entityId: id });
        else openPopup(hass, id, node);
        break;
      }
      case 'native-more-info': if (a.entity || entityId) fire(node, 'hass-more-info', { entityId: a.entity || entityId }); break;
      case 'navigate': navigate(a.navigation_path); break;
      case 'url': if (a.url_path) window.open(a.url_path, '_blank', 'noopener'); break;
      case 'call-service':
      case 'perform-action': {
        const svc = a.perform_action || a.service;
        if (!svc) break;
        const [d, s] = svc.split('.');
        hass.callService(d, s, { ...(a.target || {}), ...(a.data || a.service_data || {}) });
        break;
      }
      default: break;
    }
  };

  /* Clic court / appui long / clavier */
  const bindPress = (el, onTap, onHold) => {
    let timer = null;
    let held = false;
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      held = false;
      el._slid = false;
      clearTimeout(timer);
      timer = setTimeout(() => { held = true; if (onHold) onHold(); }, 500);
    });
    el._cancelHold = () => clearTimeout(timer);
    el.addEventListener('pointerup', (e) => {
      clearTimeout(timer);
      if (!held && !el._slid && onTap) onTap(e);
    });
    ['pointerleave', 'pointercancel'].forEach((t) => el.addEventListener(t, () => clearTimeout(timer)));
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (onTap) onTap(e); }
    });
  };
  const stop = (el) => ['pointerdown', 'pointerup', 'click'].forEach((t) => el.addEventListener(t, (e) => e.stopPropagation()));

  /* ------------------------------------------------------------------ */
  /* Styles communs                                                      */
  /* ------------------------------------------------------------------ */
  const BASE_CSS = `
  :host{display:block;
    --_glass:var(--gc-glass,rgba(255,255,255,.07));--_stroke:var(--gc-stroke,rgba(255,255,255,.14));
    --_hl:var(--gc-highlight,rgba(255,255,255,.18));--_shadow:var(--gc-shadow,rgba(0,0,0,.35));
    --_text:var(--gc-text,#f4f6fb);--_muted:var(--gc-muted,rgba(236,240,250,.68));--_chip:var(--gc-chip,rgba(255,255,255,.12));
    --_btn:var(--gc-button,rgba(255,255,255,.10));--_btnT:var(--gc-button-text,#f4f6fb);
    --_on:var(--gc-on,#f2c46d);--_onT:var(--gc-on-text,#2a1d05);--_warm:var(--gc-warm,rgba(242,180,90,.28));
    --_ok:var(--gc-ok,rgba(70,190,130,.30));--_okI:var(--gc-ok-icon,#7be3a6);--_heat:var(--gc-heat,rgba(240,110,70,.30));
    --_heatI:var(--gc-heat-icon,#ff9c78);--_cool:var(--gc-cool,rgba(90,160,240,.30));--_coolI:var(--gc-cool-icon,#8cc4ff);
    --_accent:var(--gc-accent,#7cc4ff);--_accentT:var(--gc-accent-text,#0c1322);--_glow:var(--gc-media-glow,rgba(242,160,90,.35));
    --_blur:var(--gc-blur,24px);--_r:var(--gc-radius,28px);
    font-family:var(--gc-font,Manrope,'Segoe UI',system-ui,sans-serif);color:var(--_text)}
  *{box-sizing:border-box}
  .card{background:var(--_glass);border:1px solid var(--_stroke);backdrop-filter:blur(var(--_blur)) saturate(160%);
    -webkit-backdrop-filter:blur(var(--_blur)) saturate(160%);border-radius:var(--_r);
    box-shadow:inset 0 1px 0 var(--_hl),0 12px 32px var(--_shadow);position:relative;overflow:hidden;color:var(--_text)}
  .m{color:var(--_muted)}
  .ic{width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--_chip);color:var(--_text);flex:none;position:relative;transition:background .25s,color .25s}
  .ic ha-icon{--mdc-icon-size:22px}
  .ic.on{background:var(--_on);color:var(--_onT)}
  .ic.ok{color:var(--_okI)} .ic.heat{color:var(--_heatI)} .ic.cool{color:var(--_coolI)}
  .rb{width:var(--gc-room-button,44px);height:var(--gc-room-button,44px);border-radius:50%;display:flex;align-items:center;justify-content:center;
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
  :host(.gc-enter){animation:gc-in .55s cubic-bezier(.2,.8,.2,1) both;animation-delay:var(--gc-delay,0ms)}
  @keyframes gc-in{from{opacity:0;transform:translateY(8px)}}
  .ic.on,.rb.on{box-shadow:0 0 22px -6px var(--_on)}
  .chg-on ha-icon{animation:gc-pop .5s cubic-bezier(.2,.8,.2,1)}
  .chg-on{animation:gc-glow 1s ease-out}
  .chg-off ha-icon{animation:gc-dim .45s ease-out}
  .chg-up ha-icon{animation:gc-up .6s ease-out}.chg-down ha-icon{animation:gc-down .6s ease-out}
  .chg-lock ha-icon{animation:gc-click .45s ease-out}
  .spin ha-icon,.moving ha-icon{animation-delay:var(--ph,0ms)!important}
  .spin ha-icon{animation:gc-spin 4s linear infinite}.spin.slow ha-icon{animation-duration:6s}.spin.fast ha-icon{animation-duration:2.8s}
  .moving ha-icon{animation:gc-bob 1.6s ease-in-out infinite}
  .moving.up ha-icon{animation:gc-rise 1.1s ease-in-out infinite}.moving.down ha-icon{animation:gc-fall 1.1s ease-in-out infinite}
  @keyframes gc-pop{0%{transform:scale(.8)}60%{transform:scale(1.08)}}
  @keyframes gc-glow{0%{box-shadow:0 0 0 0 var(--_on)}100%{box-shadow:0 0 22px -6px var(--_on)}}
  @keyframes gc-dim{0%{transform:scale(1.06);opacity:.6}}
  @keyframes gc-up{0%{transform:translateY(4px);opacity:.5}}@keyframes gc-down{0%{transform:translateY(-4px);opacity:.5}}
  @keyframes gc-click{30%{transform:rotate(-8deg)}60%{transform:rotate(5deg)}}
  @keyframes gc-spin{to{transform:rotate(360deg)}}@keyframes gc-bob{50%{transform:translateY(2px)}}
  @keyframes gc-rise{0%{transform:translateY(4px);opacity:.35}60%{opacity:1}100%{transform:translateY(-4px);opacity:.35}}
  @keyframes gc-fall{0%{transform:translateY(-4px);opacity:.35}60%{opacity:1}100%{transform:translateY(4px);opacity:.35}}
  :host(.noanim) *,:host(.noanim){animation:none!important;transition:none!important}
  @media (prefers-reduced-motion:reduce){*,:host{animation:none!important;transition:none!important}}
  `;

  /* ------------------------------------------------------------------ */
  /* Classe de base                                                      */
  /* ------------------------------------------------------------------ */
  class GlassBase extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
    }
    setConfig(config) {
      if (!config) throw new Error('Configuration manquante');
      this.validate(config);
      this._config = { ...config };
      this._render();
    }
    validate() {}
    set hass(hass) {
      const old = this._hass;
      this._hass = hass;
      if (!old || this.shouldUpdate(old, hass)) this._render();
      if (POPUP && POPUP.isOpen) POPUP.hass = hass;
      this.hassChanged(old, hass);
    }
    get hass() { return this._hass; }
    hassChanged() {}
    watched() { return []; }
    shouldUpdate(o, n) {
      return this.watched().some((id) => o.states[id] !== n.states[id]) || (o.themes && n.themes && o.themes.darkMode !== n.themes.darkMode);
    }
    st(id) { return id && this._hass ? this._hass.states[id] : undefined; }
    getCardSize() { return 2; }
    css() { return ''; }
    _render() {
      if (!this._config || !this._hass) return;
      if (this._drag) { this._pending = true; return; }
      const ids = this.watched();
      const last = this._last || {};
      this._chg = new Map();
      if (this._last) ids.forEach((id) => { const st = this._hass.states[id]; if (st && last[id] !== undefined && last[id] !== st.state) this._chg.set(id, [last[id], st.state]); });
      this._last = Object.fromEntries(ids.map((id) => [id, this._hass.states[id] && this._hass.states[id].state]));
      this.shadowRoot.innerHTML = `<style>${BASE_CSS}${this.css()}</style>${this.template()}`;
      this.bind();
      if (window.GlassCards && window.GlassCards.animations === false) this.classList.add('noanim');
      if (!this._entered) {
        this._entered = true;
        this.classList.add('gc-enter');
        setTimeout(() => this.classList.remove('gc-enter'), 1200);
      }
      /* Les animations continues reprennent là où elles en étaient après un rafraîchissement */
      const ph = `-${Math.round(performance.now())}ms`;
      this.shadowRoot.querySelectorAll('.spin,.moving').forEach((el) => el.style.setProperty('--ph', ph));
      this.shadowRoot.querySelectorAll('[data-tf]').forEach((el) => requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transform = el.dataset.tf; })));
      this.shadowRoot.querySelectorAll('[data-w]').forEach((el) => requestAnimationFrame(() => requestAnimationFrame(() => { el.style.width = el.dataset.w; })));
    }
    /* Classe d'animation pour une entité qui vient de changer d'état */
    anim(id) {
      const st = this.st(id);
      if (!st) return '';
      const d = domainOf(id); const a = st.attributes;
      let c = '';
      if (d === 'fan' && st.state === 'on') c += ` spin${(a.percentage ?? 50) >= 67 ? ' fast' : (a.percentage ?? 50) < 34 ? ' slow' : ''}`;
      if (d === 'vacuum' && st.state === 'cleaning') c += ' moving';
      const ch = this._chg && this._chg.get(id);
      if (!ch) return c;
      const [, now] = ch;
      if (d === 'lock') return `${c} chg-lock`;
      if (d === 'cover') return c;
      return `${c} ${isActive(st) ? 'chg-on' : 'chg-off'}`;
    }
    /* Largeur animée : part de la valeur précédente */
    fillW(key, w, bg) {
      this._fw = this._fw || {};
      const from = this._fw[key] ?? w;
      this._fw[key] = w;
      return `style="width:${from}%;background:${bg}" data-w="${w}%"`;
    }
    bind() {}
    press(el, entityId, tap, hold, defTap) {
      bindPress(
        el,
        () => runAction(this, this._hass, tap || defTap, entityId),
        () => runAction(this, this._hass, hold || { action: 'more-info' }, entityId),
      );
    }
  }

  /* ------------------------------------------------------------------ */
  /* 1. En-tête d'accueil                                                */
  /* ------------------------------------------------------------------ */
  const countMatching = (hass, def) => {
    const dom = def.domain;
    const wanted = def.state ? [].concat(def.state) : {
      light: ['on'], switch: ['on'], fan: ['on'], lock: ['unlocked', 'open', 'jammed'], cover: ['open', 'opening'], person: ['home'],
      media_player: ['playing'], binary_sensor: ['on'], climate: ['heat', 'cool', 'heat_cool', 'auto'],
    }[dom] || ['on'];
    const ids = def.entities ? def.entities : Object.keys(hass.states).filter((id) => domainOf(id) === dom);
    return { ids, n: ids.filter((id) => hass.states[id] && wanted.includes(hass.states[id].state)).length };
  };

  class GlassHeaderCard extends GlassBase {
    static getStubConfig() { return { title: 'Maison' }; }
    watched() {
      return (this._config.badges || []).flatMap((b) => (b.entity ? [b.entity] : countMatching(this._hass, b).ids));
    }
    greeting() {
      const h = new Date().getHours();
      const base = h < 5 ? 'Bonne nuit' : h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir';
      const name = this._config.name || (this._hass.user && this._hass.user.name);
      return this._config.subtitle || this._config.greeting || (name ? `${base}, ${name}` : base);
    }
    css() {
      return `.card{display:flex;align-items:center;gap:12px;padding:12px;border-radius:calc(var(--_r) - 2px)}
      .t{flex:1;min-width:0} h1{margin:0;font-size:19px;font-weight:700;line-height:1.2}
      .badges{display:flex;gap:6px}
      .badge{display:flex;align-items:center;gap:6px;padding:8px 12px;border-radius:999px;background:var(--_chip);font-weight:700;font-size:14px}
      .badge ha-icon{--mdc-icon-size:18px}.badge.warn ha-icon{color:var(--_heatI)}.badge.ok ha-icon{color:var(--_okI)}`;
    }
    template() {
      const c = this._config;
      const badges = (c.badges || []).map((b, i) => {
        if (b.entity) {
          const st = this.st(b.entity);
          const warn = st && ['unlocked', 'open', 'on'].includes(st.state) && ['lock', 'binary_sensor', 'cover'].includes(domainOf(b.entity));
          return `<div class="badge press ${warn ? 'warn' : ''}" data-i="${i}" tabindex="0" role="button">${icon(b.icon || defaultIcon(st))}${b.show_state === false ? '' : esc(stateLabel(this._hass, st))}</div>`;
        }
        const { n } = countMatching(this._hass, b);
        if (!n && b.hide_if_zero !== false) return '';
        return `<div class="badge press ${b.color || 'warn'}" data-i="${i}" tabindex="0" role="button">${icon(b.icon || 'mdi:alert-circle-outline')}${n}</div>`;
      }).join('');
      return `<div class="card">
        <div class="ic press" id="home" tabindex="0" role="button" aria-label="Accueil">${icon(c.icon || 'mdi:home')}</div>
        <div class="t"><div class="lbl m">${esc(this.greeting())}</div><h1>${esc(c.title || 'Maison')}</h1></div>
        <div class="badges">${badges}</div></div>`;
    }
    bind() {
      const c = this._config;
      const home = this.shadowRoot.getElementById('home');
      bindPress(home, () => runAction(this, this._hass, c.tap_action || { action: 'navigate', navigation_path: c.home_path || '/lovelace/0' }));
      this.shadowRoot.querySelectorAll('.badge').forEach((el) => {
        const b = c.badges[Number(el.dataset.i)];
        this.press(el, b.entity, b.tap_action, b.hold_action, { action: 'more-info' });
      });
    }
    getCardSize() { return 1; }
  }

  /* ------------------------------------------------------------------ */
  /* 2. Pastilles d'état                                                 */
  /* ------------------------------------------------------------------ */
  const COUNT_SUFFIX = {
    light: ['allumée', 'allumées', 'Tout éteint'], switch: ['allumé', 'allumés', 'Tout éteint'], person: ['à la maison', 'à la maison', 'Personne'],
    media_player: ['en lecture', 'en lecture', 'Rien en cours'], lock: ['ouverte', 'ouvertes', 'Tout verrouillé'],
    cover: ['ouvert', 'ouverts', 'Tout fermé'], binary_sensor: ['actif', 'actifs', 'Rien à signaler'], fan: ['en marche', 'en marche', 'Tout arrêté'],
    climate: ['actif', 'actifs', 'Tout éteint'],
  };
  const COUNT_ICON = {
    light: 'mdi:lightbulb-group', person: 'mdi:account-group', media_player: 'mdi:music', lock: 'mdi:lock', cover: 'mdi:window-shutter',
    switch: 'mdi:power-plug', binary_sensor: 'mdi:shield-home', fan: 'mdi:fan', climate: 'mdi:thermostat',
  };
  const COUNT_NAME = {
    light: 'Lumières', person: 'Présence', media_player: 'Média', lock: 'Serrures', cover: 'Volets', switch: 'Prises',
    binary_sensor: 'Sécurité', fan: 'Ventilation', climate: 'Climat',
  };

  class GlassChipsCard extends GlassBase {
    static getStubConfig() { return { chips: [{ domain: 'light' }, { domain: 'person' }] }; }
    validate(c) { if (!Array.isArray(c.chips)) throw new Error('"chips" doit être une liste'); }
    watched() {
      return this._config.chips.flatMap((c) => (c.entity ? [c.entity] : c.temperature ? [].concat(c.temperature) : countMatching(this._hass, c).ids));
    }
    css() {
      return `.wrap{display:flex;flex-wrap:${this._config.scroll ? 'nowrap' : 'wrap'};gap:8px;${this._config.scroll ? 'overflow-x:auto;scrollbar-width:none;padding:2px' : ''}}
      .card.pill{padding:7px 14px 7px 7px;flex:none}.pill .ic{width:30px;height:30px}.pill .ic ha-icon{--mdc-icon-size:16px}
      .n{font-size:12px;font-weight:700;line-height:1.3;white-space:nowrap}.v{font-size:11px;line-height:1.3;white-space:nowrap}`;
    }
    chip(c, i) {
      let name; let value; let ic; let on = false;
      if (c.entity) {
        const st = this.st(c.entity);
        name = c.name || (st && st.attributes.friendly_name) || c.entity;
        value = stateLabel(this._hass, st);
        ic = c.icon || defaultIcon(st);
        on = isActive(st) && domainOf(c.entity) === 'light';
      } else if (c.temperature) {
        const vals = [].concat(c.temperature).map((id) => Number(this.st(id) && this.st(id).state)).filter(Number.isFinite);
        name = c.name || 'Climat';
        ic = c.icon || 'mdi:thermometer';
        if (!vals.length) value = '—';
        else {
          const lo = Math.min(...vals); const hi = Math.max(...vals);
          value = lo === hi ? `${num(lo, 1)}°` : `${num(lo, 0)}–${num(hi, 0)}°`;
        }
      } else {
        const { n } = countMatching(this._hass, c);
        const suf = COUNT_SUFFIX[c.domain] || ['actif', 'actifs', 'Aucun'];
        name = c.name || COUNT_NAME[c.domain] || c.domain;
        value = n === 0 ? (c.none_label || suf[2]) : `${n} ${n > 1 ? suf[1] : suf[0]}`;
        ic = c.icon || COUNT_ICON[c.domain] || 'mdi:circle-outline';
        on = n > 0 && c.domain === 'light';
      }
      return `<div class="card pill press" data-i="${i}" tabindex="0" role="button">
        <div class="ic ${on ? 'on' : ''}">${icon(ic)}</div><div><div class="n">${esc(name)}</div><div class="v m">${esc(value)}</div></div></div>`;
    }
    template() { return `<div class="wrap">${this._config.chips.map((c, i) => this.chip(c, i)).join('')}</div>`; }
    bind() {
      this.shadowRoot.querySelectorAll('.pill').forEach((el) => {
        const c = this._config.chips[Number(el.dataset.i)];
        const ent = c.entity || (c.temperature ? [].concat(c.temperature)[0] : undefined);
        this.press(el, ent, c.tap_action, c.hold_action, { action: ent ? 'more-info' : 'none' });
      });
    }
    getCardSize() { return 1; }
  }

  /* ------------------------------------------------------------------ */
  /* 3. Météo                                                            */
  /* ------------------------------------------------------------------ */
  const weatherArt = (cond, night) => {
    const sk = {
      sunny: ['#5f9fe3', '#cfe3f5'], 'clear-night': ['#0e1830', '#3b4272'], partlycloudy: ['#6e9fd6', '#d6e2ee'],
      cloudy: ['#7d8a9c', '#c8d0da'], fog: ['#a3acb8', '#dde2e8'], rainy: ['#55657a', '#98a5b4'], pouring: ['#465468', '#808d9c'],
      snowy: ['#a9b8cc', '#eef2f7'], 'snowy-rainy': ['#8e9cb0', '#d4dbe4'], hail: ['#6a7688', '#b3bcc8'],
      lightning: ['#383f5a', '#6f6e8a'], 'lightning-rainy': ['#333a52', '#666a84'], windy: ['#7aa6d6', '#d4e2ef'], 'windy-variant': ['#7a8fa8', '#cbd4de'],
    };
    let [s1, s2] = sk[cond] || sk.partlycloudy;
    if (night && cond !== 'clear-night') { s1 = '#141d36'; s2 = '#47506e'; }
    const m1 = night ? '#34406a' : '#7e93a8'; const m2 = night ? '#222c4c' : '#4f6b5c';
    const w1 = night ? '#22405a' : '#5aa5bd'; const w2 = night ? '#0f1d30' : '#2f6c80';
    const cloudy = /cloud|rain|pour|snow|hail|light|fog|windy-variant/.test(cond);
    const orb = night
      ? '<circle cx="80%" cy="24%" r="16" fill="#f4efe0" opacity=".9"/><circle cx="calc(80% + 7px)" cy="22%" r="14" fill="none"/>'
      : cond === 'sunny' || cond === 'partlycloudy' || cond === 'windy'
        ? '<circle cx="80%" cy="24%" r="22" fill="#fff4c9" opacity=".95"/><circle class="halo" cx="80%" cy="24%" r="40" fill="#fff4c9" opacity=".18"/>' : '';
    const clouds = cloudy || cond === 'partlycloudy'
      ? `<g fill="#fff" opacity="${night ? 0.18 : 0.55}"><g class="cloud"><ellipse cx="22%" cy="24%" rx="60" ry="16"/><ellipse cx="30%" cy="19%" rx="40" ry="16"/></g>
         <g class="cloud c2"><ellipse cx="66%" cy="32%" rx="70" ry="15"/><ellipse cx="72%" cy="27%" rx="38" ry="14"/></g></g>` : '';
    const drops = /rain|pour|light/.test(cond)
      ? `<g stroke="#dfe9f5" stroke-width="1.4" opacity=".55">${Array.from({ length: 34 }, (_, i) => `<line class="drop" style="animation-delay:-${((i * 0.37) % 1.4).toFixed(2)}s" x1="${(i * 29) % 100}%" y1="${(i * 37) % 55 + 5}%" x2="calc(${(i * 29) % 100}% - 4px)" y2="${(i * 37) % 55 + 12}%"/>`).join('')}</g>` : '';
    const flakes = /snow|hail/.test(cond)
      ? `<g fill="#fff" opacity=".8">${Array.from({ length: 40 }, (_, i) => `<circle class="flake" style="animation-delay:-${((i * 0.83) % 9).toFixed(2)}s" cx="${(i * 23) % 100}%" cy="${(i * 41) % 60 + 4}%" r="${1 + (i % 3) * 0.7}"/>`).join('')}</g>` : '';
    const stars = night && !cloudy
      ? `<g fill="#fff">${Array.from({ length: 26 }, (_, i) => `<circle ${i % 4 === 0 ? `class="star" style="animation-delay:-${i % 5}s"` : ''} cx="${(i * 37) % 100}%" cy="${(i * 17) % 40 + 3}%" r="${0.6 + (i % 3) * 0.4}" opacity="${0.4 + (i % 4) * 0.15}"/>`).join('')}</g>` : '';
    return `<svg class="art" viewBox="0 0 600 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></linearGradient>
      <linearGradient id="lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${w1}"/><stop offset="1" stop-color="${w2}"/></linearGradient></defs>
      <rect width="600" height="300" fill="url(#sky)"/>${stars}${orb}${clouds}
      <path d="M0 200 L90 120 L150 160 L250 70 L340 165 L410 125 L500 180 L600 130 L600 215 L0 215Z" fill="${m1}"/>
      <path d="M250 70 L272 92 L262 90 L250 100 L240 88 L232 88Z" fill="#fff" opacity="${night ? 0.25 : 0.7}"/>
      <path d="M0 220 L70 175 L150 205 L230 160 L330 205 L430 170 L600 205 L600 235 L0 235Z" fill="${m2}"/>
      <rect y="230" width="600" height="70" fill="url(#lake)"/>${drops}${flakes}
      ${/lightning/.test(cond) ? '<rect class="flash" width="600" height="300" fill="#fff"/>' : ''}
      <rect width="600" height="300" fill="var(--gc-art-tint,rgba(8,12,24,.12))"/></svg>`;
  };

  class GlassWeatherCard extends GlassBase {
    static getStubConfig(hass) {
      const w = Object.keys(hass.states).find((id) => id.startsWith('weather.'));
      return { entity: w || 'weather.home' };
    }
    validate(c) { if (!c.entity) throw new Error('"entity" (weather.xxx) est requis'); }
    constructor() { super(); this._fc = {}; }
    watched() { return [this._config.entity, 'sun.sun']; }
    connectedCallback() { this._subscribe(); }
    disconnectedCallback() { this._unsubscribe(); }
    hassChanged(old) { if (!old) this._subscribe(); }
    _subscribe() {
      if (this._subs || !this._hass || !this._config || !this._hass.connection || !this.isConnected) return;
      this._subs = ['hourly', 'daily'].map((type) => this._hass.connection
        .subscribeMessage((ev) => { this._fc[type] = ev.forecast; this._render(); }, { type: 'weather/subscribe_forecast', forecast_type: type, entity_id: this._config.entity })
        .catch(() => null));
    }
    _unsubscribe() {
      (this._subs || []).forEach((p) => p.then((u) => { if (typeof u === 'function') u(); }));
      this._subs = null;
    }
    css() {
      const h = this._config.height || 230;
      return `.cq{container-type:inline-size;height:100%}
      .card{min-height:${h}px;height:100%;padding:18px 18px 14px;display:flex;flex-direction:column;justify-content:space-between;gap:12px;color:#fff;text-shadow:0 1px 8px rgba(0,0,0,.25)}
      .art,.img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
      .z{position:relative}.loc{font-size:13px;font-weight:600}
      .temp{font-size:${this._config.compact ? 56 : 68}px;font-weight:800;line-height:1;letter-spacing:-2px}
      .cond{font-size:14px;font-weight:600}
      .bottom{display:flex;gap:20px;align-items:flex-end}
      .hours{flex:1;min-width:0;position:relative}
      .hrow{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr)}
      .h{display:flex;flex-direction:column;align-items:center;gap:2px;font-size:12px;font-weight:600}
      .h ha-icon{--mdc-icon-size:20px}.h .t{opacity:.85}
      .curve{width:100%;height:34px;display:block;margin:2px 0}
      .days{display:flex;gap:16px}.d{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12px;font-weight:600}
      .d ha-icon{--mdc-icon-size:22px}.bar{width:5px;height:30px;border-radius:3px;background:linear-gradient(var(--_heatI),var(--_coolI));opacity:.9}
      @container (max-width:520px){.days{display:none}}
      .art .cloud{animation:gc-drift 70s ease-in-out infinite alternate}.art .c2{animation-duration:90s;animation-direction:alternate-reverse}
      .art .drop{animation:gc-rain 1.4s linear infinite}.art .flake{animation:gc-snow 9s linear infinite}
      .art .star{animation:gc-twinkle 5s ease-in-out infinite}.art .halo{transform-box:fill-box;transform-origin:center;animation:gc-halo 8s ease-in-out infinite}
      .art .flash{opacity:0;animation:gc-flash 9s linear infinite}
      @keyframes gc-drift{from{transform:translateX(-18px)}to{transform:translateX(18px)}}
      @keyframes gc-rain{from{transform:translate(3px,-24px);opacity:0}25%{opacity:1}to{transform:translate(-5px,36px);opacity:0}}
      @keyframes gc-snow{from{transform:translate(0,-18px);opacity:0}15%{opacity:1}50%{transform:translate(6px,18px)}to{transform:translate(-2px,52px);opacity:0}}
      @keyframes gc-twinkle{50%{opacity:.15}}@keyframes gc-halo{50%{transform:scale(1.08);opacity:.28}}
      @keyframes gc-flash{0%,93%,100%{opacity:0}94%{opacity:.35}95%{opacity:0}96%{opacity:.2}}`;
    }
    template() {
      const c = this._config;
      const st = this.st(c.entity);
      if (!st) return `<div class="card"><div class="z">Entité météo introuvable : ${esc(c.entity)}</div></div>`;
      const sun = this.st('sun.sun');
      const night = sun ? sun.state === 'below_horizon' : (new Date().getHours() < 7 || new Date().getHours() >= 20);
      const cond = st.state;
      const a = st.attributes;
      const hourly = (this._fc.hourly || a.forecast || []).slice(0, c.hours || 6);
      const daily = this._fc.daily || [];
      const today = daily[0];
      const img = c.images && (c.images[night ? `${cond}-night` : cond] || c.images[cond] || c.images.default);
      const bg = img ? `<img class="img" src="${esc(img)}" alt="">` : weatherArt(cond, night);
      const hilo = today ? ` · ${num(today.temperature, 0)}° / ${num(today.templow, 0)}°` : '';
      let curve = '';
      if (hourly.length > 1 && c.show_curve !== false) {
        const ts = hourly.map((f) => Number(f.temperature));
        const lo = Math.min(...ts); const hi = Math.max(...ts); const span = hi - lo || 1;
        const pts = ts.map((t, i) => `${((i + 0.5) / ts.length) * 100},${28 - ((t - lo) / span) * 22}`).join(' ');
        curve = `<svg class="curve" viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="var(--_accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
      }
      const hours = hourly.length && c.show_hourly !== false ? `<div class="hours">
          <div class="hrow">${hourly.map((f) => `<div class="h">${icon(WEATHER_ICON[f.condition] || 'mdi:weather-partly-cloudy')}<span>${num(f.temperature, 0)}°</span></div>`).join('')}</div>
          ${curve}
          <div class="hrow">${hourly.map((f, i) => `<div class="h"><span class="t">${i === 0 ? 'Maint.' : new Date(f.datetime).getHours() + 'h'}</span></div>`).join('')}</div>
        </div>` : '';
      const days = c.show_daily && daily.length ? `<div class="days">${daily.slice(0, c.days || 3).map((f, i) => `<div class="d"><span>${i === 0 ? 'Auj.' : new Date(f.datetime).toLocaleDateString('fr-FR', { weekday: 'short' })}</span>${icon(WEATHER_ICON[f.condition] || 'mdi:weather-partly-cloudy')}<span>${num(f.temperature, 0)}°</span><div class="bar"></div><span>${num(f.templow, 0)}°</span></div>`).join('')}</div>` : '';
      return `<div class="cq"><div class="card press" tabindex="0" role="button">${bg}
        <div class="z"><div class="loc">${esc(c.name || a.friendly_name || 'Météo')}</div>
          <div class="temp">${num(a.temperature, 0)}°</div>
          <div class="cond">${esc(WEATHER_FR[cond] || cond)}${hilo}</div></div>
        <div class="z bottom">${hours}${days}</div></div></div>`;
    }
    bind() { this.press(this.shadowRoot.querySelector('.card'), this._config.entity, this._config.tap_action, this._config.hold_action, { action: 'more-info' }); }
    getCardSize() { return 4; }
  }

  /* ------------------------------------------------------------------ */
  /* 4. Média                                                            */
  /* ------------------------------------------------------------------ */
  class GlassMediaCard extends GlassBase {
    static getStubConfig(hass) {
      return { entity: Object.keys(hass.states).find((id) => id.startsWith('media_player.')) || 'media_player.salon' };
    }
    validate(c) { if (!c.entity) throw new Error('"entity" (media_player.xxx) est requis'); }
    watched() { return [this._config.entity]; }
    css() {
      return `.card{padding:16px;display:flex;flex-direction:column;justify-content:space-between;gap:16px;height:100%}
      .glow{position:absolute;right:-30px;top:-30px;width:200px;height:200px;border-radius:50%;background:radial-gradient(circle,var(--_glow),transparent 70%);pointer-events:none}
      .top{display:flex;gap:12px;align-items:center;position:relative}.top .ic{border-radius:14px;width:48px;height:48px}
      .t{flex:1;min-width:0}.title{font-size:20px;font-weight:700;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .disc{width:${this._config.large_art ? 110 : 68}px;height:${this._config.large_art ? 110 : 68}px;border-radius:50%;border:6px solid rgba(0,0,0,.45);flex:none;
        background:conic-gradient(from 40deg,#6b4c8a,#d58a5a,#3a5f8a,#6b4c8a);background-size:cover;background-position:center;box-shadow:0 8px 24px rgba(0,0,0,.35)}
      .disc.spin{animation:spin 18s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}
      .ctl{display:flex;align-items:center;gap:12px;position:relative}
      .grp{display:flex;border-radius:999px;background:var(--_chip);border:1px solid var(--_stroke);overflow:hidden}
      .grp button{width:46px;height:44px;background:none;border:0;color:var(--_text);cursor:pointer;display:flex;align-items:center;justify-content:center}
      .grp button+button{border-left:1px solid var(--_stroke)}.grp ha-icon{--mdc-icon-size:20px}
      .vol{flex:1;height:6px;border-radius:3px;background:var(--_chip);cursor:pointer;position:relative}
      .vol::before{content:'';position:absolute;inset:-10px 0}
      .vol div{height:100%;border-radius:3px;background:var(--_text);transition:width .5s ease}
      .eq{display:inline-flex;align-items:flex-end;gap:2px;height:10px;margin-right:6px;vertical-align:-1px}
      .eq i{width:2px;height:100%;border-radius:1px;background:var(--_accent);transform-origin:bottom;animation:gc-eq 1.2s ease-in-out infinite}
      .eq i:nth-child(2){animation-delay:-.4s}.eq i:nth-child(3){animation-delay:-.8s}
      @keyframes gc-eq{0%,100%{transform:scaleY(.35)}50%{transform:scaleY(1)}}.pct{font-size:12px;font-weight:600;min-width:34px;text-align:right}`;
    }
    template() {
      const c = this._config;
      const st = this.st(c.entity);
      if (!st) return `<div class="card">Lecteur introuvable : ${esc(c.entity)}</div>`;
      const a = st.attributes;
      const playing = st.state === 'playing';
      const title = a.media_title || (st.state === 'off' ? 'Éteint' : 'Rien en lecture');
      const sub = [c.name || a.friendly_name, a.media_artist || stateLabel(this._hass, st)].filter(Boolean).join(' · ');
      const pic = a.entity_picture_local || a.entity_picture;
      const vol = a.volume_level != null ? Math.round(a.volume_level * 100) : null;
      return `<div class="card"><div class="glow"></div>
        <div class="top"><div class="ic">${icon(c.icon || (a.device_class === 'tv' ? 'mdi:television' : 'mdi:music'))}</div>
          <div class="t"><div class="lbl m">${playing ? '<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>' : ''}${esc(sub)}</div><div class="title">${esc(title)}</div></div>
          <div class="disc ${playing ? 'spin' : ''}" ${pic ? `style="background-image:url('${esc(pic)}')"` : ''}></div></div>
        <div class="ctl"><div class="grp">
          <button id="prev" aria-label="Précédent">${icon('mdi:skip-previous')}</button>
          <button id="play" aria-label="${playing ? 'Pause' : 'Lecture'}">${icon(playing ? 'mdi:pause' : 'mdi:play')}</button>
          <button id="next" aria-label="Suivant">${icon('mdi:skip-next')}</button></div>
          ${vol != null ? `<div class="vol" id="vol" role="slider" aria-label="Volume" aria-valuenow="${vol}"><div ${this.fillW('v', vol, 'var(--_text)')}></div></div><span class="pct m">${vol} %</span>` : ''}
        </div></div>`;
    }
    bind() {
      const id = this._config.entity;
      const call = (s, d = {}) => this._hass.callService('media_player', s, { entity_id: id, ...d });
      const $ = (s) => this.shadowRoot.getElementById(s);
      $('prev') && $('prev').addEventListener('click', () => call('media_previous_track'));
      $('play') && $('play').addEventListener('click', () => call('media_play_pause'));
      $('next') && $('next').addEventListener('click', () => call('media_next_track'));
      const vol = $('vol');
      if (vol) vol.addEventListener('click', (e) => {
        const r = vol.getBoundingClientRect();
        call('volume_set', { volume_level: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) });
      });
      const top = this.shadowRoot.querySelector('.top');
      if (top) { top.classList.add('press'); this.press(top, id, this._config.tap_action, this._config.hold_action, { action: 'more-info' }); }
    }
    getCardSize() { return 3; }
  }

  /* ------------------------------------------------------------------ */
  /* 5. Tuile (lumière, serrure, thermostat, volet, capteur…)            */
  /* ------------------------------------------------------------------ */
  class GlassTileCard extends GlassBase {
    static getStubConfig(hass) { return { entity: Object.keys(hass.states).find((id) => id.startsWith('light.')) || 'light.salon' }; }
    validate(c) { if (!c.entity) throw new Error('"entity" est requis'); }
    watched() { return [this._config.entity]; }
    css() {
      return `.card{height:${this._config.height || 150}px;padding:14px;display:flex;flex-direction:column;justify-content:space-between}
      .z{position:relative}.big{font-size:24px;font-weight:800;margin-top:2px;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .big.xl{font-size:30px}.row{display:flex;justify-content:space-between;align-items:flex-start}
      .img{position:absolute;right:8px;bottom:8px;max-width:46%;max-height:62%;object-fit:contain;pointer-events:none;filter:drop-shadow(0 8px 14px rgba(0,0,0,.35))}
      .step{display:flex;gap:6px}.step .rb{width:36px;height:36px}.step ha-icon{--mdc-icon-size:18px}
      .card.sl{touch-action:pan-y}.card.sliding .fill{transition:none}
      .hint{position:absolute;left:14px;right:14px;bottom:8px;height:3px;border-radius:2px;background:var(--_chip);opacity:0;transition:opacity .2s}
      .card.sliding .hint{opacity:1}`;
    }
    look(st) {
      const d = domainOf(st.entity_id);
      const a = st.attributes;
      const s = st.state;
      if (d === 'light') return s === 'on' ? { fill: a.brightness != null ? Math.max(8, Math.round(a.brightness / 2.55)) : 100, bg: 'var(--_warm)', ic: 'on' } : {};
      if (d === 'lock') return s === 'locked' ? { fill: 100, bg: 'var(--_ok)', ic: 'ok' } : s === 'unavailable' ? {} : { fill: 100, bg: 'var(--_heat)', ic: 'heat' };
      if (d === 'climate') {
        const act = a.hvac_action;
        if (act === 'heating' || (s === 'heat' && !act)) return { fill: 60, bg: 'var(--_heat)', ic: 'heat' };
        if (act === 'cooling' || (s === 'cool' && !act)) return { fill: 60, bg: 'var(--_cool)', ic: 'cool' };
        return s !== 'off' ? { fill: 0, ic: s === 'cool' ? 'cool' : 'heat' } : {};
      }
      if (d === 'cover') return s === 'open' || s === 'opening' ? { fill: a.current_position != null ? a.current_position : 100, bg: 'var(--_cool)', ic: 'cool' } : {};
      if (d === 'binary_sensor') return s === 'on' ? { fill: 100, bg: 'var(--_heat)', ic: 'heat' } : {};
      if (d === 'media_player') return s === 'playing' ? { fill: 100, bg: 'var(--_cool)', ic: 'cool' } : {};
      if (['switch', 'fan', 'input_boolean', 'vacuum'].includes(d)) return isActive(st) ? { fill: 100, bg: 'var(--_warm)', ic: 'on' } : {};
      return {};
    }
    slideInfo(st) {
      if (!st || this._config.slider === false || ['unavailable', 'unknown'].includes(st.state)) return null;
      const d = domainOf(st.entity_id); const a = st.attributes;
      if (d === 'light') {
        const modes = a.supported_color_modes || [];
        if (!(a.brightness != null || modes.some((m) => m !== 'onoff'))) return null;
        return { v: st.state === 'on' ? Math.round((a.brightness ?? 255) / 2.55) : 0, bg: 'var(--_warm)', label: (v) => (v <= 0 ? 'Éteinte' : `${Math.round(v)} %`),
          commit: (v) => (v <= 0 ? this._hass.callService('light', 'turn_off', { entity_id: st.entity_id }) : this._hass.callService('light', 'turn_on', { entity_id: st.entity_id, brightness_pct: Math.max(1, Math.round(v)) })) };
      }
      if (d === 'cover' && a.current_position != null) {
        return { v: a.current_position, bg: 'var(--_cool)', label: (v) => (v <= 0 ? 'Fermé' : v >= 100 ? 'Ouvert' : `Ouvert ${Math.round(v)} %`),
          commit: (v) => this._hass.callService('cover', 'set_cover_position', { entity_id: st.entity_id, position: Math.round(v) }) };
      }
      if (d === 'fan' && a.percentage != null) {
        return { v: st.state === 'on' ? a.percentage : 0, bg: 'var(--_warm)', label: (v) => (v <= 0 ? 'Éteint' : `${Math.round(v)} %`),
          commit: (v) => this._hass.callService('fan', 'set_percentage', { entity_id: st.entity_id, percentage: Math.round(v) }) };
      }
      if (d === 'media_player' && a.volume_level != null && st.state !== 'off') {
        return { v: Math.round(a.volume_level * 100), bg: 'var(--_cool)', vol: true, label: (v) => `Volume ${Math.round(v)} %`,
          commit: (v) => this._hass.callService('media_player', 'volume_set', { entity_id: st.entity_id, volume_level: Math.round(v) / 100 }) };
      }
      return null;
    }
    template() {
      const c = this._config;
      const st = this.st(c.entity);
      if (!st) return `<div class="card"><div class="lbl m">Introuvable</div><div class="name">${esc(c.entity)}</div></div>`;
      const d = domainOf(c.entity);
      const a = st.attributes;
      const lk = this.look(st);
      let label = c.label || (d === 'switch' && a.device_class === 'outlet' ? 'Prise' : DOMAIN_FR[d]) || '';
      let big = stateLabel(this._hass, st);
      let xl = false;
      let extra = '';
      if (d === 'climate') {
        const act = HVAC_ACTION_FR[a.hvac_action] || STATE_FR[st.state] || '';
        label = c.label || [act, a.current_temperature != null ? `actuel ${num(a.current_temperature, 1)}°` : ''].filter(Boolean).join(' · ');
        big = st.state === 'off' ? 'Éteint' : a.temperature != null ? `${num(a.temperature, 1)}°` : STATE_FR[st.state] || st.state;
        xl = st.state !== 'off';
        if (st.state !== 'off' && a.temperature != null && c.controls !== false) {
          extra = `<div class="step"><button class="rb" id="dn" aria-label="Baisser">${icon('mdi:minus')}</button><button class="rb" id="up" aria-label="Monter">${icon('mdi:plus')}</button></div>`;
        }
      }
      if (d === 'light' && st.state === 'on' && a.brightness == null) big = 'Allumée';
      const sl = this.slideInfo(st);
      const showFill = (sl && !sl.vol) || (lk.fill != null && lk.bg);
      const fw = sl && !sl.vol ? sl.v : lk.fill != null && lk.bg ? lk.fill : 0;
      const fill = showFill ? `<div class="fill" ${this.fillW('t', fw, lk.bg || sl.bg)}></div>` : '';
      return `<div class="card press ${sl ? 'sl' : ''}" tabindex="0" role="button" aria-label="${esc(c.name || a.friendly_name)}">${fill}${sl ? '<div class="hint"><div class="fill" style="border-radius:2px;background:var(--_text)"></div></div>' : ''}
        ${c.image ? `<img class="img" src="${esc(c.image)}" alt="">` : ''}
        <div class="z row"><div class="ic ${lk.ic || ''}${this.anim(c.entity)}">${entIcon(st, c.icon)}</div>${extra}</div>
        <div class="z"><div class="lbl m">${esc(label)}</div><div class="name">${esc(c.name || a.friendly_name || c.entity)}</div>
        <div class="big ${xl ? 'xl' : ''}">${esc(big)}</div></div></div>`;
    }
    bind() {
      const c = this._config;
      const card = this.shadowRoot.querySelector('.card');
      this.press(card, c.entity, c.tap_action, c.hold_action);
      const st = this.st(c.entity);
      const sl = this.slideInfo(st);
      if (sl && card) {
        const fill = card.querySelector(':scope > .fill');
        const hint = card.querySelector('.hint .fill');
        const big = card.querySelector('.big');
        let x0 = 0; let y0 = 0; let v0 = 0; let cur = null; let down = false;
        card.addEventListener('pointerdown', (e) => { down = true; x0 = e.clientX; y0 = e.clientY; v0 = sl.v; cur = null; });
        card.addEventListener('pointermove', (e) => {
          if (!down) return;
          const dx = e.clientX - x0; const dy = e.clientY - y0;
          if (cur == null) {
            if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy)) return;
            card._slid = true; if (card._cancelHold) card._cancelHold();
            this._drag = true; card.classList.add('sliding');
            try { card.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
          }
          const w = card.getBoundingClientRect().width;
          cur = Math.max(0, Math.min(100, v0 + (dx / w) * 100));
          if (fill && !sl.vol) fill.style.width = `${cur}%`;
          if (hint) hint.style.width = `${cur}%`;
          if (big) big.textContent = sl.label(cur);
        });
        const end = () => {
          down = false;
          if (cur == null) return;
          const v = cur; cur = null; card.classList.remove('sliding');
          this._drag = false; sl.commit(v);
          if (this._pending) { this._pending = false; this._render(); }
        };
        card.addEventListener('pointerup', end); card.addEventListener('pointercancel', end);
      }
      ['up', 'dn'].forEach((k) => {
        const b = this.shadowRoot.getElementById(k);
        if (!b || !st) return;
        stop(b);
        b.addEventListener('click', () => {
          const step = st.attributes.target_temp_step || c.step || 0.5;
          const t = Number(st.attributes.temperature) + (k === 'up' ? step : -step);
          this._hass.callService('climate', 'set_temperature', { entity_id: c.entity, temperature: Math.round(t * 10) / 10 });
        });
      });
    }
  }

  /* ------------------------------------------------------------------ */
  /* 6. Pièce                                                            */
  /* ------------------------------------------------------------------ */
  class GlassRoomCard extends GlassBase {
    static getStubConfig() { return { name: 'Salon', icon: 'mdi:sofa-outline', buttons: [] }; }
    validate(c) { if (!c.name) throw new Error('"name" est requis'); }
    watched() {
      const c = this._config;
      return [c.temperature, c.humidity, c.active_entity, ...[].concat(c.info || []), ...(c.buttons || []).map((b) => (typeof b === 'string' ? b : b.entity))].filter(Boolean);
    }
    css() {
      return `.card{padding:14px;display:flex;flex-direction:column;gap:16px;height:100%;justify-content:space-between}
      .hd{display:flex;gap:10px;align-items:center;position:relative}.hd>div:last-child{min-width:0}
      .btns{display:flex;gap:6px;position:relative}
      .btns .rb{width:auto;height:auto;flex:0 1 var(--gc-room-button,44px);aspect-ratio:1;min-width:30px}
      .tint{position:absolute;inset:0;background:var(--_ok);pointer-events:none}`;
    }
    template() {
      const c = this._config;
      const parts = [];
      const t = this.st(c.temperature); const h = this.st(c.humidity);
      if (t) parts.push(`${num(t.state, 1)}°`);
      if (h) parts.push(`${num(h.state, 0)} %`);
      [].concat(c.info || []).forEach((id) => { const s = this.st(id); if (s) parts.push(stateLabel(this._hass, s)); });
      const active = c.active_entity && isActive(this.st(c.active_entity));
      const btns = (c.buttons || []).map((b, i) => {
        const cfg = typeof b === 'string' ? { entity: b } : b;
        const st = this.st(cfg.entity);
        const on = isActive(st);
        return `<button class="rb ${on ? 'on' : ''}${this.anim(cfg.entity)}" data-i="${i}" aria-label="${esc(cfg.name || (st && st.attributes.friendly_name) || cfg.entity)}" aria-pressed="${on}">${entIcon(st, cfg.icon, 20)}</button>`;
      }).join('');
      return `<div class="card">${active ? '<div class="tint"></div>' : ''}
        <div class="hd press" tabindex="0" role="button"><div class="ic">${icon(c.icon || 'mdi:home-outline')}</div>
          <div><div class="name">${esc(c.name)}</div><div class="lbl m">${esc(parts.join(' · ') || ' ')}</div></div></div>
        ${btns ? `<div class="btns">${btns}</div>` : ''}</div>`;
    }
    bind() {
      const c = this._config;
      const hd = this.shadowRoot.querySelector('.hd');
      const def = c.navigation_path ? { action: 'navigate', navigation_path: c.navigation_path } : { action: 'more-info', entity: c.temperature };
      this.press(hd, c.temperature, c.tap_action || def, c.hold_action);
      this.shadowRoot.querySelectorAll('.rb').forEach((el) => {
        const b = c.buttons[Number(el.dataset.i)];
        const cfg = typeof b === 'string' ? { entity: b } : b;
        this.press(el, cfg.entity, cfg.tap_action, cfg.hold_action);
      });
    }
  }

  /* ------------------------------------------------------------------ */
  /* 7. Scènes                                                           */
  /* ------------------------------------------------------------------ */
  class GlassScenesCard extends GlassBase {
    static getStubConfig() { return { scenes: [] }; }
    validate(c) { if (!Array.isArray(c.scenes)) throw new Error('"scenes" doit être une liste'); }
    watched() { return this._config.scenes.map((s) => (typeof s === 'string' ? s : s.entity)); }
    css() {
      return `.card{padding:12px 14px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;border-radius:calc(var(--_r) - 4px)}
      .t{flex:1;min-width:90px}.s{padding:9px 14px;background:var(--_chip);border:1px solid var(--_stroke);font-size:13px;font-weight:600;color:var(--_text);font-family:inherit}
      .s ha-icon{--mdc-icon-size:16px}.s.done{background:var(--_on);color:var(--_onT)}`;
    }
    template() {
      const c = this._config;
      const n = c.scenes.length;
      return `<div class="card"><div class="t"><div class="lbl m">${n} scène${n > 1 ? 's' : ''}</div><div class="name">${esc(c.title || 'Scènes')}</div></div>
        ${c.scenes.map((s, i) => {
          const cfg = typeof s === 'string' ? { entity: s } : s;
          const st = this.st(cfg.entity);
          return `<button class="pill s press" data-i="${i}">${icon(cfg.icon || 'mdi:play')}${esc(cfg.name || (st && st.attributes.friendly_name) || cfg.entity)}</button>`;
        }).join('')}</div>`;
    }
    bind() {
      this.shadowRoot.querySelectorAll('.s').forEach((el) => {
        const s = this._config.scenes[Number(el.dataset.i)];
        const cfg = typeof s === 'string' ? { entity: s } : s;
        bindPress(el, () => {
          runAction(this, this._hass, cfg.tap_action || { action: 'toggle' }, cfg.entity);
          el.classList.add('done');
          setTimeout(() => el.classList.remove('done'), 1200);
        }, () => runAction(this, this._hass, { action: 'more-info' }, cfg.entity));
      });
    }
    getCardSize() { return 1; }
  }

  /* ------------------------------------------------------------------ */
  /* 8. Graphique / énergie                                              */
  /* ------------------------------------------------------------------ */
  class GlassGraphCard extends GlassBase {
    static getStubConfig() { return { entity: 'sensor.power', name: 'Consommation' }; }
    validate(c) { if (!c.entity) throw new Error('"entity" est requis'); }
    constructor() { super(); this._bars = null; }
    watched() { return [this._config.entity, this._config.secondary_entity].filter(Boolean); }
    hassChanged(old) {
      if (!old || !this._fetched || Date.now() - this._fetched > 5 * 60 * 1000) this._fetch();
    }
    async _fetch() {
      if (!this._hass || !this._config || !this._hass.callWS) return;
      this._fetched = Date.now();
      const hours = this._config.hours || 24;
      const n = this._config.bars || 24;
      const end = new Date(); const start = new Date(end - hours * 3600e3);
      try {
        const res = await this._hass.callWS({
          type: 'history/history_during_period', start_time: start.toISOString(), end_time: end.toISOString(),
          entity_ids: [this._config.entity], minimal_response: true, no_attributes: true,
        });
        const pts = (res[this._config.entity] || []).map((p) => ({ t: (p.lu || p.last_updated) * (p.lu ? 1000 : 1), v: Number(p.s ?? p.state) })).filter((p) => Number.isFinite(p.v));
        const step = (hours * 3600e3) / n;
        const out = []; let last = pts.length ? pts[0].v : 0; let j = 0;
        for (let i = 0; i < n; i++) {
          const bEnd = +start + (i + 1) * step;
          const vals = [];
          while (j < pts.length && pts[j].t < bEnd) { vals.push(pts[j].v); last = pts[j].v; j++; }
          out.push(vals.length ? vals.reduce((x, y) => x + y, 0) / vals.length : last);
        }
        this._bars = out;
        this._render();
      } catch (e) { /* historique indisponible */ }
    }
    css() {
      return `.card{padding:16px;display:flex;flex-direction:column;gap:14px;height:100%;justify-content:space-between}
      .hd{display:flex;align-items:center;gap:12px}.hd .ic{color:var(--_on)}.t{flex:1;min-width:0}.v{font-size:22px;font-weight:800}
      .r{text-align:right}.r .v2{font-size:15px;font-weight:700}
      .bars{display:flex;align-items:flex-end;gap:4px;height:${this._config.graph_height || 56}px}
      .bars div{flex:1;border-radius:3px;background:var(--_accent);opacity:.75;min-height:3px;transition:height .4s}
      .bars div:last-child{opacity:1}`;
    }
    template() {
      const c = this._config;
      const st = this.st(c.entity);
      const sec = this.st(c.secondary_entity);
      const bars = this._bars || [];
      const vals = bars.filter((v) => v != null);
      const hi = Math.max(...vals, 0) || 1; const lo0 = Math.min(...vals, hi);
      const lo = lo0 >= 0 && lo0 < hi * 0.4 ? 0 : lo0 - (hi - lo0) * 0.15;
      const pct = (b) => Math.max(3, Math.round(((b - lo) / (hi - lo || 1)) * 100));
      return `<div class="card press" tabindex="0" role="button">
        <div class="hd"><div class="ic">${icon(c.icon || defaultIcon(st))}</div>
          <div class="t"><div class="lbl m">${esc(c.name || (st && st.attributes.friendly_name) || c.entity)}</div><div class="v">${esc(stateLabel(this._hass, st))}</div></div>
          ${sec ? `<div class="r"><div class="lbl m">${esc(c.secondary_name || sec.attributes.friendly_name)}</div><div class="v2">${esc(stateLabel(this._hass, sec))}</div></div>` : ''}</div>
        <div class="bars" aria-hidden="true">${bars.map((b) => `<div style="height:${pct(b)}%"></div>`).join('')}</div></div>`;
    }
    bind() { this.press(this.shadowRoot.querySelector('.card'), this._config.entity, this._config.tap_action, this._config.hold_action, { action: 'more-info' }); }
    getCardSize() { return 2; }
  }

  /* ------------------------------------------------------------------ */
  /* 9. Navigation                                                       */
  /* ------------------------------------------------------------------ */
  class GlassNavCard extends GlassBase {
    static getStubConfig() { return { items: [{ icon: 'mdi:home', path: '/lovelace/0', name: 'Accueil' }] }; }
    validate(c) { if (!Array.isArray(c.items)) throw new Error('"items" doit être une liste'); }
    constructor() { super(); this._loc = () => this._render(); }
    connectedCallback() { window.addEventListener('location-changed', this._loc); window.addEventListener('popstate', this._loc); }
    disconnectedCallback() { window.removeEventListener('location-changed', this._loc); window.removeEventListener('popstate', this._loc); }
    shouldUpdate() { return false; }
    css() {
      const f = this._config.floating !== false;
      return `:host{${f ? 'height:0;' : ''}}
      .wrap{display:flex;justify-content:center;${f ? 'position:fixed;left:0;right:0;bottom:calc(16px + env(safe-area-inset-bottom));z-index:5;pointer-events:none' : ''}}
      nav.card{display:flex;gap:4px;padding:8px;border-radius:999px;pointer-events:auto;max-width:calc(100vw - 24px);overflow-x:auto;scrollbar-width:none}
      nav .rb{width:46px;height:46px;background:none;border:0}nav .rb.cur{background:var(--_accent);color:var(--_accentT)}`;
    }
    current(path) {
      const p = window.__glassDemo ? window.__glassDemo.path : location.pathname;
      return p === path || (path && p.startsWith(path + '/'));
    }
    template() {
      return `<div class="wrap"><nav class="card">${this._config.items.map((it, i) => `<button class="rb ${this.current(it.path) ? 'cur' : ''}" data-i="${i}" aria-label="${esc(it.name || it.path)}" ${this.current(it.path) ? 'aria-current="page"' : ''}>${icon(it.icon)}</button>`).join('')}</nav></div>`;
    }
    bind() {
      this.shadowRoot.querySelectorAll('.rb').forEach((el) => {
        const it = this._config.items[Number(el.dataset.i)];
        bindPress(el, () => runAction(this, this._hass, it.tap_action || { action: 'navigate', navigation_path: it.path }, it.entity),
          it.entity ? () => runAction(this, this._hass, { action: 'more-info' }, it.entity) : null);
      });
    }
    getCardSize() { return 0; }
  }

  /* ------------------------------------------------------------------ */
  /* Historique (partagé)                                                */
  /* ------------------------------------------------------------------ */
  const fetchHistory = async (hass, entityId, hours) => {
    if (!hass || !hass.callWS) return [];
    const end = new Date(); const start = new Date(end - hours * 3600e3);
    const res = await hass.callWS({
      type: 'history/history_during_period', start_time: start.toISOString(), end_time: end.toISOString(),
      entity_ids: [entityId], minimal_response: true, no_attributes: true,
    });
    return (res[entityId] || []).map((p) => ({ t: p.lu ? p.lu * 1000 : new Date(p.last_updated || p.last_changed).getTime(), s: p.s ?? p.state }));
  };
  const bucket = (pts, hours, n) => {
    const end = Date.now(); const start = end - hours * 3600e3; const step = (hours * 3600e3) / n;
    const num_ = pts.map((p) => ({ t: p.t, v: Number(p.s) })).filter((p) => Number.isFinite(p.v));
    const out = []; let last = num_.length ? num_[0].v : null; let j = 0;
    for (let i = 0; i < n; i++) {
      const bEnd = start + (i + 1) * step; const vals = [];
      while (j < num_.length && num_[j].t < bEnd) { vals.push(num_[j].v); last = num_[j].v; j++; }
      out.push(vals.length ? vals.reduce((x, y) => x + y, 0) / vals.length : last);
    }
    return out;
  };
  const since = (iso) => {
    const s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (!Number.isFinite(s)) return '';
    if (s < 60) return "à l'instant";
    if (s < 3600) return `il y a ${Math.round(s / 60)} min`;
    if (s < 86400) return `il y a ${Math.round(s / 3600)} h`;
    return `il y a ${Math.round(s / 86400)} j`;
  };

  /* ------------------------------------------------------------------ */
  /* Panneau de détails glass (remplace la fenêtre « more-info »)        */
  /* ------------------------------------------------------------------ */
  const HVAC_FR = { off: ['Éteint', 'mdi:power'], heat: ['Chauffage', 'mdi:fire'], cool: ['Froid', 'mdi:snowflake'], heat_cool: ['Auto', 'mdi:sun-snowflake-variant'], auto: ['Auto', 'mdi:thermostat-auto'], dry: ['Sec', 'mdi:water-percent'], fan_only: ['Ventilation', 'mdi:fan'] };
  const PRESET_FR = { eco: 'Éco', comfort: 'Confort', away: 'Absent', sleep: 'Nuit', boost: 'Boost', home: 'Maison', none: 'Aucun', activity: 'Activité' };
  const SWATCHES = [[255, 180, 107], [255, 236, 200], [255, 255, 255], [255, 120, 80], [255, 70, 140], [170, 110, 255], [80, 150, 255], [70, 220, 170]];

  const R2 = (root) => root.querySelectorAll('.orb');
  class GlassPopup extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this._range = 24;
      this._key = (e) => { if (e.key === 'Escape') this.close(); };
    }
    get isOpen() { return !!this._id; }
    open(hass, entityId, node) {
      this._hass = hass; this._id = entityId; this._node = node; this._hist = null; this._fc = {}; this._range = 24; this._lastState = undefined;
      document.addEventListener('keydown', this._key);
      this._render(true);
      this._loadExtra();
    }
    close() {
      const w = this.shadowRoot.querySelector('.wrap');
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
    historyBlock(title) {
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
      const scroll = this.shadowRoot.querySelector('.sheet') ? this.shadowRoot.querySelector('.sheet').scrollTop : 0;
      this.shadowRoot.innerHTML = `<style>${BASE_CSS}${this.css()}</style>
        <div class="wrap ${first ? '' : 'in'}"><div class="bd"></div>
        <div class="sheet card" role="dialog" aria-modal="true" aria-label="${esc(name)}"><div class="grab"></div>
          <div class="top"><div class="ic ${st && isActive(st) && domainOf(this._id) === 'light' ? 'on' : ''}">${entIcon(st, undefined, 22, 'pop')}</div>
            <div class="t"><div class="lbl m">${esc(DOMAIN_FR[domainOf(this._id)] || '')}</div><h2>${esc(name)}</h2></div>
            <button class="x" aria-label="Fermer">${icon('mdi:close')}</button></div>
          ${st ? this.body(st) : '<div class="center m">Entité introuvable</div>'}
          <div class="foot"><span class="m">${st ? 'Modifié ' + esc(since(st.last_changed)) : ''}</span><button class="link" data-native="1">Plus d'options</button></div>
        </div></div>`;
      const sheet = this.shadowRoot.querySelector('.sheet');
      sheet.scrollTop = scroll;
      if (first) requestAnimationFrame(() => requestAnimationFrame(() => this.shadowRoot.querySelector('.wrap').classList.add('in')));
      if (this._orbChg) R2(this.shadowRoot).forEach((o) => o.classList.add(this._orbChg));
      this.shadowRoot.querySelectorAll('.spin,.moving').forEach((el) => el.style.setProperty('--ph', `-${Math.round(performance.now())}ms`));
      this.shadowRoot.querySelectorAll('[data-tf]').forEach((el) => requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transform = el.dataset.tf; })));
      this.bind();
    }

    bind() {
      const R = this.shadowRoot; const st = this.st; const d = domainOf(this._id);
      R.querySelector('.bd').addEventListener('click', () => this.close());
      R.querySelector('.x').addEventListener('click', () => this.close());
      R.querySelector('[data-native]').addEventListener('click', () => { const id = this._id; const n = this._node; this.close(); fire(n || document.body, 'hass-more-info', { entityId: id, native: true }); });
      if (!st) return;
      const a = st.attributes;
      R.querySelectorAll('[data-act="toggle"]').forEach((b) => b.addEventListener('click', () => toggleEntity(this._hass, this._id)));
      R.querySelectorAll('[data-svc]').forEach((b) => b.addEventListener('click', () => this.call(d, b.dataset.svc)));
      R.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => {
        const t = Math.round((Number(this.st.attributes.temperature) + Number(b.dataset.step)) * 10) / 10;
        this.call('climate', 'set_temperature', { temperature: t });
      }));
      R.querySelectorAll('[data-hvac]').forEach((b) => b.addEventListener('click', () => this.call('climate', 'set_hvac_mode', { hvac_mode: b.dataset.hvac })));
      R.querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => this.call('climate', 'set_preset_mode', { preset_mode: b.dataset.preset })));
      R.querySelectorAll('[data-fpreset]').forEach((b) => b.addEventListener('click', () => this.call('fan', 'set_preset_mode', { preset_mode: b.dataset.fpreset })));
      R.querySelectorAll('[data-osc]').forEach((b) => b.addEventListener('click', () => this.call('fan', 'oscillate', { oscillating: !a.oscillating })));
      R.querySelectorAll('[data-src]').forEach((b) => b.addEventListener('click', () => this.call('media_player', 'select_source', { source: b.dataset.src })));
      R.querySelectorAll('[data-mute]').forEach((b) => b.addEventListener('click', () => this.call('media_player', 'volume_mute', { is_volume_muted: !a.is_volume_muted })));
      R.querySelectorAll('[data-sw]').forEach((b) => b.addEventListener('click', () => this.call('light', 'turn_on', { rgb_color: SWATCHES[Number(b.dataset.sw)] })));
      R.querySelectorAll('[data-range]').forEach((b) => b.addEventListener('click', async () => {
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
      R.querySelectorAll('.vs,.hs').forEach((el) => {
        const vert = el.classList.contains('vs');
        const k = el.dataset.k;
        const at = (e) => {
          const r = el.getBoundingClientRect();
          const f = vert ? (r.bottom - e.clientY) / r.height : (e.clientX - r.left) / r.width;
          return Math.max(0, Math.min(100, f * 100));
        };
        const show = (v) => {
          el.style.setProperty('--v', `${v}%`);
          const l = label(k, v); const vl = el.querySelector('.vl');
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
  let POPUP = null;
  const openPopup = (hass, entityId, node) => {
    if (!POPUP) { POPUP = document.createElement('glass-popup'); document.body.appendChild(POPUP); }
    POPUP.open(hass, entityId, node);
  };

  /* ------------------------------------------------------------------ */
  /* 10. Mise en page (grille responsive pour une vue complète)          */
  /* ------------------------------------------------------------------ */
  class GlassLayoutCard extends HTMLElement {
    setConfig(config) {
      if (!config || !Array.isArray(config.cards)) throw new Error('"cards" doit être une liste');
      this._config = config;
      this._build();
    }
    set hass(h) { this._hass = h; (this._els || []).forEach((el) => { el.hass = h; }); }
    async _create(cfg) {
      const { span, mobile_span: ms, row_span: rs, ...c } = cfg;
      let el;
      if (window.loadCardHelpers) {
        const helpers = await window.loadCardHelpers();
        el = helpers.createCardElement(c);
      } else {
        el = document.createElement(String(c.type).replace(/^custom:/, ''));
        el.setConfig(c);
      }
      el.style.setProperty('--span', span || 1);
      el.style.setProperty('--mspan', ms || Math.min(span || 1, this._config.mobile_columns || 2));
      el.style.setProperty('--rspan', rs || 1);
      el.style.setProperty('--gc-delay', `${Math.min(this._n = (this._n || 0) + 1, 14) * 35}ms`);
      if (this._hass) el.hass = this._hass;
      return el;
    }
    async _build() {
      if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
      const c = this._config;
      this.shadowRoot.innerHTML = `<style>
        :host{display:block}
        .cq{container-type:inline-size}
        .g{display:grid;gap:${c.gap || 14}px;grid-template-columns:repeat(${c.columns || 4},minmax(0,1fr));grid-auto-flow:row dense;
          max-width:${c.max_width || 1240}px;margin:0 auto;padding:${c.padding || '16px 16px 110px'};box-sizing:border-box}
        .g>*{grid-column:span var(--span);grid-row:span var(--rspan);min-width:0}
        @container (max-width:${c.breakpoint || 760}px){.g{grid-template-columns:repeat(${c.mobile_columns || 2},minmax(0,1fr));max-width:480px}.g>*{grid-column:span var(--mspan);grid-row:auto}}
        </style><div class="cq"><div class="g"></div></div>`;
      this._els = await Promise.all(c.cards.map((x) => this._create(x)));
      const g = this.shadowRoot.querySelector('.g');
      this._els.forEach((el) => { if (this._hass) el.hass = this._hass; g.appendChild(el); });
    }
    getCardSize() { return 10; }
  }
  customElements.get('glass-layout-card') || customElements.define('glass-layout-card', GlassLayoutCard);

  /* ------------------------------------------------------------------ */
  /* 11. Bandeau d'alertes                                               */
  /* ------------------------------------------------------------------ */
  const ALERT_BIN = {
    moisture: ['critical', "Fuite d'eau détectée", 'mdi:water-alert'], smoke: ['critical', 'Fumée détectée', 'mdi:smoke-detector-alert'],
    gas: ['critical', 'Gaz détecté', 'mdi:gas-cylinder'], carbon_monoxide: ['critical', 'Monoxyde de carbone détecté', 'mdi:molecule-co'],
    safety: ['critical', 'Problème de sécurité', 'mdi:shield-alert'], problem: ['warning', 'Problème signalé', 'mdi:alert-circle-outline'],
    tamper: ['warning', 'Sabotage détecté', 'mdi:shield-alert-outline'],
  };
  const OPENING = new Set(['door', 'window', 'garage_door', 'opening']);
  const SEV = { critical: 0, warning: 1, info: 2 };

  class GlassAlertsCard extends GlassBase {
    static getStubConfig() { return { auto: true }; }
    constructor() { super(); this._open = false; }
    connectedCallback() { this._tick = setInterval(() => this._render(), 60e3); }
    disconnectedCallback() { clearInterval(this._tick); }
    shouldUpdate(o, n) { return o.states !== n.states; }
    alerts() {
      const c = this._config; const h = this._hass; const out = [];
      const excl = new Set(c.exclude || []);
      const mins = c.open_minutes ?? 10; const batt = c.battery_threshold ?? 20;
      const name = (st) => st.attributes.friendly_name || st.entity_id;
      const age = (st) => (Date.now() - new Date(st.last_changed).getTime()) / 60e3;
      if (c.auto !== false) {
        Object.values(h.states).forEach((st) => {
          const id = st.entity_id; if (excl.has(id)) return;
          const d = domainOf(id); const dc = st.attributes.device_class;
          if (d === 'binary_sensor' && st.state === 'on' && id.startsWith('binary_sensor.idfm_')) {
            out.push({ id, sev: 'warning', icon: 'mdi:train-variant', title: `${name(st)} : trafic perturbé`, sub: st.attributes.description || since(st.last_changed) });
          } else if (d === 'binary_sensor' && st.state === 'on' && ALERT_BIN[dc]) {
            const [sev, msg, ic] = ALERT_BIN[dc];
            out.push({ id, sev, icon: ic, title: msg, sub: `${name(st)} · ${since(st.last_changed)}` });
          } else if (d === 'binary_sensor' && st.state === 'on' && OPENING.has(dc) && age(st) >= mins) {
            out.push({ id, sev: 'warning', icon: defaultIcon(st), title: `${name(st)} ouverte`, sub: `depuis ${Math.round(age(st))} min` });
          } else if (d === 'lock' && (st.state === 'unlocked' || st.state === 'jammed') && (st.state === 'jammed' || age(st) >= mins)) {
            out.push({ id, sev: st.state === 'jammed' ? 'critical' : 'warning', icon: 'mdi:lock-open-variant', title: `${name(st)} ${st.state === 'jammed' ? 'bloquée' : 'déverrouillée'}`, sub: since(st.last_changed),
              action: st.state === 'unlocked' ? { label: 'Verrouiller', svc: ['lock', 'lock'] } : null });
          } else if (d === 'cover' && dc === 'garage' && st.state === 'open' && age(st) >= mins) {
            out.push({ id, sev: 'warning', icon: 'mdi:garage-open', title: `${name(st)} ouvert`, sub: `depuis ${Math.round(age(st))} min`, action: { label: 'Fermer', svc: ['cover', 'close_cover'] } });
          } else if (d === 'sensor' && dc === 'battery' && c.batteries !== false && Number(st.state) < batt && st.attributes.unit_of_measurement === '%' && !(c.battery_exclude || []).includes(id)) {
            out.push({ id, sev: 'info', icon: 'mdi:battery-alert-variant-outline', title: `Batterie faible · ${num(st.state, 0)} %`, sub: name(st) });
          }
        });
      }
      (c.alerts || []).forEach((r) => {
        const st = h.states[r.entity]; if (!st) return;
        let hit = r.state != null ? [].concat(r.state).map(String).includes(st.state) : true;
        if (r.above != null) hit = hit && Number(st.state) > r.above;
        if (r.below != null) hit = hit && Number(st.state) < r.below;
        if (r.for_minutes) hit = hit && age(st) >= r.for_minutes;
        if (r.condition_entity) {
          const cs = h.states[r.condition_entity];
          hit = hit && !!cs && (r.condition_state == null || [].concat(r.condition_state).map(String).includes(cs.state));
        }
        if (!hit) return;
        out.push({ id: r.entity, sev: r.severity || 'warning', icon: r.icon || defaultIcon(st), title: r.message || `${name(st)} : ${stateLabel(h, st)}`,
          sub: r.secondary || since(st.last_changed), action: r.action ? { label: r.action.label || 'Agir', run: r.action } : null });
      });
      const seen = new Set();
      return out.filter((x) => (seen.has(x.id + x.title) ? false : seen.add(x.id + x.title))).sort((a, b) => SEV[a.sev] - SEV[b.sev]);
    }
    css() {
      return `.list{display:flex;flex-direction:column;gap:8px}
      .card.al{display:flex;align-items:center;gap:12px;padding:10px 10px 10px 12px;border-radius:calc(var(--_r) - 6px)}
      .card.al .tint{position:absolute;inset:0;pointer-events:none}
      .critical .tint{background:var(--_heat)}.warning .tint{background:var(--_warm)}.info .tint{background:var(--_cool)}
      .critical .ic{color:var(--_heatI)}.warning .ic{color:var(--_on)}.info .ic{color:var(--_coolI)}
      .critical .ic{animation:pulse 1.6s ease-in-out infinite}@keyframes pulse{50%{box-shadow:0 0 0 6px rgba(255,120,90,.18)}}
      .tx{flex:1;min-width:0;position:relative}.tt{font-size:14px;font-weight:700;line-height:1.25}.al .ic{position:relative}
      .act{position:relative;border:0;border-radius:999px;padding:10px 14px;min-height:40px;background:var(--_text);color:var(--gc-popup-background,#0c1322);font:inherit;font-size:13px;font-weight:700;cursor:pointer}
      .more{align-self:center;background:var(--_chip);border:1px solid var(--_stroke);color:var(--_text);border-radius:999px;padding:8px 14px;font:inherit;font-size:12px;font-weight:700;cursor:pointer}
      .ok{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:999px;width:fit-content}.ok ha-icon{color:var(--_okI);--mdc-icon-size:18px}
      @media (prefers-reduced-motion:reduce){.critical .ic{animation:none}}`;
    }
    template() {
      const list = this.alerts();
      this._list = list;
      this.style.display = list.length || this._config.show_empty ? '' : 'none';
      if (!list.length) return this._config.show_empty ? `<div class="card ok">${icon('mdi:check-circle-outline')}<span class="lbl">${esc(this._config.empty_message || 'Tout va bien à la maison')}</span></div>` : '';
      const max = this._config.max ?? 3;
      const shown = this._open ? list : list.slice(0, max);
      return `<div class="list">${shown.map((x, i) => `<div class="card al ${x.sev} press" data-i="${i}" tabindex="0" role="button"><div class="tint"></div>
          <div class="ic">${icon(x.icon)}</div><div class="tx"><div class="tt">${esc(x.title)}</div><div class="lbl m">${esc(x.sub)}</div></div>
          ${x.action ? `<button class="act" data-a="${i}">${esc(x.action.label)}</button>` : ''}</div>`).join('')}
        ${list.length > max ? `<button class="more">${this._open ? 'Réduire' : `+ ${list.length - max} autre${list.length - max > 1 ? 's' : ''}`}</button>` : ''}</div>`;
    }
    bind() {
      const R = this.shadowRoot;
      R.querySelectorAll('.al').forEach((el) => { const x = this._list[Number(el.dataset.i)]; this.press(el, x.id, { action: 'more-info' }); });
      R.querySelectorAll('.act').forEach((b) => {
        stop(b);
        b.addEventListener('click', () => {
          const x = this._list[Number(b.dataset.a)];
          if (x.action.svc) this._hass.callService(x.action.svc[0], x.action.svc[1], { entity_id: x.id });
          else runAction(this, this._hass, x.action.run, x.id);
        });
      });
      const more = R.querySelector('.more');
      if (more) more.addEventListener('click', () => { this._open = !this._open; this._render(); });
    }
    getCardSize() { return 1; }
  }

  /* ------------------------------------------------------------------ */
  /* 12. Transports (prochains départs Île-de-France Mobilités)          */
  /* ------------------------------------------------------------------ */
  /* Couleurs des lignes (charte des lignes du réseau francilien). Tram et bus : option `color`. */
  const LINE_COLORS = {
    metro: { 1: '#FFCD00', 2: '#003CA6', 3: '#837902', '3bis': '#6EC4E8', 4: '#CF009E', 5: '#FF7E2E', 6: '#6ECA97', 7: '#FA9ABA', '7bis': '#6ECA97',
      8: '#E19BDF', 9: '#B6BD00', 10: '#C9910D', 11: '#704B1C', 12: '#007852', 13: '#6EC4E8', 14: '#62259D', 15: '#B90845', 16: '#F3A4BA', 17: '#D5C900', 18: '#00A88F' },
    rer: { A: '#E2231A', B: '#5291CE', C: '#FFCE00', D: '#00814F', E: '#C04191' },
    transilien: { H: '#8D5E2A', J: '#D5C900', K: '#9F9825', L: '#CEADD2', N: '#00A88F', P: '#F28E42', R: '#F49FB3', U: '#D60058' },
  };
  const MODE_FR = { metro: 'Métro', rer: 'RER', transilien: 'Train', tram: 'Tram', bus: 'Bus' };
  const modeOf = (cfg) => {
    if (cfg.mode) return String(cfg.mode).toLowerCase().replace('é', 'e');
    const l = String(cfg.line ?? '').trim();
    if (/^[A-E]$/i.test(l)) return 'rer';
    if (/^[HJKLNPRUV]$/i.test(l)) return 'transilien';
    if (/^T\d/i.test(l)) return 'tram';
    if (/^\d{1,2}(bis)?$/i.test(l) && parseInt(l, 10) <= 18) return 'metro';
    return 'bus';
  };
  const lineColor = (cfg, mode) => cfg.color || (LINE_COLORS[mode] && LINE_COLORS[mode][String(cfg.line ?? '').toUpperCase().replace('BIS', 'bis')]) || null;
  const inkFor = (hex) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
    if (!m) return '#fff';
    const n = parseInt(m[1], 16);
    const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    return lum > 0.62 ? '#1a1a1a' : '#fff';
  };
  const normStatus = (s) => String(s || '').replace(/^TransportStatus\./i, '').toLowerCase();
  const hhmm = (t) => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

  class GlassTransportCard extends GlassBase {
    static getStubConfig(hass) {
      const ids = Object.keys(hass.states);
      const entity = ids.find((id) => /^sensor\.idfm_.*_0$/.test(id)) || ids.find((id) => id.startsWith('sensor.idfm_')) || 'sensor.idfm_gare_de_lyon_saint_denis_pleyel_0';
      return { line: '14', entity };
    }
    validate(c) {
      const lines = c.lines || [c];
      if (!Array.isArray(lines) || !lines.length) throw new Error('"lines" doit être une liste');
      lines.forEach((l, i) => { if (!l.entity && !l.entities) throw new Error(`Ligne ${i + 1} : "entity" (capteur IDFM) est requis`); });
    }
    constructor() { super(); this._open = new Set(); this._prev = {}; }
    connectedCallback() { clearInterval(this._tick); this._tick = setInterval(() => this._render(), 15e3); }
    disconnectedCallback() { clearInterval(this._tick); }
    lines() { const c = this._config; return c.lines || [c]; }
    /* Capteurs d'une ligne : la liste donnée, ou sensor.xxx_0 suivi de ses frères _1, _2… créés par l'intégration */
    sensors(l) {
      if (l.entities) return [].concat(l.entities);
      const m = /^(.*_)(\d+)$/.exec(l.entity);
      if (!m || !this._hass) return [l.entity];
      const out = [];
      for (let i = Number(m[2]); i < Number(m[2]) + 10; i++) { if (this._hass.states[`${m[1]}${i}`]) out.push(`${m[1]}${i}`); else if (out.length) break; }
      return out.length ? out : [l.entity];
    }
    watched() { return [].concat(...this.lines().map((l) => [...this.sensors(l), l.traffic])).filter(Boolean); }
    departures(l) {
      const now = Date.now();
      const out = [];
      this.sensors(l).forEach((id) => {
        const st = this.st(id);
        if (!st) return;
        const a = st.attributes;
        if (Array.isArray(a.MonitoredStopVisit)) {
          /* Capteur REST branché directement sur l'API PRIM (format SIRI Lite) */
          a.MonitoredStopVisit.forEach((v) => {
            const j = v.MonitoredVehicleJourney || {}; const call = j.MonitoredCall || {};
            if (l.line_ref && !String((j.LineRef || {}).value || '').includes(l.line_ref)) return;
            const val = (x) => (Array.isArray(x) ? x[0] && x[0].value : x && x.value) || '';
            const dest = val(j.DestinationName) || val(call.DestinationDisplay);
            if (l.destinations && !l.destinations.some((d) => dest.toLowerCase().includes(String(d).toLowerCase()))) return;
            const t = Date.parse(call.ExpectedDepartureTime || call.ExpectedArrivalTime || call.AimedDepartureTime || call.AimedArrivalTime);
            if (!Number.isFinite(t)) return;
            out.push({ t, dest, status: normStatus(call.DepartureStatus || call.ArrivalStatus), atStop: !!call.VehicleAtStop,
              platform: val(call.ArrivalPlatformName) || (call.ArrivalPlatformName || {}).value || '', mission: val(j.JourneyNote) });
          });
          return;
        }
        /* Capteur horodaté de l'intégration « Île-de-France Mobilités » (un capteur par départ) */
        const t = Date.parse(st.state);
        if (!Number.isFinite(t)) return;
        out.push({ t, dest: a.destination || a.direction || '', status: normStatus(a.status), atStop: a.at_stop === true, platform: a.platform || '', mission: a.details || '' });
      });
      return out.filter((d) => d.t > now - 45e3).sort((x, y) => x.t - y.t);
    }
    css() {
      return `.card{padding:14px 14px 4px}
      .hd{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;padding:0 2px 6px;position:relative}
      .hd .clock{font-size:12px;font-weight:600;font-variant-numeric:tabular-nums}
      .row{display:grid;grid-template-columns:42px minmax(0,1fr) auto;align-items:center;gap:12px;padding:11px 2px;position:relative}
      .row+.row,.row+.more+.row{border-top:1px solid var(--_stroke)}
      .bd{justify-self:center;min-width:34px;height:34px;padding:0 6px;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:800;letter-spacing:-.3px;
        background:var(--_l,var(--_chip));color:var(--_lt,var(--_text));box-shadow:inset 0 1px 0 rgba(255,255,255,.25)}
      .bd.metro{border-radius:50%}.bd.rer,.bd.transilien{border-radius:10px}.bd.tram{border-radius:8px;height:28px}.bd.bus{border-radius:7px;height:28px;min-width:42px}
      .bd small{font-size:9px;margin-left:1px;align-self:flex-start;margin-top:7px}
      .tx{min-width:0}.dir{font-size:15px;font-weight:700;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .sub{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .tag{font-weight:700;color:var(--_heatI)}.go{font-weight:700;color:var(--_okI)}
      .dot{display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--_heatI);margin:0 6px 1px 0;vertical-align:middle}
      .when{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
      .min{font-size:24px;font-weight:800;line-height:1.05;letter-spacing:-.5px;display:inline-flex;align-items:baseline;gap:3px}
      .min span{font-size:12px;font-weight:700;letter-spacing:0;color:var(--_muted)}
      .min.late{color:var(--_heatI)}.min.soon{font-size:15px;align-items:center;gap:7px;letter-spacing:0;line-height:24px}
      .min.soon i{width:7px;height:7px;border-radius:50%;background:var(--_accent);animation:gc-near 2.4s ease-in-out infinite}
      .min.tk{animation:gc-tick .5s cubic-bezier(.2,.8,.2,1)}
      .nx{font-size:12px;font-weight:600;color:var(--_muted);margin-top:1px}
      .row.off{opacity:.55}
      .more{padding:0 2px 12px 58px;display:flex;flex-direction:column;gap:7px;animation:gc-open .35s cubic-bezier(.2,.8,.2,1)}
      .more.still{animation:none}
      .dep{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:8px;font-size:13px;align-items:baseline}
      .dep b{font-variant-numeric:tabular-nums}.dep .m{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .dep.x{opacity:.5}.dep.x b,.dep.x .d{text-decoration:line-through}
      .msg{position:relative;font-size:13px;line-height:1.4;padding:10px 12px;border-radius:14px;overflow:hidden}
      .msg::before{content:'';position:absolute;inset:0;background:var(--_warm);z-index:-1}.msg{isolation:isolate}
      .empty{padding:16px 2px 18px}
      @keyframes gc-near{50%{opacity:.35;transform:scale(.8)}}
      @keyframes gc-tick{from{transform:translateY(-5px);opacity:0}}
      @keyframes gc-open{from{opacity:0;transform:translateY(-4px)}}`;
    }
    template() {
      const c = this._config;
      const now = Date.now();
      const walk = Number(c.walk_minutes) || 0;
      const count = Math.max(1, c.count || 3);
      const rows = this.lines().map((l, i) => {
        const mode = modeOf(l);
        const col = lineColor(l, mode);
        const lineTxt = esc(String(l.line ?? MODE_FR[mode] ?? '')).replace(/bis$/i, '<small>bis</small>');
        const badge = `<div class="bd ${mode}" style="${col ? `--_l:${col};--_lt:${inkFor(col)}` : ''}" aria-label="${esc(`${MODE_FR[mode] || ''} ${l.line ?? ''}`)}">${lineTxt}</div>`;
        const all = this.departures(l);
        const live = all.filter((d) => d.status !== 'cancelled');
        const reach = walk ? live.filter((d) => d.t - now >= walk * 60e3 - 30e3) : live;
        const first = reach[0];
        const traffic = this.st(l.traffic);
        const disrupted = traffic && traffic.state === 'on';
        const dir = l.direction || (first && first.dest) || (all[0] && all[0].dest) || l.name || 'Prochains départs';
        let sub = esc(l.stop || (first && first.platform ? `Quai ${first.platform}` : MODE_FR[mode] || ''));
        if (first && walk) {
          const leave = Math.floor((first.t - now) / 60e3) - walk;
          sub = leave <= 0 ? '<span class="go">Partez maintenant</span>' : leave <= 3 ? `<span class="go">Partir dans ${leave} min</span>` : `Partir dans ${leave} min`;
        }
        if (first && first.status === 'delayed') sub = `<span class="tag">Retard</span>${l.stop ? ` · ${esc(l.stop)}` : ''}`;
        if (all.length > live.length && !(first && first.status === 'delayed')) sub = `<span class="tag">${all.length - live.length} supprimé${all.length - live.length > 1 ? 's' : ''}</span> · ${sub}`;
        if (disrupted) sub = `<span class="dot"></span><span class="tag">Trafic perturbé</span>`;
        let when = '<div class="min m" style="font-size:14px;font-weight:600">—</div>';
        if (first) {
          const mins = Math.max(0, Math.floor((first.t - now) / 60e3));
          const key = `${i}:${first.t}:${mins}`;
          const tk = this._prev[i] && this._prev[i] !== key ? ' tk' : '';
          this._prev[i] = key;
          const late = first.status === 'delayed' ? ' late' : '';
          const big = first.atStop ? `<div class="min soon${tk}"><i></i>À quai</div>`
            : mins < 1 ? `<div class="min soon${tk}"><i></i>À l’approche</div>`
              : mins > 59 ? `<div class="min${late}${tk}">${hhmm(first.t)}</div>`
                : `<div class="min${late}${tk}">${mins}<span>min</span></div>`;
          const next = reach.slice(1, count).map((d) => { const m = Math.floor((d.t - now) / 60e3); return m > 59 ? hhmm(d.t) : m; });
          when = `${big}${next.length ? `<div class="nx">puis ${next.join(' · ')}${typeof next[next.length - 1] === 'number' ? ' min' : ''}</div>` : ''}`;
        }
        const open = this._open.has(i);
        const row = `<div class="row press${first ? '' : ' off'}" data-i="${i}" tabindex="0" role="button" aria-expanded="${open}">${badge}
          <div class="tx"><div class="dir">${esc(dir)}</div><div class="lbl m sub">${sub || ' '}</div></div><div class="when">${when}</div></div>`;
        if (!open) return row;
        const deps = all.slice(0, Math.max(count + 2, 5)).map((d) => {
          const late = walk && d.t - now < walk * 60e3 - 30e3;
          const extra = [d.mission, d.platform && `quai ${d.platform}`, d.status === 'delayed' && 'retard', d.status === 'cancelled' && 'supprimé', late && 'trop tard'].filter(Boolean).join(' · ');
          return `<div class="dep${d.status === 'cancelled' || late ? ' x' : ''}"><b>${hhmm(d.t)}</b><span class="d m">${esc(d.dest)}</span><span class="lbl m">${esc(extra)}</span></div>`;
        }).join('');
        const msg = disrupted ? `<div class="msg">${esc(traffic.attributes.description || traffic.attributes.message || 'Trafic perturbé sur la ligne.')}</div>` : '';
        return `${row}<div class="more${this._fresh === i ? '' : ' still'}">${msg}${deps || '<div class="lbl m">Aucun départ prévu pour le moment.</div>'}</div>`;
      }).join('');
      this._fresh = null;
      const title = c.title ?? (this.lines().length === 1 && this.lines()[0].stop) ?? 'Transports';
      return `<div class="card"><div class="hd"><div><div class="lbl m">Prochains départs</div><div class="name">${esc(title || 'Transports')}</div></div>
        <div class="clock m">${hhmm(now)}</div></div>${rows}</div>`;
    }
    bind() {
      this.shadowRoot.querySelectorAll('.row').forEach((el) => {
        const i = Number(el.dataset.i);
        const l = this.lines()[i];
        bindPress(el, () => {
          if (l.tap_action) { runAction(this, this._hass, l.tap_action, this.sensors(l)[0]); return; }
          if (this._open.has(i)) this._open.delete(i); else { this._open.add(i); this._fresh = i; }
          this._render();
        }, () => runAction(this, this._hass, l.hold_action || { action: 'more-info' }, l.traffic && this.st(l.traffic) && this.st(l.traffic).state === 'on' ? l.traffic : this.sensors(l)[0]));
      });
    }
    getCardSize() { return 1 + this.lines().length * 1.5; }
  }
  /* ------------------------------------------------------------------ */
  /* Assistant de démarrage : détection des pièces et génération         */
  /* ------------------------------------------------------------------ */
  /* Lit les pièces (areas), appareils et entités de Home Assistant, puis
     compose un tableau de bord complet avec les cards Glass. Fonctions pures :
     elles ne touchent ni au DOM ni à Home Assistant. */

  const sansAccent = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '');
  const slug = (s) => sansAccent(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'piece';

  /* Icône devinée d'après le nom de la pièce, quand Home Assistant n'en donne pas */
  const ICONES_PIECE = [
    [/salon|sejour|living|lounge/, 'mdi:sofa-outline'],
    [/cuisine|kitchen/, 'mdi:silverware-fork-knife'],
    [/salle a manger|dining/, 'mdi:table-chair'],
    [/salle de bain|sdb|bain|douche|bath|shower/, 'mdi:shower-head'],
    [/toilette|wc/, 'mdi:toilet'],
    [/enfant|bebe|kid|nursery/, 'mdi:teddy-bear'],
    [/chambre|bedroom|dortoir/, 'mdi:bed-outline'],
    [/bureau|office|study/, 'mdi:desk'],
    [/garage/, 'mdi:garage-variant'],
    [/jardin|exterieur|terrasse|balcon|cour|garden|outdoor|patio/, 'mdi:pine-tree'],
    [/entree|couloir|hall|palier|escalier|entrance|hallway/, 'mdi:door'],
    [/buanderie|cellier|laundry/, 'mdi:washing-machine'],
    [/cave|grenier|sous-sol|basement|attic/, 'mdi:stairs-down'],
    [/dressing/, 'mdi:hanger'],
  ];
  const iconePiece = (nom) => {
    const n = sansAccent(nom).toLowerCase();
    const t = ICONES_PIECE.find(([re]) => re.test(n));
    return t ? t[1] : 'mdi:home-outline';
  };

  /* Ce qui mérite une place sur le tableau de bord, par domaine */
  const DOMAINES_UTILES = new Set(['light', 'switch', 'fan', 'cover', 'climate', 'media_player', 'lock', 'vacuum', 'binary_sensor', 'sensor', 'humidifier', 'water_heater']);
  const BIN_UTILES = new Set(['door', 'window', 'garage_door', 'opening', 'motion', 'occupancy', 'presence', 'moisture', 'smoke', 'gas', 'carbon_monoxide']);
  const SENS_UTILES = new Set(['temperature', 'humidity', 'co2', 'carbon_dioxide', 'pm25']);
  const ORDRE_TUILES = ['light', 'cover', 'climate', 'fan', 'humidifier', 'switch', 'lock', 'vacuum', 'water_heater', 'binary_sensor', 'sensor'];

  /* Regroupe les entités par pièce. Renvoie { pieces: [...], sansPiece, total } */
  const detecterPieces = (hass) => {
    const areas = hass.areas || {};
    const devices = hass.devices || {};
    const entities = hass.entities || {};
    const floors = hass.floors || {};
    const pieces = new Map();
    const nouvelle = (id, a) => ({
      id, nom: a ? a.name : 'Autres appareils', icone: (a && a.icon) || (a ? iconePiece(a.name) : 'mdi:devices'),
      etage: a && a.floor_id && floors[a.floor_id] ? floors[a.floor_id] : null,
      lumieres: [], volets: [], climat: [], ventilation: [], medias: [], prises: [], serrures: [], aspirateurs: [], capteurs: [],
      temperature: null, humidite: null, mouvement: null, autres: [],
    });
    Object.values(areas).forEach((a) => pieces.set(a.area_id, nouvelle(a.area_id, a)));
    const sansPiece = nouvelle('_autres', null);
    let total = 0;

    Object.keys(hass.states).sort().forEach((id) => {
      const st = hass.states[id];
      const d = domainOf(id);
      if (!DOMAINES_UTILES.has(d)) return;
      const e = entities[id];
      if (e && (e.hidden || e.entity_category)) return;
      const dc = st.attributes.device_class;
      if (d === 'binary_sensor' && !BIN_UTILES.has(dc)) return;
      if (d === 'sensor' && !SENS_UTILES.has(dc)) return;
      const areaId = e && (e.area_id || (e.device_id && devices[e.device_id] && devices[e.device_id].area_id));
      const p = (areaId && pieces.get(areaId)) || sansPiece;
      total += 1;
      if (d === 'sensor' && (dc === 'temperature' || dc === 'humidity')) { (p[dc === 'temperature' ? '_temps' : '_hums'] ||= []).push(id); return; }
      if (d === 'binary_sensor' && ['motion', 'occupancy', 'presence'].includes(dc) && !p.mouvement) p.mouvement = id;
      ({
        light: p.lumieres, cover: p.volets, climate: p.climat, humidifier: p.climat, water_heater: p.climat, fan: p.ventilation,
        media_player: p.medias, switch: p.prises, lock: p.serrures, vacuum: p.aspirateurs,
      }[d] || p.capteurs).push(id);
    });

    /* Température et humidité de la pièce : on préfère un capteur d'ambiance (valeur plausible, nom « température ») à celui d'un appareil (frigo, ballon…) */
    const ambiance = (id, min, max) => {
      const v = Number(hass.states[id].state);
      return (Number.isFinite(v) && v >= min && v <= max ? 2 : 0) + (/temp|humid|ambian|climat/.test(id) ? 1 : 0);
    };
    [...pieces.values(), sansPiece].forEach((p) => {
      [['_temps', 'temperature', 5, 35], ['_hums', 'humidite', 10, 95]].forEach(([k, cible, min, max]) => {
        const ids = (p[k] || []).sort((a, b) => ambiance(b, min, max) - ambiance(a, min, max));
        if (ids.length) { [p[cible]] = ids; p.autres.push(...ids.slice(1)); }
        delete p[k];
      });
    });

    const liste = [...pieces.values()].sort((a, b) => ((a.etage && a.etage.level) ?? 99) - ((b.etage && b.etage.level) ?? 99) || a.nom.localeCompare(b.nom, 'fr'));
    return { pieces: liste, sansPiece, total };
  };

  const nbAppareils = (p) => p.lumieres.length + p.volets.length + p.climat.length + p.ventilation.length + p.medias.length + p.prises.length
    + p.serrures.length + p.aspirateurs.length + p.capteurs.length + (p.temperature ? 1 : 0) + (p.humidite ? 1 : 0) + p.autres.length;

  /* Résumé court d'une pièce : « 3 lumières · 2 volets · 1 média » */
  const resumePiece = (p) => {
    const pl = (n, un, plusieurs) => (n ? `${n} ${n > 1 ? plusieurs : un}` : '');
    return [pl(p.lumieres.length, 'lumière', 'lumières'), pl(p.volets.length, 'volet', 'volets'), pl(p.climat.length, 'thermostat', 'thermostats'),
      pl(p.medias.length, 'média', 'médias'), pl(p.prises.length, 'prise', 'prises'), pl(p.serrures.length, 'serrure', 'serrures'), pl(p.aspirateurs.length, 'aspirateur', 'aspirateurs'),
      pl(p.capteurs.length + (p.temperature ? 1 : 0) + (p.humidite ? 1 : 0) + p.autres.length, 'capteur', 'capteurs')].filter(Boolean).slice(0, 3).join(' · ') || 'Aucun appareil';
  };

  /* Compose le tableau de bord. choix = { titre, url, theme, pieces: [ids dans l'ordre] } */
  const genererTableau = (hass, choix) => {
    const { pieces: toutes, sansPiece } = detecterPieces(hass);
    const index = new Map([...toutes, sansPiece].map((p) => [p.id, p]));
    const pieces = (choix.pieces || []).map((id) => index.get(id)).filter((p) => p && nbAppareils(p));
    const base = `/${choix.url}`;
    const theme = choix.theme || 'Glass Auto';
    const etats = Object.keys(hass.states);
    const deDomaine = (d) => etats.filter((id) => domainOf(id) === d).sort();
    const chemins = new Set(['accueil']);
    pieces.forEach((p) => { let s = slug(p.nom); while (chemins.has(s)) s += '-2'; chemins.add(s); p.chemin = s; });

    const nav = {
      type: 'custom:glass-nav-card', span: 4, mobile_span: 2,
      items: [{ icon: 'mdi:home', path: `${base}/accueil`, name: 'Accueil' }, ...pieces.map((p) => ({ icon: p.icone, path: `${base}/${p.chemin}`, name: p.nom }))],
    };
    const vue = (path, title, icon, cards) => ({
      title, path, icon, type: 'panel', theme,
      cards: [{ type: 'custom:glass-layout-card', columns: 4, mobile_columns: 2, cards: [...cards, nav] }],
    });
    const tuile = (entity) => ({ type: 'custom:glass-tile-card', entity });

    /* Accueil */
    const temps = pieces.map((p) => p.temperature).filter(Boolean);
    const verrous = deDomaine('lock');
    const accueil = [
      { type: 'custom:glass-header-card', span: 4, mobile_span: 2, title: choix.titre || 'Maison', home_path: `${base}/accueil`,
        badges: verrous.length ? [{ domain: 'lock', icon: 'mdi:lock-open-variant' }] : [] },
      { type: 'custom:glass-alerts-card', span: 4, mobile_span: 2, auto: true },
    ];
    const chips = [];
    if (temps.length) chips.push({ name: 'Climat', temperature: temps });
    [['light'], ['person'], ['media_player'], ['cover', 'Volets']].forEach(([d, name]) => {
      if (deDomaine(d).length) chips.push(name ? { domain: d, name } : { domain: d });
    });
    if (chips.length) accueil.push({ type: 'custom:glass-chips-card', span: 4, mobile_span: 2, chips });
    const meteo = deDomaine('weather')[0];
    if (meteo) accueil.push({ type: 'custom:glass-weather-card', entity: meteo, span: 2, row_span: 2, show_daily: true, days: 3 });
    const medias = pieces.flatMap((p) => p.medias);
    if (medias.length) accueil.push({ type: 'custom:glass-media-card', entity: medias[0], span: 2 });
    verrous.slice(0, 2).forEach((id) => accueil.push(tuile(id)));
    pieces.forEach((p) => {
      const boutons = [...p.lumieres, ...p.volets, ...p.ventilation, ...p.medias, ...p.prises].slice(0, 4);
      const carte = { type: 'custom:glass-room-card', name: p.nom, icon: p.icone, navigation_path: `${base}/${p.chemin}`, buttons: boutons };
      if (p.temperature) carte.temperature = p.temperature;
      if (p.humidite) carte.humidity = p.humidite;
      if (p.mouvement) carte.active_entity = p.mouvement;
      accueil.push(carte);
    });
    const puissance = etats.find((id) => domainOf(id) === 'sensor' && hass.states[id].attributes.device_class === 'power');
    if (puissance) accueil.push({ type: 'custom:glass-graph-card', entity: puissance, name: 'Consommation', icon: 'mdi:flash', span: 2 });

    /* Une vue par pièce */
    const vues = pieces.map((p) => {
      const cards = [{
        type: 'custom:glass-header-card', span: 4, mobile_span: 2, title: p.nom, subtitle: choix.titre || 'Maison', icon: 'mdi:chevron-left',
        home_path: `${base}/accueil`, badges: [p.temperature && { entity: p.temperature }, p.humidite && { entity: p.humidite }].filter(Boolean),
      }];
      p.medias.forEach((id) => cards.push({ type: 'custom:glass-media-card', entity: id, span: 2 }));
      const parDomaine = [...p.lumieres, ...p.volets, ...p.climat, ...p.ventilation, ...p.prises, ...p.serrures, ...p.aspirateurs, ...p.capteurs, ...p.autres]
        .sort((a, b) => ORDRE_TUILES.indexOf(domainOf(a)) - ORDRE_TUILES.indexOf(domainOf(b)));
      parDomaine.forEach((id) => cards.push(tuile(id)));
      if (p.temperature) {
        const g = { type: 'custom:glass-graph-card', entity: p.temperature, name: 'Température', icon: 'mdi:thermometer', span: 2 };
        if (p.humidite) Object.assign(g, { secondary_entity: p.humidite, secondary_name: 'Humidité' });
        cards.push(g);
      }
      return vue(p.chemin, p.nom, p.icone, cards);
    });

    return { title: choix.titre || 'Maison', views: [vue('accueil', 'Accueil', 'mdi:home', accueil), ...vues] };
  };

  /* YAML minimal (sans dépendance) pour la copie manuelle */
  const versYaml = (v, ind = '') => {
    const scal = (x) => (typeof x === 'string' ? (/^[\w./-]+$/.test(x) && !/^(true|false|null|yes|no|on|off|\d.*)$/i.test(x) ? x : JSON.stringify(x)) : String(x));
    if (Array.isArray(v)) {
      if (!v.length) return ' []';
      return v.map((x) => (x && typeof x === 'object' ? `\n${ind}- ${versYaml(x, `${ind}  `).trimStart()}` : `\n${ind}- ${scal(x)}`)).join('');
    }
    if (v && typeof v === 'object') {
      if (!Object.keys(v).length) return ' {}';
      return Object.entries(v).map(([k, x]) => (x && typeof x === 'object' ? `\n${ind}${k}:${versYaml(x, `${ind}  `)}` : `\n${ind}${k}: ${scal(x)}`)).join('');
    }
    return ` ${scal(v)}`;
  };
  const tableauEnYaml = (config) => `${versYaml(config).trimStart()}\n`;

  /* ------------------------------------------------------------------ */
  /* 13. Assistant de démarrage                                          */
  /* ------------------------------------------------------------------ */
  /* Une card qui détecte les pièces et appareils, puis crée un tableau de
     bord Glass complet en quatre étapes, sans écrire de YAML. */
  const THEMES_ASSISTANT = [
    ['Glass Auto', 'Auto', 'Clair le jour, sombre la nuit', 'linear-gradient(135deg,#e9eef7 0 50%,#101a2e 50% 100%)'],
    ['Glass Midnight', 'Midnight', 'Sombre et profond', 'radial-gradient(circle at 20% 15%,#2c4f86 0,transparent 55%),radial-gradient(circle at 90% 70%,#7a4a2e 0,transparent 50%),#0c1322'],
    ['Glass Frost', 'Frost', 'Clair et lumineux', 'radial-gradient(circle at 20% 20%,#ffffff 0,transparent 55%),radial-gradient(circle at 85% 80%,#c9d8ee 0,transparent 55%),#e4ebf5'],
    ['Glass Pastel', 'Pastel', 'Doux et coloré', 'radial-gradient(circle at 15% 20%,#f8c8dc 0,transparent 55%),radial-gradient(circle at 85% 30%,#c8d8ff 0,transparent 55%),radial-gradient(circle at 50% 95%,#d4f2e2 0,transparent 55%),#f3eef8'],
  ];
  const ETAPES = ['Bienvenue', 'Pièces', 'Style', 'Récapitulatif'];

  class GlassSetupCard extends GlassBase {
    static getStubConfig() { return {}; }
    /* Éditeur visuel : les valeurs proposées au départ de l'assistant (toutes facultatives) */
    static get editeur() {
      return {
        schema: [G([T('title'), T('url_path')]), sel('theme', SELECT(THEMES_ASSISTANT.map(([value, label]) => ({ value, label }))))],
        libelles: { title: 'Nom proposé', url_path: 'Adresse proposée (ex. maison)', theme: 'Thème proposé' },
      };
    }
    constructor() {
      super();
      this._etape = 0;
      this._choix = null;
      this._statut = null; // null | 'travail' | 'conflit' | 'ok' | 'erreur'
    }
    shouldUpdate(o, n) { return !this._choix || super.shouldUpdate(o, n); }
    getCardSize() { return 8; }

    _init() {
      if (this._choix || !this._hass) return;
      const det = detecterPieces(this._hass);
      this._det = det;
      const avecPieces = det.pieces.filter((p) => nbAppareils(p));
      const titre = this._config.title || 'Maison';
      this._choix = {
        titre,
        url: this._config.url_path || slug(titre),
        theme: this._config.theme || 'Glass Auto',
        actives: new Set(avecPieces.length ? avecPieces.map((p) => p.id) : (nbAppareils(det.sansPiece) ? ['_autres'] : [])),
      };
    }
    _liste() {
      const det = this._det;
      return [...det.pieces.filter((p) => nbAppareils(p)), ...(nbAppareils(det.sansPiece) ? [det.sansPiece] : [])];
    }
    _config2() {
      const ids = this._liste().map((p) => p.id).filter((id) => this._choix.actives.has(id));
      return genererTableau(this._hass, { ...this._choix, pieces: ids });
    }

    css() {
      return `.card{padding:22px;display:flex;flex-direction:column;gap:20px}
      .prog{display:flex;gap:6px}.prog i{flex:1;height:4px;border-radius:4px;background:var(--_chip);overflow:hidden;position:relative}
      .prog i::after{content:'';position:absolute;inset:0;background:var(--_accent);transform:scaleX(0);transform-origin:left;transition:transform .5s cubic-bezier(.2,.8,.2,1)}
      .prog i.on::after{transform:scaleX(1)}
      .step{display:flex;flex-direction:column;gap:18px;animation:as-in .4s cubic-bezier(.2,.8,.2,1)}
      @keyframes as-in{from{opacity:0;transform:translateY(6px)}}
      .eyebrow{font-size:12px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:var(--_muted)}
      h2{margin:4px 0 0;font-size:22px;line-height:1.2;font-weight:700}
      p{margin:0;font-size:14px;line-height:1.5}
      .hero{width:64px;height:64px;border-radius:22px;display:flex;align-items:center;justify-content:center;background:var(--_chip);color:var(--_accent);border:1px solid var(--_stroke)}
      .hero ha-icon{--mdc-icon-size:30px}
      .stats{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px}
      .stat{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:18px;background:var(--_chip)}
      .stat .ic{width:34px;height:34px}.stat .ic ha-icon{--mdc-icon-size:18px}
      .stat b{display:block;font-size:16px;line-height:1.1}.stat span{font-size:12px}
      .rows{display:flex;flex-direction:column;gap:8px}
      .row{display:flex;align-items:center;gap:12px;padding:10px 12px 10px 10px;border-radius:20px;background:var(--_chip);cursor:pointer;
        border:1px solid transparent;transition:opacity .25s,border-color .25s,background .25s;font:inherit;color:inherit;text-align:left;width:100%}
      .row.off{opacity:.55}.row:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
      .row .ic{width:40px;height:40px}.row .t{flex:1;min-width:0}
      .sw{width:44px;height:26px;border-radius:999px;background:var(--_btn);border:1px solid var(--_stroke);position:relative;flex:none;transition:background .25s}
      .sw::after{content:'';position:absolute;top:2px;left:2px;width:20px;height:20px;border-radius:50%;background:var(--_text);opacity:.8;transition:transform .3s cubic-bezier(.2,.8,.2,1),background .25s}
      .row:not(.off) .sw{background:var(--_accent);border-color:transparent}.row:not(.off) .sw::after{transform:translateX(18px);background:#fff;opacity:1}
      .hint{display:flex;gap:10px;align-items:flex-start;font-size:13px;line-height:1.45;padding:12px 14px;border-radius:18px;border:1px dashed var(--_stroke)}
      .hint ha-icon{--mdc-icon-size:18px;flex:none;margin-top:1px;color:var(--_accent)}
      .themes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
      .th{display:flex;flex-direction:column;gap:8px;padding:8px 8px 12px;border-radius:22px;background:var(--_chip);border:1.5px solid transparent;cursor:pointer;font:inherit;color:inherit;text-align:left;transition:border-color .25s,transform .15s}
      .th[aria-pressed="true"]{border-color:var(--_accent)}.th:active{transform:scale(.98)}.th:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
      .sample{height:64px;border-radius:15px;position:relative;overflow:hidden;border:1px solid var(--_stroke)}
      .sample::after{content:'';position:absolute;left:10px;right:34%;bottom:10px;height:16px;border-radius:8px;background:rgba(255,255,255,.28);backdrop-filter:blur(6px);border:1px solid rgba(255,255,255,.35)}
      .th b{font-size:14px;padding:0 4px}.th span{font-size:12px;padding:0 4px;line-height:1.3}
      .rec{font-size:11px;font-weight:700;padding:2px 7px;border-radius:999px;background:var(--_accent);color:var(--_accentT);margin-left:4px;vertical-align:1px}
      label.f{display:flex;flex-direction:column;gap:6px;font-size:12px;font-weight:700;color:var(--_muted)}
      input{font:inherit;font-size:15px;font-weight:600;color:var(--_text);background:var(--_chip);border:1px solid var(--_stroke);border-radius:16px;padding:12px 14px;outline:none;transition:border-color .2s}
      input:focus{border-color:var(--_accent)}
      .url{font-size:12px;font-weight:600}
      .views{display:flex;flex-wrap:wrap;gap:6px}
      .views span{display:flex;align-items:center;gap:6px;padding:6px 12px 6px 8px;border-radius:999px;background:var(--_chip);font-size:13px;font-weight:600}
      .views ha-icon{--mdc-icon-size:16px}
      .acts{display:flex;gap:8px;justify-content:space-between;align-items:center;flex-wrap:wrap}
      .acts .r{display:flex;gap:8px;margin-left:auto}
      .btn{font:inherit;font-size:14px;font-weight:700;border:1px solid var(--_stroke);border-radius:999px;padding:12px 20px;cursor:pointer;background:var(--_btn);color:var(--_btnT);
        display:inline-flex;align-items:center;gap:8px;transition:transform .15s,background .25s,opacity .25s}
      .btn ha-icon{--mdc-icon-size:18px}.btn:active{transform:scale(.97)}.btn:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
      .btn.p{background:var(--_accent);color:var(--_accentT);border-color:transparent;box-shadow:0 8px 24px -10px var(--_accent)}
      .btn.g{background:none;border-color:transparent;padding-left:6px;padding-right:6px;color:var(--_muted)}
      .btn[disabled]{opacity:.45;pointer-events:none}
      .center{align-items:center;text-align:center}
      .spin8{width:42px;height:42px;border-radius:50%;border:3px solid var(--_chip);border-top-color:var(--_accent);animation:gc-spin 1s linear infinite}
      .check{width:64px;height:64px}.check circle{fill:none;stroke:var(--_accent);stroke-width:2.5;stroke-dasharray:180;stroke-dashoffset:180;animation:as-draw .7s ease-out forwards}
      .check path{fill:none;stroke:var(--_accent);stroke-width:3;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:40;stroke-dashoffset:40;animation:as-draw .45s .45s ease-out forwards}
      @keyframes as-draw{to{stroke-dashoffset:0}}
      .err{color:var(--_heatI)}`;
    }

    template() {
      this._init();
      const e = this._etape;
      const prog = e ? `<div class="prog" aria-hidden="true">${ETAPES.slice(1).map((_, i) => `<i class="${i < e ? 'on' : ''}"></i>`).join('')}</div>` : '';
      const corps = this._statut ? this.tStatut() : [this.t0, this.t1, this.t2, this.t3][e].call(this);
      return `<div class="card">${this._statut === 'ok' ? '' : prog}<div class="step" role="group" aria-label="${esc(this._statut ? 'Création' : `Étape ${e + 1} sur 4 : ${ETAPES[e]}`)}">${corps}</div></div>`;
    }
    titre(eyebrow, h, p) { return `<div><div class="eyebrow">${esc(eyebrow)}</div><h2>${esc(h)}</h2></div>${p ? `<p class="m">${p}</p>` : ''}`; }
    acts(gauche, droite) { return `<div class="acts">${gauche || '<span></span>'}<div class="r">${droite}</div></div>`; }

    /* 1. Bienvenue */
    t0() {
      const liste = this._liste();
      const pieces = liste.filter((p) => p.id !== '_autres');
      const somme = (k) => liste.reduce((n, p) => n + p[k].length, 0);
      const stats = [
        ['mdi:floor-plan', pieces.length, pieces.length > 1 ? 'pièces' : 'pièce'],
        ['mdi:lightbulb-group-outline', somme('lumieres'), 'lumières'],
        ['mdi:window-shutter', somme('volets'), 'volets'],
        ['mdi:thermometer', liste.reduce((n, p) => n + p.capteurs.length + p.autres.length + (p.temperature ? 1 : 0) + (p.humidite ? 1 : 0) + p.climat.length, 0), 'capteurs'],
      ].filter(([, n], i) => n || i === 0);
      const nom = this._hass.user && this._hass.user.name;
      const vide = !liste.length;
      return `<div class="hero">${icon('mdi:creation-outline')}</div>
        ${this.titre('Assistant de démarrage', nom ? `Bonjour ${nom}, créons ton tableau de bord` : 'Créons ton tableau de bord',
          vide ? "Je n'ai trouvé aucun appareil pour l'instant. Ajoute tes appareils dans Home Assistant, puis reviens ici."
            : `J'ai trouvé <b>${this._det.total} appareils</b>${pieces.length ? ` répartis dans <b>${pieces.length} ${pieces.length > 1 ? 'pièces' : 'pièce'}</b>` : ''}. En trois choix, ton tableau de bord Glass sera prêt.`)}
        ${vide ? '' : `<div class="stats">${stats.map(([ic, n, l]) => `<div class="stat"><div class="ic">${icon(ic)}</div><div><b>${n}</b><span class="m">${l}</span></div></div>`).join('')}</div>`}
        ${this.acts('', `<button class="btn p" data-go="1" ${vide ? 'disabled' : ''}>Commencer ${icon('mdi:arrow-right')}</button>`)}`;
    }

    /* 2. Pièces */
    t1() {
      const liste = this._liste();
      const act = this._choix.actives;
      const rows = liste.map((p) => {
        const on = act.has(p.id);
        const t = p.temperature && this.st(p.temperature);
        const info = [resumePiece(p), t && `${num(t.state, 1)}°`].filter(Boolean).join(' · ');
        return `<button class="row ${on ? '' : 'off'}" data-p="${esc(p.id)}" role="switch" aria-checked="${on}">
          <div class="ic">${icon(p.icone)}</div><div class="t"><div class="name">${esc(p.nom)}</div><div class="lbl m">${esc(info)}</div></div><span class="sw"></span></button>`;
      }).join('');
      const n = liste.filter((p) => act.has(p.id)).length;
      const sans = this._det.pieces.length && nbAppareils(this._det.sansPiece);
      return `${this.titre('Étape 1 sur 3', 'Quelles pièces afficher ?', 'Chaque pièce aura sa propre page, et une carte sur l’accueil.')}
        <div class="rows">${rows}</div>
        ${sans ? `<div class="hint">${icon('mdi:information-outline')}<span class="m">${nbAppareils(this._det.sansPiece)} appareils n’ont pas de pièce. Attribue-leur une pièce dans Paramètres › Zones et pièces pour mieux les ranger.</span></div>` : ''}
        ${this.acts('<button class="btn g" data-go="0">Retour</button>', `<button class="btn p" data-go="2" ${n ? '' : 'disabled'}>Continuer ${icon('mdi:arrow-right')}</button>`)}`;
    }

    /* 3. Style */
    t2() {
      const c = this._choix;
      const installes = this._hass.themes && this._hass.themes.themes;
      const manque = installes && !installes[c.theme];
      return `${this.titre('Étape 2 sur 3', 'Choisis ton style', '')}
        <div class="themes" role="group" aria-label="Thème">${THEMES_ASSISTANT.map(([id, nom, desc, bg]) => `<button class="th" data-th="${id}" aria-pressed="${c.theme === id}">
          <div class="sample" style="background:${bg}"></div><b>${nom}${id === 'Glass Auto' ? '<span class="rec">Conseillé</span>' : ''}</b><span class="m">${desc}</span></button>`).join('')}</div>
        ${manque ? `<div class="hint">${icon('mdi:palette-outline')}<span class="m">Les thèmes Glass ne sont pas encore installés : le tableau de bord gardera ton thème actuel jusqu’à leur installation (voir le guide).</span></div>` : ''}
        <label class="f">Nom du tableau de bord<input id="titre" value="${esc(c.titre)}" maxlength="40" autocomplete="off"></label>
        <div class="url m">Adresse : /<span id="url">${esc(c.url)}</span></div>
        ${this.acts('<button class="btn g" data-go="1">Retour</button>', `<button class="btn p" data-go="3">Continuer ${icon('mdi:arrow-right')}</button>`)}`;
    }

    /* 4. Récapitulatif */
    t3() {
      const cfg = this._config2();
      const nbCards = cfg.views.reduce((n, v) => n + v.cards[0].cards.length - 1, 0);
      const theme = THEMES_ASSISTANT.find(([id]) => id === this._choix.theme);
      const admin = !this._hass.user || this._hass.user.is_admin !== false;
      return `${this.titre('Étape 3 sur 3', 'Tout est prêt', `Le tableau de bord <b>${esc(this._choix.titre)}</b> aura ${cfg.views.length} pages et ${nbCards} cartes, avec le thème ${esc(theme ? theme[1] : this._choix.theme)}.`)}
        <div class="views">${cfg.views.map((v) => `<span>${icon(v.icon)}${esc(v.title)}</span>`).join('')}</div>
        ${admin ? '' : `<div class="hint">${icon('mdi:shield-account-outline')}<span class="m">Seul un administrateur peut créer un tableau de bord. Tu peux copier sa configuration et la transmettre.</span></div>`}
        ${this.acts('<button class="btn g" data-go="2">Retour</button>', `<button class="btn" data-copier>${icon('mdi:content-copy')}<span>YAML</span></button>
          <button class="btn p" data-creer ${admin ? '' : 'disabled'}>Créer ${icon('mdi:check')}</button>`)}`;
    }

    tStatut() {
      const s = this._statut;
      if (s === 'travail') return `<div class="step center"><div class="spin8"></div><p class="m">Création de ton tableau de bord…</p></div>`;
      if (s === 'conflit') {
        return `${this.titre('Adresse déjà prise', 'Ce tableau de bord existe déjà', `Un tableau de bord utilise déjà l’adresse <b>/${esc(this._choix.url)}</b>. Tu peux remplacer son contenu ou choisir un autre nom.`)}
          ${this.acts('<button class="btn g" data-go="2">Changer le nom</button>', '<button class="btn p" data-remplacer>Remplacer</button>')}`;
      }
      if (s === 'erreur') {
        return `${this.titre('Oups', 'La création n’a pas abouti', `<span class="err">${esc(this._erreur)}</span>`)}
          ${this.acts('<button class="btn g" data-go="3">Retour</button>', `<button class="btn" data-copier>${icon('mdi:content-copy')}<span>Copier le YAML</span></button>`)}`;
      }
      return `<div class="step center"><svg class="check" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28"/><path d="M21 33l7 7 15-16"/></svg>
        <div><h2>Ton tableau de bord est prêt</h2></div><p class="m">Il apparaît aussi dans la barre latérale, sous le nom « ${esc(this._choix.titre)} ».</p>
        <button class="btn p" data-ouvrir>Ouvrir ${icon('mdi:arrow-right')}</button></div>`;
    }

    bind() {
      const $ = (s) => this.shadowRoot.querySelectorAll(s);
      const aller = (e) => { this._etape = e; this._statut = null; this._render(); };
      $('[data-go]').forEach((b) => b.addEventListener('click', () => aller(Number(b.dataset.go))));
      $('[data-p]').forEach((b) => b.addEventListener('click', () => {
        const a = this._choix.actives; const id = b.dataset.p;
        if (a.has(id)) a.delete(id); else a.add(id);
        const on = a.has(id);
        b.classList.toggle('off', !on); b.setAttribute('aria-checked', String(on));
        const n = this._liste().filter((p) => a.has(p.id)).length;
        const suiv = this.shadowRoot.querySelector('[data-go="2"]'); if (suiv) suiv.disabled = !n;
      }));
      $('[data-th]').forEach((b) => b.addEventListener('click', () => { this._choix.theme = b.dataset.th; this._render(); }));
      const titre = this.shadowRoot.getElementById('titre');
      if (titre) {
        titre.addEventListener('input', () => {
          this._choix.titre = titre.value.trim() || 'Maison';
          this._choix.url = slug(this._choix.titre);
          this.shadowRoot.getElementById('url').textContent = this._choix.url;
        });
      }
      $('[data-copier]').forEach((b) => b.addEventListener('click', async () => {
        const lbl = b.querySelector('span');
        try { await navigator.clipboard.writeText(tableauEnYaml(this._config2())); if (lbl) lbl.textContent = 'Copié'; } catch (err) { if (lbl) lbl.textContent = 'Copie impossible'; }
      }));
      $('[data-creer]').forEach((b) => b.addEventListener('click', () => this.creer(false)));
      $('[data-remplacer]').forEach((b) => b.addEventListener('click', () => this.creer(true)));
      $('[data-ouvrir]').forEach((b) => b.addEventListener('click', () => navigate(`/${this._choix.url}/accueil`)));
    }

    async creer(remplacer) {
      const h = this._hass; const url = this._choix.url;
      this._statut = 'travail'; this._render();
      try {
        const liste = await h.callWS({ type: 'lovelace/dashboards/list' });
        const existant = (liste || []).find((d) => d.url_path === url);
        if (existant && existant.mode === 'yaml') throw new Error(`Le tableau de bord /${url} est géré en YAML : choisis un autre nom.`);
        if (existant && !remplacer) { this._statut = 'conflit'; this._render(); return; }
        if (!existant) {
          await h.callWS({ type: 'lovelace/dashboards/create', url_path: url, title: this._choix.titre, icon: 'mdi:home-variant-outline',
            show_in_sidebar: true, require_admin: false, mode: 'storage', ...(url.includes('-') ? {} : { allow_single_word: true }) });
        }
        await h.callWS({ type: 'lovelace/config/save', url_path: url, config: this._config2() });
        this._statut = 'ok';
      } catch (err) {
        this._statut = 'erreur';
        this._erreur = (err && (err.message || err.code)) || 'Erreur inconnue';
      }
      this._render();
    }
  }

  /* ------------------------------------------------------------------ */
  /* Éditeur visuel                                                      */
  /* ------------------------------------------------------------------ */
  /* Chaque card a un formulaire Home Assistant (ha-form) qui couvre toutes ses options :
     plus besoin de l'éditeur YAML. Les listes (badges, lignes, boutons…) utilisent le
     sélecteur « objet » de Home Assistant : une liste d'éléments qu'on ajoute, modifie,
     réordonne et supprime. Les valeurs par défaut intelligentes (voir SUGGEST) remplissent
     les champs encore vides à partir de la pièce ou de l'appareil choisi. */
  const sel = (name, selector, extra = {}) => ({ name, selector, ...extra });
  const E = (name, domain, extra = {}) => sel(name, { entity: domain ? { domain, ...extra } : { ...extra } });
  const T = (name) => sel(name, { text: {} });
  const I = (name) => sel(name, { icon: {} });
  const B = (name) => sel(name, { boolean: {} });
  const N = (name, min, max, step = 1, unit) => sel(name, { number: { min, max, step, mode: 'box', unit_of_measurement: unit } });
  const G = (fields) => ({ type: 'grid', name: '', schema: fields });
  /* Section repliable ; flatten : ses champs restent au premier niveau de la configuration */
  const X = (name, title, schema, icon) => ({ type: 'expandable', name, title, flatten: true, icon, schema });
  const ACTIONS = [G([sel('tap_action', { ui_action: {} }), sel('hold_action', { ui_action: {} })])];
  const SELECT = (options, extra = {}) => ({ select: { mode: 'dropdown', options, ...extra } });
  /* Champ d'un élément de liste (sélecteur objet) */
  const F = (label, selector, extra = {}) => ({ label, selector, ...extra });
  const LIST = (name, fields, extra = {}) => sel(name, { object: { multiple: true, fields, ...extra } });
  const ACTION_FIELDS = { tap_action: F('Action au toucher', { ui_action: {} }), hold_action: F("Action à l'appui long", { ui_action: {} }) };
  /* Place de la card dans une grille glass-layout-card */
  const SPAN = X('grille', 'Place dans la grille Glass', [G([N('span', 1, 6), N('mobile_span', 1, 4), N('row_span', 1, 6)])], 'mdi:view-grid-outline');

  const LABELS = {
    entity: 'Entité', name: 'Nom', icon: 'Icône', title: 'Titre', subtitle: 'Sous-titre (remplace la salutation)', home_path: "Lien de l'icône",
    greeting: 'Salutation fixe', label: 'Libellé au-dessus du nom', image: "Image d'appareil (URL)", height: 'Hauteur (px)', slider: 'Glisser pour régler',
    controls: 'Boutons + / −', step: 'Pas de la consigne (°C)',
    show_hourly: 'Prévisions horaires', show_daily: 'Prévisions sur plusieurs jours', days: 'Nombre de jours', hours: 'Nombre d’heures',
    show_curve: 'Courbe de température', compact: 'Version compacte', large_art: 'Grande pochette',
    area: 'Pièce Home Assistant (remplit le reste)', temperature: 'Capteur de température', humidity: "Capteur d'humidité",
    active_entity: 'Entité qui teinte la carte (présence…)', navigation_path: 'Vue de la pièce (ex. /maison/salon)', buttons: 'Boutons rapides',
    info: 'Infos supplémentaires', scenes: 'Scènes et scripts', secondary_entity: 'Entité secondaire', secondary_name: 'Nom secondaire', bars: 'Nombre de barres',
    graph_height: 'Hauteur du graphique (px)', chips: 'Pastilles', scroll: 'Défilement horizontal', badges: 'Badges',
    auto: 'Détection automatique', open_minutes: 'Alerte ouverture après (min)', battery_threshold: 'Seuil batterie faible (%)',
    batteries: 'Surveiller les batteries', battery_exclude: 'Batteries à ignorer', show_empty: 'Afficher « Tout va bien » sans alerte',
    empty_message: 'Message quand tout va bien', max: 'Alertes visibles avant « + autres »', exclude: 'Entités à ignorer', alerts: 'Alertes personnalisées',
    tap_action: 'Action au toucher', hold_action: "Action à l'appui long", floating: 'Barre flottante', items: 'Boutons de navigation',
    lines: 'Lignes', walk_minutes: "Temps de marche jusqu'à l'arrêt", count: 'Départs affichés par ligne',
    span: 'Largeur (colonnes)', mobile_span: 'Largeur sur mobile', row_span: 'Hauteur (rangées)',
    columns: 'Colonnes (grand écran)', mobile_columns: 'Colonnes (mobile)', gap: 'Espacement (px)', breakpoint: 'Passage en mobile sous (px)',
    max_width: 'Largeur maximale (px)', padding: 'Marges (CSS, ex. 16px 16px 110px)',
    sunny: 'Ensoleillé', 'sunny-night': 'Nuit claire', partlycloudy: 'Partiellement nuageux', 'partlycloudy-night': 'Nuageux, la nuit', cloudy: 'Nuageux',
    rainy: 'Pluie', pouring: 'Averses', snowy: 'Neige', fog: 'Brouillard', lightning: 'Orage', windy: 'Vent', default: 'Autres cas',
  };
  /* Retire les champs vides ; « items » (navigation) et « cards » (mise en page) restent, même vides, car ils sont obligatoires */
  const clean = (o) => Object.fromEntries(Object.entries(o).filter(([k, x]) => x !== '' && x !== undefined && x !== null && !(Array.isArray(x) && !x.length && !['items', 'cards'].includes(k))));
  const opts = (pairs) => pairs.map(([value, label]) => ({ value, label }));
  const MODE_OPTS = opts([['metro', 'Métro'], ['rer', 'RER'], ['transilien', 'Train Transilien'], ['tram', 'Tram'], ['bus', 'Bus']]);
  const DOMAIN_OPTS = opts([['light', 'Lumières allumées'], ['person', 'Personnes présentes'], ['media_player', 'Médias en lecture'], ['lock', 'Serrures ouvertes'],
    ['cover', 'Volets ouverts'], ['switch', 'Prises allumées'], ['climate', 'Chauffages actifs'], ['fan', 'Ventilateurs en marche'],
    ['binary_sensor', 'Capteurs actifs'], ['vacuum', 'Aspirateurs en marche']]);
  const SEV_OPTS = opts([['critical', 'Critique (rouge)'], ['warning', 'Attention (orange)'], ['info', 'Information (bleu)']]);
  const BADGE_COLOR_OPTS = opts([['warn', 'Orange (alerte)'], ['ok', 'Vert']]);
  const WEATHER_IMAGES = ['sunny', 'sunny-night', 'partlycloudy', 'partlycloudy-night', 'cloudy', 'rainy', 'pouring', 'snowy', 'fog', 'lightning', 'windy', 'default'];
  const BUTTON_DOMAINS = ['light', 'fan', 'media_player', 'cover', 'switch', 'lock', 'climate', 'vacuum', 'input_boolean', 'scene', 'script'];

  /* Listes simples ⇄ listes d'objets : « light.x » devient { entity: light.x } dans le formulaire,
     et redevient une simple chaîne s'il n'a aucun autre réglage (YAML plus court). */
  const asObjects = (list) => (list || []).map((x) => (typeof x === 'string' ? { entity: x } : x));
  const asCompact = (list) => (list || []).map((x) => (x && Object.keys(x).length === 1 && x.entity ? x.entity : x));

  /* ------------------------------------------------------------------ */
  /* Valeurs par défaut intelligentes                                     */
  /* ------------------------------------------------------------------ */
  /* Registres de Home Assistant (hass.entities, hass.devices, hass.areas) : pièce et appareil de chaque entité. */
  const reg = (hass, id) => (hass.entities && hass.entities[id]) || {};
  const areaOf = (hass, id) => { const e = reg(hass, id); return e.area_id || (e.device_id && hass.devices && hass.devices[e.device_id] || {}).area_id || null; };
  const deviceOf = (hass, id) => reg(hass, id).device_id || null;
  const visible = (hass, id) => { const e = reg(hass, id); return !e.hidden && !e.entity_category; };
  const dcOf = (hass, id) => (hass.states[id] && hass.states[id].attributes.device_class) || '';
  const find = (hass, test) => Object.keys(hass.states).filter((id) => visible(hass, id) && test(id));
  const inArea = (hass, area) => (id) => areaOf(hass, id) === area;
  const onDevice = (hass, dev) => (id) => !!dev && deviceOf(hass, id) === dev;
  const sensorOf = (dc) => (hass, id) => domainOf(id) === 'sensor' && dcOf(hass, id) === dc;

  const SUGGEST = {
    /* Pièce : choisir la pièce Home Assistant remplit nom, icône, capteurs, présence et boutons */
    'glass-room-card': (hass, next, old) => {
      if (!next.area || next.area === old.area) return next;
      const area = (hass.areas || {})[next.area] || {};
      const here = inArea(hass, next.area);
      const first = (test) => find(hass, (id) => here(id) && test(id))[0];
      const out = { ...next };
      if (!out.name && area.name) out.name = area.name;
      if (!out.icon && area.icon) out.icon = area.icon;
      if (!out.temperature) out.temperature = (area.temperature_entity_id) || first((id) => sensorOf('temperature')(hass, id));
      if (!out.humidity) out.humidity = (area.humidity_entity_id) || first((id) => sensorOf('humidity')(hass, id));
      if (!out.active_entity) out.active_entity = first((id) => domainOf(id) === 'binary_sensor' && ['occupancy', 'presence', 'motion'].includes(dcOf(hass, id)));
      if (!(out.buttons || []).length) {
        const rank = (id) => ['light', 'media_player', 'fan', 'cover', 'climate', 'switch'].indexOf(domainOf(id));
        out.buttons = find(hass, (id) => here(id) && rank(id) >= 0).sort((a, b) => rank(a) - rank(b)).slice(0, 4).map((entity) => ({ entity }));
      }
      return out;
    },
    /* Tuile : le nom de la pièce de l'appareil devient le libellé (« Salon ») */
    'glass-tile-card': (hass, next, old) => {
      if (!next.entity || next.entity === old.entity || next.label) return next;
      const area = (hass.areas || {})[areaOf(hass, next.entity)];
      return area ? { ...next, label: area.name } : next;
    },
    /* Graphique : un capteur de puissance propose l'énergie du même appareil, et inversement */
    'glass-graph-card': (hass, next, old) => {
      if (!next.entity || next.entity === old.entity || next.secondary_entity) return next;
      const want = { power: 'energy', energy: 'power', temperature: 'humidity', humidity: 'temperature' }[dcOf(hass, next.entity)];
      if (!want) return next;
      const dev = deviceOf(hass, next.entity);
      const same = find(hass, (id) => id !== next.entity && onDevice(hass, dev)(id) && sensorOf(want)(hass, id))[0]
        || (want === 'energy' ? find(hass, (id) => sensorOf('energy')(hass, id))[0] : null);
      return same ? { ...next, secondary_entity: same } : next;
    },
    /* Transports : pour chaque ligne, le capteur de perturbations et le nom de l'arrêt viennent du même appareil IDFM */
    'glass-transport-card': (hass, next, old) => {
      const before = old.lines || [];
      const lines = (next.lines || []).map((l, i) => {
        if (!l.entity || (before[i] && before[i].entity === l.entity)) return l;
        const out = { ...l };
        const dev = deviceOf(hass, l.entity);
        if (!out.traffic) out.traffic = find(hass, (id) => domainOf(id) === 'binary_sensor' && onDevice(hass, dev)(id))[0];
        if (!out.stop && dev && hass.devices && hass.devices[dev]) out.stop = hass.devices[dev].name_by_user || hass.devices[dev].name;
        return Object.fromEntries(Object.entries(out).filter(([, v]) => v));
      });
      return { ...next, lines };
    },
  };

  /* Propositions dans le sélecteur de cards de Home Assistant (« Communauté ») quand on choisit une entité */
  const suggestCard = (hass, id) => {
    const d = domainOf(id); const dc = dcOf(hass, id);
    if (d === 'weather') return { config: { type: 'custom:glass-weather-card', entity: id } };
    if (d === 'media_player') return [{ label: 'Lecteur', config: { type: 'custom:glass-media-card', entity: id } }, { label: 'Tuile', config: { type: 'custom:glass-tile-card', entity: id } }];
    if (['light', 'switch', 'fan', 'cover', 'lock', 'climate', 'vacuum', 'input_boolean'].includes(d)) return { config: { type: 'custom:glass-tile-card', entity: id } };
    if (d === 'sensor' && /^sensor\.idfm_.*_\d+$/.test(id)) return { config: { type: 'custom:glass-transport-card', lines: [{ entity: id }] } };
    if (d === 'sensor' && ['power', 'energy', 'temperature', 'humidity', 'carbon_dioxide', 'water', 'gas'].includes(dc)) {
      return [{ label: 'Graphique', config: { type: 'custom:glass-graph-card', entity: id } }, { label: 'Tuile', config: { type: 'custom:glass-tile-card', entity: id } }];
    }
    if (d === 'sensor' || d === 'binary_sensor') return { config: { type: 'custom:glass-tile-card', entity: id } };
    return null;
  };

  /* ------------------------------------------------------------------ */
  /* Formulaires                                                         */
  /* ------------------------------------------------------------------ */
  const EDITORS = {
    'glass-header-card': {
      schema: [G([T('title'), I('icon')]), G([T('subtitle'), T('name')]), T('home_path'),
        LIST('badges', {
          domain: F('Compter un type (ou choisir une entité)', SELECT(DOMAIN_OPTS)),
          entity: F('Entité', { entity: {} }),
          icon: F('Icône', { icon: {} }),
          color: F('Couleur du compteur', SELECT(BADGE_COLOR_OPTS)),
          show_state: F("Afficher l'état de l'entité", { boolean: {} }, { default: true }),
          hide_if_zero: F('Masquer à zéro', { boolean: {} }, { default: true }),
          ...ACTION_FIELDS,
        }),
        X('actions', 'Action au toucher', [sel('tap_action', { ui_action: {} })], 'mdi:gesture-tap'), SPAN],
    },
    'glass-weather-card': {
      schema: [E('entity', 'weather'), G([T('name'), N('height', 150, 600, 10, 'px')]), G([B('show_hourly'), B('show_curve'), B('show_daily'), B('compact')]),
        G([N('hours', 2, 12), N('days', 1, 7)]),
        { type: 'expandable', name: 'images', title: 'Vos propres photos par météo (URL, ex. /local/meteo/soleil.jpg)', icon: 'mdi:image-outline', schema: [G(WEATHER_IMAGES.map(T))] },
        X('actions', 'Actions', ACTIONS, 'mdi:gesture-tap'), SPAN],
      fromForm: (v) => ({ ...v, images: v.images && Object.keys(v.images).filter((k) => v.images[k]).length ? Object.fromEntries(Object.entries(v.images).filter(([, x]) => x)) : undefined }),
    },
    'glass-media-card': { schema: [E('entity', 'media_player'), G([T('name'), I('icon')]), B('large_art'), X('actions', 'Actions', ACTIONS, 'mdi:gesture-tap'), SPAN] },
    'glass-tile-card': {
      schema: [E('entity'), G([T('name'), I('icon')]), G([T('label'), N('height', 90, 300, 5, 'px')]), T('image'), G([B('slider'), B('controls')]), N('step', 0.1, 2, 0.1, '°C'),
        X('actions', 'Actions', ACTIONS, 'mdi:gesture-tap'), SPAN],
    },
    'glass-room-card': {
      schema: [sel('area', { area: {} }), G([T('name'), I('icon')]),
        G([E('temperature', 'sensor', { device_class: 'temperature' }), E('humidity', 'sensor', { device_class: 'humidity' })]),
        E('active_entity', 'binary_sensor'), T('navigation_path'),
        LIST('buttons', {
          entity: F('Appareil', { entity: { domain: BUTTON_DOMAINS } }, { required: true }),
          name: F('Nom', { text: {} }),
          icon: F('Icône', { icon: {} }),
          ...ACTION_FIELDS,
        }, { label_field: 'entity', description_field: 'name' }),
        sel('info', { entity: { multiple: true } }),
        X('actions', 'Actions', ACTIONS, 'mdi:gesture-tap'), SPAN],
      toForm: (c) => ({ ...c, buttons: asObjects(c.buttons), info: [].concat(c.info || []) }),
      fromForm: (v) => ({ ...v, buttons: asCompact(v.buttons) }),
    },
    'glass-scenes-card': {
      schema: [T('title'),
        LIST('scenes', {
          entity: F('Scène ou script', { entity: { domain: ['scene', 'script', 'button', 'input_button'] } }, { required: true }),
          name: F('Nom', { text: {} }),
          icon: F('Icône', { icon: {} }),
          tap_action: ACTION_FIELDS.tap_action,
        }, { label_field: 'entity', description_field: 'name' }), SPAN],
      toForm: (c) => ({ ...c, scenes: asObjects(c.scenes) }),
      fromForm: (v) => ({ ...v, scenes: asCompact(v.scenes) }),
    },
    'glass-graph-card': {
      schema: [E('entity', 'sensor'), G([T('name'), I('icon')]), G([E('secondary_entity', 'sensor'), T('secondary_name')]),
        G([N('hours', 1, 168, 1, 'h'), N('bars', 6, 96), N('graph_height', 30, 200, 5, 'px')]), X('actions', 'Actions', ACTIONS, 'mdi:gesture-tap'), SPAN],
    },
    'glass-chips-card': {
      schema: [
        LIST('chips', {
          domain: F('Résumé par type', SELECT(DOMAIN_OPTS)),
          temperature: F('Températures (plage min–max)', { entity: { multiple: true, domain: 'sensor', device_class: 'temperature' } }),
          entity: F('Ou une entité', { entity: {} }),
          name: F('Nom', { text: {} }),
          icon: F('Icône', { icon: {} }),
          none_label: F('Texte quand il y en a zéro', { text: {} }),
          ...ACTION_FIELDS,
        }),
        B('scroll'), SPAN],
    },
    'glass-alerts-card': {
      schema: [G([B('auto'), B('batteries')]), G([N('open_minutes', 0, 240, 1, 'min'), N('battery_threshold', 5, 50, 5, '%')]),
        G([B('show_empty'), N('max', 1, 10)]), T('empty_message'),
        sel('exclude', { entity: { multiple: true } }),
        sel('battery_exclude', { entity: { multiple: true, domain: 'sensor', device_class: 'battery' } }),
        LIST('alerts', {
          entity: F('Entité surveillée', { entity: {} }, { required: true }),
          state: F('État qui déclenche (ex. on, open)', { text: {} }),
          above: F('Ou valeur au-dessus de', { number: { mode: 'box', step: 'any' } }),
          below: F('Ou valeur en dessous de', { number: { mode: 'box', step: 'any' } }),
          for_minutes: F('Depuis au moins (min)', { number: { min: 0, max: 1440, mode: 'box', unit_of_measurement: 'min' } }),
          condition_entity: F('Seulement si cette entité…', { entity: {} }),
          condition_state: F('…est dans cet état', { text: {} }),
          message: F('Message', { text: {} }),
          secondary: F('Texte secondaire', { text: {} }),
          severity: F('Gravité', SELECT(SEV_OPTS), { default: 'warning' }),
          icon: F('Icône', { icon: {} }),
          action_label: F('Bouton : libellé (ex. Couper)', { text: {} }),
          action_run: F('Bouton : action', { ui_action: {} }),
        }, { label_field: 'message', description_field: 'entity' }), SPAN],
      /* « action: { label, action, … } » de la card ⇄ deux champs du formulaire */
      toForm: (c) => ({ ...c, alerts: (c.alerts || []).map(({ action, ...r }) => (action ? { ...r, action_label: action.label, action_run: (({ label, ...a }) => a)(action) } : r)) }),
      fromForm: (v) => ({ ...v, alerts: (v.alerts || []).map(({ action_label, action_run, ...r }) => (action_run && action_run.action ? { ...r, action: clean({ label: action_label, ...action_run }) } : r)) }),
    },
    'glass-transport-card': {
      schema: [T('title'), G([N('walk_minutes', 0, 30, 1, 'min'), N('count', 1, 5)]),
        LIST('lines', {
          entity: F('Capteur IDFM de la ligne (le premier, …_0)', { entity: { domain: 'sensor' } }, { required: true }),
          line: F('Ligne (14, A, T3a, 91…)', { text: {} }),
          mode: F('Type de transport (deviné si vide)', SELECT(MODE_OPTS)),
          stop: F('Arrêt (affiché)', { text: {} }),
          direction: F('Direction (sinon celle du capteur)', { text: {} }),
          destinations: F('Garder seulement ces destinations', { text: { multiple: true } }),
          traffic: F('Capteur de perturbations', { entity: { domain: 'binary_sensor' } }),
          color: F('Couleur de la ligne', { text: { type: 'color' } }),
          ...ACTION_FIELDS,
        }, { label_field: 'line', description_field: 'entity' }), SPAN],
      /* Une seule ligne écrite directement dans la carte (line, entity…) devient une liste d'une ligne */
      toForm: (c) => {
        if (c.lines) return c;
        const { type, title, walk_minutes, count, span, mobile_span, row_span, ...line } = c;
        return { type, title, walk_minutes, count, span, mobile_span, row_span, lines: line.entity || line.entities ? [line] : [] };
      },
      note: 'Choisissez le premier capteur de chaque ligne (…_0) : les suivants sont trouvés tout seuls, ainsi que le capteur de perturbations et le nom de l’arrêt quand ils viennent du même appareil.',
    },
    'glass-nav-card': {
      schema: [B('floating'),
        LIST('items', {
          name: F('Nom', { text: {} }),
          icon: F('Icône', { icon: {} }, { required: true }),
          path: F('Vue (ex. /maison/salon)', { text: {} }),
          entity: F('Entité liée (facultatif)', { entity: {} }),
          tap_action: ACTION_FIELDS.tap_action,
          hold_action: ACTION_FIELDS.hold_action,
        }, { label_field: 'name', description_field: 'path' })],
    },
    'glass-layout-card': {
      schema: [G([N('columns', 1, 8), N('mobile_columns', 1, 4)]), G([N('gap', 0, 40, 1, 'px'), N('breakpoint', 320, 1600, 10, 'px')]),
        G([N('max_width', 480, 2400, 10, 'px'), T('padding')])],
      cards: true,
      note: 'Ajoutez les cards de la grille ci-dessous. Leur largeur se règle dans chaque card Glass, section « Place dans la grille Glass ».',
    },
  };

  /* Valeurs par défaut des cards : affichées dans le formulaire (interrupteurs cochés, nombres remplis),
     mais retirées du YAML tant qu'elles ne sont pas modifiées. */
  const DEFAULTS = {
    'glass-weather-card': { show_hourly: true, show_curve: true, hours: 6, days: 3 },
    'glass-tile-card': { slider: true, controls: true, height: 150 },
    'glass-graph-card': { hours: 24, bars: 24 },
    'glass-alerts-card': { auto: true, batteries: true, open_minutes: 10, battery_threshold: 20, max: 3 },
    'glass-transport-card': { count: 3 },
    'glass-nav-card': { floating: true },
    'glass-layout-card': { columns: 4, mobile_columns: 2, gap: 14, breakpoint: 760, max_width: 1240 },
  };
  const withDefaults = (type, c) => ({ ...(DEFAULTS[type] || {}), ...c });
  const withoutDefaults = (type, c) => Object.fromEntries(Object.entries(c).filter(([k, x]) => !(DEFAULTS[type] && k in DEFAULTS[type] && DEFAULTS[type][k] === x)));

  let formLoaded = null;
  const loadHaForm = () => {
    if (customElements.get('ha-form') && customElements.get('ha-entity-picker')) return Promise.resolve();
    if (!formLoaded) {
      formLoaded = (async () => {
        try {
          const helpers = await window.loadCardHelpers();
          const card = await helpers.createCardElement({ type: 'tile', entity: 'sun.sun' });
          if (card && card.constructor.getConfigElement) await card.constructor.getConfigElement();
        } catch (e) { /* ignore */ }
      })();
    }
    return formLoaded;
  };
  /* Éditeur de cards imbriquées de Home Assistant (celui de la pile verticale), pour glass-layout-card */
  const loadStackEditor = async () => {
    try {
      const helpers = await window.loadCardHelpers();
      const stack = await helpers.createCardElement({ type: 'vertical-stack', cards: [] });
      return stack && stack.constructor.getConfigElement ? await stack.constructor.getConfigElement() : null;
    } catch (e) { return null; }
  };

  class GlassCardEditor extends HTMLElement {
    setConfig(config) {
      this._config = config;
      if (this._stack && this._stackCards !== config.cards) { this._stackCards = config.cards; this._stack.setConfig({ type: 'vertical-stack', cards: config.cards || [] }); }
      this._draw();
    }
    set hass(h) { this._hass = h; if (this._form) this._form.hass = h; if (this._stack) this._stack.hass = h; if (!this._form) this._draw(); }
    _emit(next) {
      this._config = next;
      this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: next }, bubbles: true, composed: true }));
    }
    async _draw() {
      if (!this._config || !this._hass || this._drawing) return;
      const def = EDITORS[this.cardType] || { schema: [] };
      if (!this._form) {
        this._drawing = true;
        await loadHaForm();
        this._drawing = false;
        if (!customElements.get('ha-form')) { this.innerHTML = '<p>Éditeur visuel indisponible : utilisez l’éditeur YAML.</p>'; return; }
        this.innerHTML = '';
        if (def.note) {
          const p = document.createElement('p');
          p.style.cssText = 'margin:0 0 12px;opacity:.7;font-size:13px';
          p.textContent = def.note;
          this.appendChild(p);
        }
        this._form = document.createElement('ha-form');
        this._form.computeLabel = (s) => s.title || LABELS[s.name] || s.name;
        this._form.addEventListener('value-changed', (ev) => {
          ev.stopPropagation();
          const v = ev.detail.value;
          const old = this._formData();
          const suggested = SUGGEST[this.cardType] ? SUGGEST[this.cardType](this._hass, v, old) : v;
          const next = def.fromForm ? def.fromForm(suggested, old) : { ...suggested };
          if (def.cards) next.cards = this._config.cards || [];
          this._emit(clean(withoutDefaults(this.cardType, { type: this._config.type, ...next })));
          this._form.data = this._formData();
        });
        this.appendChild(this._form);
        if (def.cards) {
          const stack = await loadStackEditor();
          if (stack) {
            stack.style.cssText = 'display:block;margin-top:16px';
            stack.hass = this._hass;
            this._stackCards = this._config.cards;
            stack.setConfig({ type: 'vertical-stack', cards: this._config.cards || [] });
            stack.addEventListener('config-changed', (ev) => {
              ev.stopPropagation();
              this._stackCards = ev.detail.config.cards || [];
              this._emit({ ...this._config, cards: this._stackCards });
            });
            this._stack = stack;
            this.appendChild(stack);
          }
        }
      }
      this._form.hass = this._hass;
      this._form.schema = def.schema;
      this._form.data = this._formData();
    }
    _formData() {
      const def = EDITORS[this.cardType] || {};
      return withDefaults(this.cardType, def.toForm ? def.toForm(this._config) : this._config);
    }
  }
  customElements.get('glass-card-editor') || customElements.define('glass-card-editor', GlassCardEditor);
  /* ------------------------------------------------------------------ */
  /* Liste des cards : générée depuis src/catalogue.mjs                  */
  /* ------------------------------------------------------------------ */
  const CARDS = [
    ["glass-header-card", GlassHeaderCard, "Glass · En-tête", "Salutation, titre et badges d'alerte"],
    ["glass-chips-card", GlassChipsCard, "Glass · Pastilles", "Résumés rapides : lumières allumées, présence, climat…"],
    ["glass-weather-card", GlassWeatherCard, "Glass · Météo", "Météo illustrée avec prévisions horaires et journalières"],
    ["glass-media-card", GlassMediaCard, "Glass · Média", "Lecteur multimédia avec pochette et volume"],
    ["glass-tile-card", GlassTileCard, "Glass · Tuile", "Lumière, serrure, thermostat, volet, prise ou capteur"],
    ["glass-room-card", GlassRoomCard, "Glass · Pièce", "Pièce avec température, humidité et boutons rapides"],
    ["glass-scenes-card", GlassScenesCard, "Glass · Scènes", "Raccourcis de scènes et scripts"],
    ["glass-graph-card", GlassGraphCard, "Glass · Graphique", "Valeur et historique en barres (énergie, température…)"],
    ["glass-alerts-card", GlassAlertsCard, "Glass · Alertes", "Bandeau d'alertes : fuites, fumée, portes ouvertes, batteries faibles…"],
    ["glass-transport-card", GlassTransportCard, "Glass · Transports", "Prochains départs : métro, RER, train, tram et bus (Île-de-France Mobilités)"],
    ["glass-nav-card", GlassNavCard, "Glass · Navigation", "Barre de navigation flottante entre les vues"],
    ["glass-setup-card", GlassSetupCard, "Glass · Assistant de démarrage", "Détecte tes pièces et appareils, puis crée un tableau de bord complet en quelques clics"],
    ["glass-layout-card", GlassLayoutCard, "Glass · Mise en page", "Grille responsive (mobile / desktop) pour composer une vue complète", false],
  ];

  /* ------------------------------------------------------------------ */
  /* Enregistrement                                                      */
  /* ------------------------------------------------------------------ */
  /* CARDS (la liste des cards) est générée juste avant ce module depuis src/catalogue.mjs */
  if (!GlassLayoutCard.getStubConfig) GlassLayoutCard.getStubConfig = () => ({ columns: 4, mobile_columns: 2, cards: [] });
  window.customCards = window.customCards || [];
  CARDS.forEach(([tag, cls, name, description, preview = true]) => {
    /* Une card peut porter son propre éditeur (static get editeur) : c'est ce que crée « npm run nouvelle-card » */
    if (cls.editeur && !EDITORS[tag]) {
      const { libelles, ...def } = cls.editeur;
      EDITORS[tag] = def;
      Object.entries(libelles || {}).forEach(([k, v]) => { if (!LABELS[k]) LABELS[k] = v; });
    }
    if (EDITORS[tag] && !cls.getConfigElement) {
      cls.getConfigElement = () => { const e = document.createElement('glass-card-editor'); e.cardType = tag; return e; };
    }
    if (!customElements.get(tag)) customElements.define(tag, cls);
    /* Proposée dans « Ajouter une carte » quand on part d'une entité (Home Assistant 2026.6+) */
    const getEntitySuggestion = (hass, id) => {
      const list = [].concat(suggestCard(hass, id) || []).filter((s) => s.config.type === `custom:${tag}`);
      return list.length ? list.map((s) => ({ ...s, label: name })) : null;
    };
    if (!window.customCards.some((c) => c.type === tag)) window.customCards.push({ type: tag, name, description, preview, getEntitySuggestion });
  });
  window.GlassCards = Object.assign(window.GlassCards || {}, { VERSION, weatherArt, stateLabel, openPopup });
  console.info(`%c GLASS-CARDS %c v${VERSION} `, 'background:#7cc4ff;color:#0c1322;font-weight:700;border-radius:4px 0 0 4px;padding:2px 4px', 'background:#1b2233;color:#fff;border-radius:0 4px 4px 0;padding:2px 4px');
})();
