import { openPopup } from '../details/popup.ts';
import { html, type TemplateResult } from 'lit';
import type { ActionConfig, Hass, HassEntity } from '../types.ts';
/* ------------------------------------------------------------------ */
/* Outils                                                              */
/* ------------------------------------------------------------------ */
export const esc = (v: unknown): string => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export { domainOf } from './domaine.ts';
import { domainOf } from './domaine.ts';
export const fire = (node: EventTarget, type: string, detail?: unknown) => node.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
export const num = (v: unknown, d = 0): string => {
  const n = Number(v);
  return Number.isFinite(n) ? n.toLocaleString('fr-FR', { maximumFractionDigits: d, minimumFractionDigits: 0 }) : (v as string);
};
/* Icône Material Design de Home Assistant */
export const icon = (name: string, cls = ''): TemplateResult => html`<ha-icon class=${cls} icon=${name}></ha-icon>`;

/* Icône de volet dessinée : le tablier descend réellement selon la position (0 = fermé, 100 = ouvert).
   Il part de sa position précédente (SHUT_PREV) et glisse jusqu'à la nouvelle (data-tf, appliqué après l'affichage). */
export const SHUT_PREV: Record<string, number> = {};
export const shutterIcon = Object.assign((id: string, pos: number, size = 22): TemplateResult => {
  id = `${id}:${size}:${shutterIcon.ctx || ''}`;
  const ty = -Math.round((Math.max(0, Math.min(100, pos)) / 100) * 15 * 10) / 10;
  const from = SHUT_PREV[id] ?? ty; SHUT_PREV[id] = ty;
  return html`<svg class="shut" viewBox="0 0 24 24" width=${size} height=${size} aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
    <rect x="3.5" y="3" width="17" height="18" rx="2"/><line x1="3.5" y1="5" x2="20.5" y2="5"/>
    <svg x="4.5" y="5" width="15" height="15" viewBox="4.5 5 15 15" overflow="hidden"><g class="slats" style="transform:translateY(${from}px)" data-tf="translateY(${ty}px)">
      <rect x="4.5" y="5" width="15" height="15" fill="currentColor" fill-opacity=".22" stroke="none"/><line x1="5" x2="19" y1="6.2" y2="6.2"/><line x1="5" x2="19" y1="8.7" y2="8.7"/><line x1="5" x2="19" y1="11.2" y2="11.2"/><line x1="5" x2="19" y1="13.7" y2="13.7"/><line x1="5" x2="19" y1="16.2" y2="16.2"/><line x1="5" x2="19" y1="18.7" y2="18.7"/></g></svg></svg>`;
}, { ctx: undefined as string | undefined });
export const isShutter = (st: HassEntity | undefined, cfgIcon?: string): boolean => !cfgIcon && st && domainOf(st.entity_id) === 'cover' && !['garage', 'gate', 'door'].includes(st.attributes.device_class);
export const coverPos = (st: HassEntity): number => (st.attributes.current_position != null ? st.attributes.current_position : ['open', 'opening'].includes(st.state) ? 100 : 0);
export const entIcon = (st: HassEntity | undefined, cfgIcon?: string, size?: number, ctx?: string): TemplateResult => { shutterIcon.ctx = ctx; return (isShutter(st, cfgIcon) ? shutterIcon(st.entity_id, coverPos(st), size) : icon(cfgIcon || defaultIcon(st))); };

export const navigate = (path: string | undefined, replace = false) => {
  if (!path) return;
  if (window.__glassDemo) { window.__glassDemo.navigate(path); return; }
  if (replace) history.replaceState(null, '', path); else history.pushState(null, '', path);
  fire(window, 'location-changed', { replace });
};

export const ACTIVE = new Set(['on', 'open', 'opening', 'unlocked', 'playing', 'home', 'heat', 'cool', 'heat_cool', 'auto', 'dry', 'fan_only', 'cleaning', 'jammed']);
export const isActive = (st: HassEntity | undefined): boolean => !!st && ACTIVE.has(st.state);

export const STATE_FR: Record<string, string> = {
  on: 'Allumé', off: 'Éteint', locked: 'Verrouillée', unlocked: 'Déverrouillée', locking: 'Verrouillage…',
  unlocking: 'Déverrouillage…', jammed: 'Bloquée', open: 'Ouvert', closed: 'Fermé', opening: 'Ouverture…',
  closing: 'Fermeture…', playing: 'En lecture', paused: 'En pause', idle: 'Inactif', standby: 'En veille',
  buffering: 'Chargement…', home: 'À la maison', not_home: 'Absent', unavailable: 'Indisponible', unknown: 'Inconnu',
  heat: 'Chauffage', cool: 'Climatisation', heat_cool: 'Auto', auto: 'Auto', dry: 'Déshumidification',
  fan_only: 'Ventilation', cleaning: 'Nettoyage', docked: 'À la base', returning: 'Retour à la base',
  above_horizon: 'Jour', below_horizon: 'Nuit',
};
export const BIN_FR: Record<string, [string, string]> = {
  door: ['Ouverte', 'Fermée'], garage_door: ['Ouverte', 'Fermée'], window: ['Ouverte', 'Fermée'], opening: ['Ouvert', 'Fermé'],
  motion: ['Mouvement', 'Calme'], occupancy: ['Occupé', 'Libre'], presence: ['Présent', 'Absent'],
  moisture: ['Fuite', 'Sec'], smoke: ['Fumée !', 'OK'], connectivity: ['Connecté', 'Déconnecté'],
  battery: ['Faible', 'OK'], lock: ['Déverrouillé', 'Verrouillé'], plug: ['Branché', 'Débranché'],
};
export const HVAC_ACTION_FR: Record<string, string> = { heating: 'Chauffe', cooling: 'Refroidit', idle: 'En attente', off: 'Éteint', drying: 'Sèche', fan: 'Ventile' };
export const WEATHER_FR: Record<string, string> = {
  'clear-night': 'Nuit claire', cloudy: 'Nuageux', exceptional: 'Exceptionnel', fog: 'Brouillard', hail: 'Grêle',
  lightning: 'Orageux', 'lightning-rainy': 'Orages et pluie', partlycloudy: 'Partiellement nuageux', pouring: 'Averses',
  rainy: 'Pluvieux', snowy: 'Neigeux', 'snowy-rainy': 'Neige et pluie', sunny: 'Ensoleillé', windy: 'Venteux', 'windy-variant': 'Venteux et nuageux',
};
export const WEATHER_ICON: Record<string, string> = {
  'clear-night': 'mdi:weather-night', cloudy: 'mdi:weather-cloudy', exceptional: 'mdi:alert-circle-outline', fog: 'mdi:weather-fog',
  hail: 'mdi:weather-hail', lightning: 'mdi:weather-lightning', 'lightning-rainy': 'mdi:weather-lightning-rainy',
  partlycloudy: 'mdi:weather-partly-cloudy', pouring: 'mdi:weather-pouring', rainy: 'mdi:weather-rainy', snowy: 'mdi:weather-snowy',
  'snowy-rainy': 'mdi:weather-snowy-rainy', sunny: 'mdi:weather-sunny', windy: 'mdi:weather-windy', 'windy-variant': 'mdi:weather-windy-variant',
};

export const stateLabel = (hass: Hass | undefined, st: HassEntity | undefined): string => {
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

export const defaultIcon = (st: HassEntity | undefined): string => {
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

export const DOMAIN_FR: Record<string, string> = {
  light: 'Lumière', switch: 'Appareil', fan: 'Ventilateur', lock: 'Serrure', cover: 'Volet', climate: 'Thermostat',
  media_player: 'Média', sensor: 'Capteur', binary_sensor: 'Capteur', person: 'Personne', vacuum: 'Aspirateur',
  input_boolean: 'Interrupteur', scene: 'Scène', script: 'Script',
};

export const toggleEntity = (hass: Hass, id: string) => {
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

export const TOGGLEABLE = new Set(['light', 'switch', 'fan', 'input_boolean', 'lock', 'cover', 'scene', 'script', 'button', 'input_button', 'media_player', 'vacuum', 'automation']);

export const runAction = (node: HTMLElement, hass: Hass, action: ActionConfig | undefined, entityId?: string) => {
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
export const bindPress = (el: HTMLElement, onTap?: (e: Event) => void, onHold?: () => void) => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let held = false;
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    held = false;
    el._slid = false;
    clearTimeout(timer);
    timer = setTimeout(() => { held = true; if (onHold) onHold(); }, 500);
  });
  el._cancelHold = () => clearTimeout(timer);
  el.addEventListener('pointerup', () => clearTimeout(timer));
  /* Le clic court part sur « click », pas sur « pointerup » : sur mobile, le
     navigateur envoie un « click » juste après « pointerup ». Si le panneau
     s'ouvrait dès « pointerup », ce clic tombait sur son fond et le refermait. */
  el.addEventListener('click', (e) => {
    if (!held && !el._slid && onTap) onTap(e);
  });
  ['pointerleave', 'pointercancel'].forEach((t) => el.addEventListener(t, () => clearTimeout(timer)));
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (onTap) onTap(e); }
  });
};
export const stop = (el: HTMLElement) => ['pointerdown', 'pointerup', 'click'].forEach((t) => el.addEventListener(t, (e) => e.stopPropagation()));

/* Entités d'un domaine dans l'état « actif » (pastilles et badges de l'en-tête) */
export const countMatching = (hass: Hass, def: { domain?: string; state?: string | string[]; entities?: string[] }): { ids: string[]; n: number } => {
  const dom = def.domain;
  const wanted: string[] = def.state ? ([] as string[]).concat(def.state) : ({
    light: ['on'], switch: ['on'], fan: ['on'], lock: ['unlocked', 'open', 'jammed'], cover: ['open', 'opening'], person: ['home'],
    media_player: ['playing'], binary_sensor: ['on'], climate: ['heat', 'cool', 'heat_cool', 'auto'],
  } as Record<string, string[]>)[dom] || ['on'];
  const ids = def.entities ? def.entities : Object.keys(hass.states).filter((id) => domainOf(id) === dom);
  return { ids, n: ids.filter((id) => hass.states[id] && wanted.includes(hass.states[id].state)).length };
};
