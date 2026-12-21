import { deviceSettings, onSettings, parseDevice, saveDevice, type DeviceSettings } from '../core/settings.ts';
import { t } from '../core/i18n.ts';
import { weatherText } from '../core/utils.ts';
import type { Hass } from '../types.ts';
/* ------------------------------------------------------------------ */
/* Wall tablet mode (this device only)                                  */
/* ------------------------------------------------------------------ */
/* Turned on in the panel (For me › This device) or with ?glasshaus_tablet=on in the address (off to leave it),
   handy for kiosk browsers. While it is on:
   - the dashboards hide Home Assistant's header and sidebar (shell.ts, rules "kiosk");
   - after some minutes without a touch, a clock screen: time, date and the outside temperature, drifting a little
     every minute so nothing stays burnt in; a touch brings the dashboard back (that touch does nothing else);
   - at night, between two times, the screen is dimmed;
   - after some minutes without a touch, the dashboard goes back to its first view;
   - the screen is kept awake where the browser allows it (Home Assistant over https). */

const IDLE_EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
let last = Date.now();
let saver: HTMLElement | null = null;
let dim: HTMLElement | null = null;
let lock: { release(): Promise<void> } | null = null;
let wentHome = false;

const minutes = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
/** Now between the two times (the span may go over midnight) */
export const isNight = (d: DeviceSettings, now = new Date()): boolean => {
  if (!d.night) return false;
  const n = now.getHours() * 60 + now.getMinutes(), a = minutes(d.nightFrom), b = minutes(d.nightTo);
  return a === b ? false : a < b ? n >= a && n < b : n >= a || n < b;
};

const hass = (): Hass | undefined => (document.querySelector('home-assistant') as (Element & { hass?: Hass }) | null)?.hass;
const lang = () => hass()?.locale?.language || hass()?.language || navigator.language;

/** The outside temperature and sky, from the first weather entity */
const outside = (): string => {
  const h = hass();
  const id = h && Object.keys(h.states).find((e) => e.startsWith('weather.'));
  const st = id ? h!.states[id] : undefined;
  if (!st || st.attributes.temperature == null) return '';
  return `${Math.round(Number(st.attributes.temperature))}${st.attributes.temperature_unit || '°'} · ${weatherText(st.state)}`;
};

const SAVER_CSS = `
#glasshaus-saver{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;cursor:none;
  background:radial-gradient(120% 90% at 30% 20%,#1b2236 0%,#0b0e17 55%,#05070c 100%);color:#eef2fb;
  font-family:var(--gh-font,Manrope,'Segoe UI',system-ui,sans-serif);opacity:0;transition:opacity .6s ease}
#glasshaus-saver.on{opacity:1}
#glasshaus-saver .box{text-align:center;transition:transform 2s ease}
#glasshaus-saver .time{font-size:clamp(72px,18vw,200px);font-weight:200;letter-spacing:-.04em;line-height:1;font-variant-numeric:tabular-nums}
#glasshaus-saver .date{margin-top:14px;font-size:clamp(18px,3vw,28px);font-weight:600;opacity:.75;text-transform:capitalize}
#glasshaus-saver .out{margin-top:8px;font-size:clamp(16px,2.4vw,22px);font-weight:600;opacity:.55}
#glasshaus-saver.night{filter:brightness(.55)}
#glasshaus-dim{position:fixed;inset:0;z-index:2147482999;background:#000;opacity:.45;pointer-events:none}
@media (prefers-reduced-motion:reduce){#glasshaus-saver,#glasshaus-saver .box{transition:none}}`;

const drawSaver = () => {
  if (!saver) return;
  const now = new Date();
  const time = new Intl.DateTimeFormat(lang(), { hour: '2-digit', minute: '2-digit' }).format(now);
  const date = new Intl.DateTimeFormat(lang(), { weekday: 'long', day: 'numeric', month: 'long' }).format(now);
  const out = outside();
  saver.querySelector('.time')!.textContent = time;
  saver.querySelector('.date')!.textContent = date;
  saver.querySelector('.out')!.textContent = out;
  /* A small drift each minute, so the clock never stays in one place */
  const m = now.getMinutes();
  (saver.querySelector('.box') as HTMLElement).style.transform = `translate(${((m * 37) % 61) - 30}px, ${((m * 23) % 41) - 20}px)`;
  saver.classList.toggle('night', isNight(deviceSettings(), now));
};

const showSaver = () => {
  if (saver) return;
  saver = document.createElement('div');
  saver.id = 'glasshaus-saver';
  saver.setAttribute('role', 'button');
  saver.setAttribute('aria-label', t('Touch to wake up'));
  saver.innerHTML = '<div class="box"><div class="time"></div><div class="date"></div><div class="out"></div></div>';
  /* The waking touch does nothing else: it must not toggle the light under the finger */
  const wake = (e: Event) => { e.preventDefault(); e.stopPropagation(); hideSaver(); };
  saver.addEventListener('pointerdown', wake, true);
  saver.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); }, true);
  document.body.append(saver);
  drawSaver();
  requestAnimationFrame(() => saver?.classList.add('on'));
};
const hideSaver = () => {
  const s = saver;
  saver = null;
  last = Date.now();
  if (!s) return;
  s.classList.remove('on');
  /* Gone a moment later, so the click that follows the touch lands on it, not on a card */
  setTimeout(() => s.remove(), 400);
};

/* Back to the dashboard's first view: /my-home/kitchen -> /my-home */
const goHome = () => {
  const [dash, view] = location.pathname.split('/').filter(Boolean);
  if (!dash || !view || !document.querySelector('home-assistant')) return;
  if (/^(config|profile|developer-tools|glasshaus|hassio|history|logbook|map|media-browser|todo|calendar|energy)$/.test(dash)) return;
  history.replaceState(null, '', `/${dash}`);
  window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: true } }));
};

const keepAwake = async (want: boolean) => {
  const wl = (navigator as Navigator & { wakeLock?: { request(type: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock;
  if (!want) { await lock?.release().catch(() => {}); lock = null; return; }
  if (lock || !wl || document.visibilityState !== 'visible') return;
  try { lock = await wl.request('screen'); (lock as unknown as EventTarget).addEventListener?.('release', () => { lock = null; }); } catch { /* not allowed here (http) */ }
};

/** Runs every few seconds */
const tick = () => {
  const d = deviceSettings();
  const idle = (Date.now() - last) / 60000;
  if (!d.tablet) { hideSaver(); dim?.remove(); dim = null; keepAwake(false); return; }
  keepAwake(true);
  if (d.screensaver && idle >= d.screensaver) showSaver(); else if (saver && !d.screensaver) hideSaver();
  drawSaver();
  if (d.home && idle >= d.home) { if (!wentHome) { wentHome = true; goHome(); } } else wentHome = false;
  const night = isNight(d);
  if (night && !dim) { dim = document.createElement('div'); dim.id = 'glasshaus-dim'; document.body.append(dim); }
  if (!night && dim) { dim.remove(); dim = null; }
};

/** Wall tablet mode on and the dashboards without header and sidebar (read by shell.ts) */
export const kioskOn = (): boolean => { const d = deviceSettings(); return d.tablet && d.kiosk; };

export const startTablet = (): void => {
  const flag = new URLSearchParams(location.search).get('glasshaus_tablet');
  if (flag === 'on' || flag === 'off') saveDevice(parseDevice({ ...deviceSettings(), tablet: flag === 'on' }));
  const style = document.createElement('style');
  style.id = 'glasshaus-tablet';
  style.textContent = SAVER_CSS;
  document.head.append(style);
  for (const ev of IDLE_EVENTS) window.addEventListener(ev, () => { last = Date.now(); }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { lock = null; tick(); } });
  onSettings(tick);
  setInterval(tick, 5000);
  /* For the checks in a real Home Assistant (scripts/lib/real-ha/settings.ts): the clock screen without waiting */
  window.Glasshaus = Object.assign(window.Glasshaus || {}, { tablet: { sleep: showSaver, wake: hideSaver } });
  tick();
};
