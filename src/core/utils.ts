import { openPopup } from '../details/popup.ts';
import { html, type TemplateResult } from 'lit';
import { askAction, confirmMode, riskOf, safeCall, type Call } from './confirm.ts';
import { locale, pct, t } from './i18n.ts';
import { lampIcon } from './device-names.ts';
import type { ActionConfig, Hass, HassEntity } from '../types.ts';
/* ------------------------------------------------------------------ */
/* Tools                                                               */
/* ------------------------------------------------------------------ */
export const esc = (v: unknown): string => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export { domainOf } from './domain.ts';
import { domainOf } from './domain.ts';
export const fire = (node: EventTarget, type: string, detail?: unknown) => node.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
export const num = (v: unknown, d = 0): string => {
  const n = Number(v);
  return Number.isFinite(n) ? n.toLocaleString(locale(), { maximumFractionDigits: d, minimumFractionDigits: 0 }) : (v as string);
};
/* Home Assistant Material Design icon */
export const icon = (name: string, cls = ''): TemplateResult => html`<ha-icon class=${cls} icon=${name}></ha-icon>`;

/* Drawn shutter icon: the curtain really comes down with the position (0 = closed, 100 = open).
   It starts from its previous position (SHUT_PREV) and slides to the new one (data-tf, applied after rendering). */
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
/** The device no longer answers: nothing says whether it is on, open or locked. ("unknown" isn't that: a button never pressed is unknown) */
export const isUnavailable = (st: HassEntity | undefined): boolean => st?.state === 'unavailable';
/** The icon of an entity; grey and struck through when the device no longer answers (.gone in styles.ts) */
export const stateIcon = (st: HassEntity | undefined, drawn?: string | TemplateResult): TemplateResult => {
  const ic = typeof drawn === 'object' ? drawn : icon(drawn || defaultIcon(st));
  return isUnavailable(st) ? html`<span class="gone">${ic}</span>` : ic;
};
/** Same, with the drawn shutter for the covers */
export const entIcon = (st: HassEntity | undefined, cfgIcon?: string, size?: number, ctx?: string): TemplateResult => { shutterIcon.ctx = ctx; return stateIcon(st, isShutter(st, cfgIcon) ? shutterIcon(st.entity_id, coverPos(st), size) : cfgIcon); };

export const navigate = (path: string | undefined, replace = false) => {
  if (!path) return;
  if (window.__glasshausDemo) { window.__glasshausDemo.navigate(path); return; }
  if (replace) history.replaceState(null, '', path); else history.pushState(null, '', path);
  fire(window, 'location-changed', { replace });
};

export const ACTIVE = new Set(['on', 'open', 'opening', 'unlocked', 'playing', 'home', 'heat', 'cool', 'heat_cool', 'auto', 'dry', 'fan_only', 'cleaning', 'jammed']);
export const isActive = (st: HassEntity | undefined): boolean => !!st && ACTIVE.has(st.state);

/* State texts, in English; t() gives the user's language (see i18n.ts) */
export const STATE_TEXT: Record<string, string> = {
  on: 'On', off: 'Off', locked: 'lock|Locked', unlocked: 'lock|Unlocked', locking: 'Locking…',
  unlocking: 'Unlocking…', jammed: 'lock|Jammed', open: 'Open', closed: 'Closed', opening: 'Opening…',
  closing: 'Closing…', playing: 'Playing', paused: 'Paused', idle: 'Idle', standby: 'Standby',
  buffering: 'Buffering…', home: 'Home', not_home: 'Away', unavailable: 'Unavailable', unknown: 'Unknown',
  heat: 'Heat', cool: 'Cool', heat_cool: 'Auto', auto: 'Auto', dry: 'Dry',
  fan_only: 'Fan only', cleaning: 'Cleaning', docked: 'Docked', returning: 'Returning to dock',
  disarmed: 'alarm|Disarmed', armed_home: 'Armed, someone home', armed_night: 'Armed for the night', armed_away: 'Armed, nobody home',
  armed_vacation: 'Armed for the vacation', arming: 'Arming…', triggered: 'Alarm triggered!',
  above_horizon: 'Day', below_horizon: 'Night',
};
/** Translated state text, or undefined if the state has none */
export const stateText = (s: string): string | undefined => (STATE_TEXT[s] ? t(STATE_TEXT[s]) : undefined);
const BINARY_TEXT: Record<string, [string, string]> = {
  door: ['door|Open', 'door|Closed'], garage_door: ['door|Open', 'door|Closed'], window: ['door|Open', 'door|Closed'], opening: ['Open', 'Closed'],
  motion: ['Motion', 'motion|Clear'], occupancy: ['Occupied', 'occupancy|Clear'], presence: ['Present', 'Away'],
  moisture: ['Leak', 'moisture|Dry'], smoke: ['Smoke!', 'OK'], connectivity: ['Connected', 'Disconnected'],
  battery: ['battery|Low', 'OK'], lock: ['binary|Unlocked', 'binary|Locked'], plug: ['Plugged in', 'Unplugged'],
};
const HVAC_ACTION_TEXT: Record<string, string> = { heating: 'Heating', cooling: 'Cooling', idle: 'hvac|Idle', off: 'Off', drying: 'Drying', fan: 'hvac|Fan' };
/** What a thermostat is doing right now (heating, idle…) */
export const hvacActionText = (action: string | undefined): string | undefined => (action && HVAC_ACTION_TEXT[action] ? t(HVAC_ACTION_TEXT[action]) : undefined);
const WEATHER_TEXT: Record<string, string> = {
  'clear-night': 'Clear night', cloudy: 'Cloudy', exceptional: 'Exceptional', fog: 'Fog', hail: 'Hail',
  lightning: 'Lightning', 'lightning-rainy': 'Lightning and rain', partlycloudy: 'Partly cloudy', pouring: 'Pouring',
  rainy: 'Rainy', snowy: 'Snowy', 'snowy-rainy': 'Snow and rain', sunny: 'Sunny', windy: 'Windy', 'windy-variant': 'Windy and cloudy',
};
/** Weather condition text */
export const weatherText = (condition: string): string => (WEATHER_TEXT[condition] ? t(WEATHER_TEXT[condition]) : condition);
export const WEATHER_ICON: Record<string, string> = {
  'clear-night': 'mdi:weather-night', cloudy: 'mdi:weather-cloudy', exceptional: 'mdi:alert-circle-outline', fog: 'mdi:weather-fog',
  hail: 'mdi:weather-hail', lightning: 'mdi:weather-lightning', 'lightning-rainy': 'mdi:weather-lightning-rainy',
  partlycloudy: 'mdi:weather-partly-cloudy', pouring: 'mdi:weather-pouring', rainy: 'mdi:weather-rainy', snowy: 'mdi:weather-snowy',
  'snowy-rainy': 'mdi:weather-snowy-rainy', sunny: 'mdi:weather-sunny', windy: 'mdi:weather-windy', 'windy-variant': 'mdi:weather-windy-variant',
};

export const stateLabel = (hass: Hass | undefined, st: HassEntity | undefined): string => {
  if (!st) return t('Not found');
  const d = domainOf(st.entity_id);
  const s = st.state;
  const unit = st.attributes.unit_of_measurement;
  if (d === 'light') return s === 'on' ? (st.attributes.brightness != null ? pct(Math.round(st.attributes.brightness / 2.55)) : t('light|On')) : s === 'off' ? t('light|Off') : (stateText(s) || s);
  if (d === 'binary_sensor') {
    const pair = BINARY_TEXT[st.attributes.device_class];
    if (pair && (s === 'on' || s === 'off')) return t(s === 'on' ? pair[0] : pair[1]);
    return s === 'on' ? t('Active') : s === 'off' ? t('Inactive') : (stateText(s) || s);
  }
  if (d === 'cover' && st.attributes.current_position != null && s === 'open') {
    const p = st.attributes.current_position;
    return p >= 100 ? t('Open') : `${t('Open')} ${pct(p)}`;
  }
  if (d === 'climate') return st.attributes.temperature != null ? `${num(st.attributes.temperature, 1)}°` : (stateText(s) || s);
  if (d === 'person' || d === 'device_tracker') return s === 'home' ? t('Home') : s === 'not_home' ? t('Away') : s;
  if (unit !== undefined && !Number.isNaN(Number(s))) {
    const dec = Math.abs(Number(s)) >= 100 ? 0 : 1;
    return unit === '%' ? pct(num(s, dec)) : `${num(s, dec)}${unit === '°C' || unit === '°F' ? '°' : ' ' + unit}`;
  }
  if (STATE_TEXT[s]) return t(STATE_TEXT[s]);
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
    case 'light': return lampIcon(st.attributes.friendly_name) || (on ? 'mdi:lightbulb' : 'mdi:lightbulb-outline');
    case 'switch': return dc === 'outlet' ? 'mdi:power-socket-eu' : on ? 'mdi:toggle-switch' : 'mdi:toggle-switch-off-outline';
    case 'input_boolean': return on ? 'mdi:toggle-switch' : 'mdi:toggle-switch-off-outline';
    case 'fan': return 'mdi:fan';
    /* An open padlock only when the lock says so: silent, it keeps the plain padlock (struck through by stateIcon) */
    case 'lock': return st.state === 'unknown' ? 'mdi:lock-question' : ['locked', 'unavailable'].includes(st.state) ? 'mdi:lock' : 'mdi:lock-open-variant';
    case 'cover': return dc === 'garage' ? (on ? 'mdi:garage-open' : 'mdi:garage') : dc === 'curtain' ? (on ? 'mdi:curtains' : 'mdi:curtains-closed') : (on ? 'mdi:window-shutter-open' : 'mdi:window-shutter');
    case 'climate': return 'mdi:thermostat';
    case 'alarm_control_panel': return st.state === 'triggered' ? 'mdi:shield-alert' : st.state === 'disarmed' ? 'mdi:shield-off-outline' : ['unavailable', 'unknown'].includes(st.state) ? 'mdi:shield-outline' : 'mdi:shield-lock';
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

const DOMAIN_TEXT: Record<string, string> = {
  light: 'Light', switch: 'Device', fan: 'Fan', lock: 'Lock', cover: 'Shutter', climate: 'Thermostat',
  media_player: 'Media', sensor: 'Sensor', binary_sensor: 'Sensor', person: 'Person', vacuum: 'Vacuum',
  input_boolean: 'Switch', scene: 'Scene', script: 'Script',
};
/** What kind of device an entity is (Light, Lock…) */
export const domainText = (domain: string): string => (DOMAIN_TEXT[domain] ? t(DOMAIN_TEXT[domain]) : '');

const toggleCall = (hass: Hass, id: string): Call => {
  const d = domainOf(id);
  const st = hass.states[id];
  const call = (service: string, domain = d): Call => [domain, service, { entity_id: id }];
  if (d === 'lock') return call(st && st.state === 'locked' ? 'unlock' : 'lock');
  /* What was asked is what runs, even if the garage moved while the question was on screen */
  if (d === 'cover') return call(st?.state === 'closed' && riskOf(hass, call('toggle')) ? 'open_cover' : 'toggle');
  if (d === 'scene' || d === 'script') return call('turn_on');
  if (d === 'button' || d === 'input_button') return call('press');
  if (d === 'media_player') return call('media_play_pause');
  if (d === 'vacuum') return call(st && st.state === 'cleaning' ? 'return_to_base' : 'start');
  return call('toggle', 'homeassistant');
};
/** `asked`: already confirmed */
export const toggleEntity = (hass: Hass, id: string, asked = false) => safeCall(hass, toggleCall(hass, id), asked);

export const TOGGLEABLE = new Set(['light', 'switch', 'fan', 'input_boolean', 'lock', 'cover', 'scene', 'script', 'button', 'input_button', 'media_player', 'vacuum', 'automation']);

const actionCall = (hass: Hass, a: ActionConfig, entityId?: string): Call | null => {
  if (a.action === 'toggle') return entityId ? toggleCall(hass, a.entity || entityId) : null;
  const svc = a.action === 'call-service' || a.action === 'perform-action' ? a.perform_action || a.service : '';
  if (!svc) return null;
  const [d, s] = svc.split('.');
  return [d, s, { ...(a.target || {}), ...(a.data || a.service_data || {}) }];
};
export const runAction = (node: HTMLElement, hass: Hass, action: ActionConfig | undefined, entityId?: string) => {
  const a = action || { action: TOGGLEABLE.has(domainOf(entityId)) ? 'toggle' : 'more-info' };
  if (!a.action || a.action === 'none') return;
  const mode = confirmMode(hass, a.confirmation);
  if (mode === 'ask') askAction(hass, a, a.entity || entityId, actionCall(hass, a, entityId)).then((yes) => { if (yes) perform(node, hass, a, entityId, true); });
  else perform(node, hass, a, entityId, mode === 'never');
};
const perform = (node: HTMLElement, hass: Hass, a: ActionConfig, entityId: string | undefined, asked: boolean) => {
  const call = actionCall(hass, a, entityId);
  if (call) { safeCall(hass, call, asked); return; }
  switch (a.action) {
    case 'more-info': {
      const id = a.entity || entityId;
      if (!id) break;
      if (a.native || (window.Glasshaus && window.Glasshaus.nativeMoreInfo)) fire(node, 'hass-more-info', { entityId: id });
      else openPopup(hass, id, node);
      break;
    }
    case 'native-more-info': if (a.entity || entityId) fire(node, 'hass-more-info', { entityId: a.entity || entityId }); break;
    case 'navigate': navigate(a.navigation_path); break;
    case 'url': if (a.url_path) window.open(a.url_path, '_blank', 'noopener'); break;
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
  /* The short tap fires on "click", not on "pointerup": on mobile, the
     browser sends a "click" right after "pointerup". If the panel
     opened on "pointerup", that click landed on its backdrop and closed it. */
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

/* A domain's entities in the "active" state (header chips and badges) */
export const countMatching = (hass: Hass, def: { domain?: string; state?: string | string[]; entities?: string[] }): { ids: string[]; n: number; /** The ones counted */ matching: string[] } => {
  const dom = def.domain;
  const wanted: string[] = def.state ? ([] as string[]).concat(def.state) : ({
    light: ['on'], switch: ['on'], fan: ['on'], lock: ['unlocked', 'open', 'jammed'], cover: ['open', 'opening'], person: ['home'],
    media_player: ['playing'], binary_sensor: ['on'], climate: ['heat', 'cool', 'heat_cool', 'auto'],
  } as Record<string, string[]>)[dom] || ['on'];
  const ids = def.entities ? def.entities : Object.keys(hass.states).filter((id) => domainOf(id) === dom);
  const matching = ids.filter((id) => hass.states[id] && wanted.includes(hass.states[id].state));
  return { ids, n: matching.length, matching };
};

/** A length of time: "42 min", "1 h 05" */
export const durationText = (minutes: number): string => {
  const m = Math.max(0, Math.round(minutes));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`;
};
/** Time of day: "15:20" */
export const clockText = (at: number | Date): string => new Date(at).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
