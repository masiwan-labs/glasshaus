import type { Hass } from '../types.ts';
/* ------------------------------------------------------------------ */
/* Settings (the Glasshaus panel)                                      */
/* ------------------------------------------------------------------ */
/* Two sets of choices, kept by Home Assistant itself (so they are in its backups and follow every device):
   - the house's, written by an administrator: frontend system data, key "glasshaus";
   - each person's own: frontend user data, key "glasshaus".
   Every browser subscribes to both; a change made in the panel shows at once on every open page.
   What is stored is never trusted: an unknown value falls back to its default.
   The last applied look is kept in localStorage so the first paint already has the right colours. */

export type Shape = 'round' | 'soft' | 'square';
export type Motion = 'on' | 'off';
/** How the dashboard's view tabs show: as each view says (Home Assistant's own rule), icons, text, or both */
export type Tabs = 'auto' | 'icons' | 'text' | 'both';
export const TAB_MODES: Tabs[] = ['auto', 'icons', 'text', 'both'];
/** Space between the cards and inside them */
export type Density = 'compact' | 'normal' | 'airy';
export const DENSITIES: Density[] = ['compact', 'normal', 'airy'];
export interface HouseSettings {
  /** Accent colour (#rrggbb) replacing the theme's, or '' to keep the theme's */
  accent: string;
  /** Corner radius of the cards */
  shape: Shape;
  /** Blur behind the cards (prettier on a photo background, heavier for old tablets) */
  blur: boolean;
  /** Subtle animations */
  motion: Motion;
  /** View tabs at the top of the dashboards (see shell.ts) */
  tabs: Tabs;
  density: Density;
  /** What the live pill at the top of the dashboards shows (see shell/pill.ts); nothing: no pill */
  pill: Record<PillPart, boolean>;
  /** What a glass notification announces by itself on every screen (see shell/toasts.ts); automations add theirs */
  notify: Record<NotifyPart, boolean>;
  /** The microphone at the bottom of the dashboards (see shell/voice.ts) */
  voice: boolean;
  /** Ask before unlocking a door, opening a garage or turning the alarm off (see core/confirm.ts) */
  confirm: boolean;
  /** Parts of Home Assistant's own interface restyled when a Glasshaus theme is on (see shell.ts) */
  shell: Record<ShellPart, boolean>;
  /** Devices the check-up leaves alone when they don't answer or have no room (their ids, see core/checkup.ts) */
  ignored: string[];
}
export type ShellPart = 'sidebar' | 'header' | 'dialogs' | 'menus' | 'fields' | 'settings' | 'edit';
export const SHELL_PARTS: ShellPart[] = ['sidebar', 'header', 'dialogs', 'menus', 'fields', 'settings', 'edit'];
export type PillPart = 'appliances' | 'timers' | 'media' | 'alerts';
export type NotifyPart = 'appliances' | 'timers' | 'doorbell' | 'air' | 'alerts';
export const NOTIFY_PARTS: NotifyPart[] = ['appliances', 'timers', 'doorbell', 'air', 'alerts'];
export const PILL_PARTS: PillPart[] = ['appliances', 'timers', 'media', 'alerts'];
export interface PersonalSettings {
  /** 'auto' follows Home Assistant's language */
  language: 'auto' | 'en' | 'fr' | 'de' | 'es';
  /** 'house' follows the house's choice */
  motion: 'house' | Motion;
  /** 'house' follows the house's choice */
  tabs: 'house' | Tabs;
  density: 'house' | Density;
}
/** This device only (kept in the browser): a wall tablet is one screen, not a person (see shell/tablet.ts) */
export interface DeviceSettings {
  /** Wall tablet mode */
  tablet: boolean;
  /** Dashboards without Home Assistant's header and sidebar */
  kiosk: boolean;
  /** Minutes without a touch before the clock screen (0: never) */
  screensaver: number;
  /** Darker screen at night, between these times (HH:MM) */
  night: boolean;
  nightFrom: string;
  nightTo: string;
  /** Minutes without a touch before going back to the dashboard's first view (0: never) */
  home: number;
  /** Glass notifications on this screen */
  toasts: boolean;
}

export const HOUSE_DEFAULTS: HouseSettings = {
  accent: '', shape: 'round', blur: false, motion: 'on', tabs: 'auto', density: 'normal',
  pill: { appliances: true, timers: true, media: true, alerts: true },
  notify: { appliances: true, timers: true, doorbell: true, air: true, alerts: true },
  voice: true,
  confirm: true,
  shell: { sidebar: true, header: true, dialogs: true, menus: true, fields: true, settings: true, edit: true },
  ignored: [],
};
export const PERSONAL_DEFAULTS: PersonalSettings = { language: 'auto', motion: 'house', tabs: 'house', density: 'house' };
export const DEVICE_DEFAULTS: DeviceSettings = { tablet: false, kiosk: true, screensaver: 5, night: true, nightFrom: '22:00', nightTo: '07:00', home: 2, toasts: true };
export const SCREENSAVER_MINUTES = [0, 1, 2, 5, 10, 30];
export const HOME_MINUTES = [0, 1, 2, 5, 10];
/** Gaps of Home Assistant's sections view and inner padding of the cards, per density ('normal' keeps Home Assistant's) */
const SPACING: Record<Density, Record<string, string>> = {
  compact: { '--ghs-pad': '0.8', '--ha-section-grid-row-gap': '6px', '--ha-section-grid-column-gap': '6px', '--ha-view-sections-row-gap': '16px',
    '--ha-view-sections-column-gap': '20px', '--ha-view-sections-narrow-column-gap': '6px' },
  normal: {},
  airy: { '--ghs-pad': '1.15', '--ha-section-grid-row-gap': '14px', '--ha-section-grid-column-gap': '14px', '--ha-view-sections-row-gap': '36px',
    '--ha-view-sections-column-gap': '44px', '--ha-view-sections-narrow-column-gap': '14px' },
};
const SPACING_VARS = [...new Set(Object.values(SPACING).flatMap((v) => Object.keys(v)))];
export const RADIUS: Record<Shape, string> = { round: '28px', soft: '20px', square: '12px' };

const oneOf = <T extends string>(v: unknown, list: readonly T[], fallback: T): T => (list.includes(v as T) ? (v as T) : fallback);
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Reads stored house settings; anything that doesn't make sense takes its default */
export const parseHouse = (raw: unknown): HouseSettings => {
  const r = isObject(raw) ? raw : {};
  const shell = isObject(r.shell) ? r.shell : {};
  const pill = isObject(r.pill) ? r.pill : {};
  const notify = isObject(r.notify) ? r.notify : {};
  return {
    accent: typeof r.accent === 'string' && /^#[0-9a-f]{6}$/i.test(r.accent) ? r.accent.toLowerCase() : '',
    shape: oneOf(r.shape, ['round', 'soft', 'square'] as const, HOUSE_DEFAULTS.shape),
    blur: r.blur === true,
    motion: oneOf(r.motion, ['on', 'off'] as const, HOUSE_DEFAULTS.motion),
    tabs: oneOf(r.tabs, TAB_MODES, HOUSE_DEFAULTS.tabs),
    density: oneOf(r.density, DENSITIES, HOUSE_DEFAULTS.density),
    pill: Object.fromEntries(PILL_PARTS.map((p) => [p, pill[p] !== false])) as Record<PillPart, boolean>,
    notify: Object.fromEntries(NOTIFY_PARTS.map((p) => [p, notify[p] !== false])) as Record<NotifyPart, boolean>,
    voice: r.voice !== false,
    confirm: r.confirm !== false,
    shell: Object.fromEntries(SHELL_PARTS.map((p) => [p, shell[p] !== false])) as Record<ShellPart, boolean>,
    ignored: Array.isArray(r.ignored) ? [...new Set(r.ignored.filter((x): x is string => typeof x === 'string'))] : [],
  };
};
export const parsePersonal = (raw: unknown): PersonalSettings => {
  const r = isObject(raw) ? raw : {};
  return {
    language: oneOf(r.language, ['auto', 'en', 'fr', 'de', 'es'] as const, 'auto'),
    motion: oneOf(r.motion, ['house', 'on', 'off'] as const, 'house'),
    tabs: oneOf(r.tabs, ['house', ...TAB_MODES], 'house'),
    density: oneOf(r.density, ['house', ...DENSITIES], 'house'),
  };
};
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
export const parseDevice = (raw: unknown): DeviceSettings => {
  const r = isObject(raw) ? raw : {};
  const d = DEVICE_DEFAULTS;
  return {
    tablet: r.tablet === true,
    kiosk: r.kiosk !== false,
    screensaver: SCREENSAVER_MINUTES.includes(r.screensaver as number) ? (r.screensaver as number) : d.screensaver,
    night: r.night !== false,
    nightFrom: typeof r.nightFrom === 'string' && TIME.test(r.nightFrom) ? r.nightFrom : d.nightFrom,
    nightTo: typeof r.nightTo === 'string' && TIME.test(r.nightTo) ? r.nightTo : d.nightTo,
    home: HOME_MINUTES.includes(r.home as number) ? (r.home as number) : d.home,
    toasts: r.toasts !== false,
  };
};

/** Text colour readable on a given background: dark or white (WCAG relative luminance) */
export const textOn = (hex: string): string => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const L = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  return (1.05 / (L + 0.05)) >= ((L + 0.05) / 0.05) ? '#ffffff' : '#10131c';
};
/** Contrast ratio of a colour against white and against the dark text: the panel warns below 3 */
export const contrastWith = (hex: string, other: string): number => {
  const lum = (h: string) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const [a, b] = [lum(hex), lum(other)].sort((x, y) => y - x);
  return Math.round(((a + 0.05) / (b + 0.05)) * 10) / 10;
};

/* ------------------------------------------------------------------ */
/* Live state, shared by the cards, the panel and the shell            */
/* ------------------------------------------------------------------ */
const STORAGE = 'glasshaus:look';
const DEVICE_STORAGE = 'glasshaus:device';
let house: HouseSettings = HOUSE_DEFAULTS;
let personal: PersonalSettings = PERSONAL_DEFAULTS;
let device: DeviceSettings = DEVICE_DEFAULTS;
let subscribedTo: unknown;
const listeners = new Set<() => void>();

try {
  const kept = JSON.parse(globalThis.localStorage?.getItem(STORAGE) || 'null');
  if (kept) { house = parseHouse(kept.house); personal = parsePersonal(kept.personal); }
} catch { /* no storage, or nothing kept yet */ }
try { device = parseDevice(JSON.parse(globalThis.localStorage?.getItem(DEVICE_STORAGE) || 'null')); } catch { /* idem */ }

export const houseSettings = (): HouseSettings => house;
export const personalSettings = (): PersonalSettings => personal;
/** Animations wanted, from the person's choice, else the house's */
export const motionOn = (): boolean => (personal.motion === 'house' ? house.motion : personal.motion) === 'on';
export const deviceSettings = (): DeviceSettings => device;
/** Saves this device's settings, in this browser only */
export const saveDevice = (value: DeviceSettings) => {
  device = parseDevice(value);
  try { globalThis.localStorage?.setItem(DEVICE_STORAGE, JSON.stringify(device)); } catch { /* private mode */ }
  listeners.forEach((cb) => cb());
};
/** Space between and inside the cards, from the person's choice, else the house's */
export const densityMode = (): Density => (personal.density === 'house' ? house.density : personal.density);
/** How the view tabs show, from the person's choice, else the house's */
export const tabsMode = (): Tabs => (personal.tabs === 'house' ? house.tabs : personal.tabs);
/** Called when the settings change (returns the function that stops listening) */
export const onSettings = (cb: () => void): (() => void) => { listeners.add(cb); return () => listeners.delete(cb); };

/** CSS variables the settings put on the page; the cards read them before the theme's (styles.ts) */
export const settingsVars = (h: HouseSettings = house): Record<string, string> => ({
  '--ghs-radius': RADIUS[h.shape],
  '--ghs-card-backdrop': h.blur ? 'blur(24px) saturate(160%)' : 'none',
  ...(h.accent ? { '--ghs-accent': h.accent, '--ghs-accent-text': textOn(h.accent) } : {}),
  ...SPACING[personal.density === 'house' ? h.density : personal.density],
});

const apply = (persist = true) => {
  const root = globalThis.document?.documentElement;
  /* A real page only (the documentation scripts load this file with a stand-in document) */
  if (typeof root?.style?.setProperty === 'function') {
    for (const name of ['--ghs-radius', '--ghs-card-backdrop', '--ghs-accent', '--ghs-accent-text', ...SPACING_VARS]) root.style.removeProperty(name);
    for (const [k, v] of Object.entries(settingsVars())) root.style.setProperty(k, v);
    root.classList?.toggle('gh-still', !motionOn());
  }
  if (globalThis.window) window.Glasshaus = Object.assign(window.Glasshaus || {}, { animations: motionOn() });
  if (persist) try { globalThis.localStorage?.setItem(STORAGE, JSON.stringify({ house, personal })); } catch { /* private mode */ }
  listeners.forEach((cb) => cb());
};
apply();

/** Subscribes once per connection to the house's and the person's settings */
export const followSettings = (hass: Hass | undefined): void => {
  const conn = hass?.connection;
  if (!conn || subscribedTo === conn) return;
  subscribedTo = conn;
  const quiet = () => { /* an older Home Assistant without frontend data: defaults stay */ };
  conn.subscribeMessage<{ value: unknown }>((m) => { house = parseHouse(m.value); apply(); }, { type: 'frontend/subscribe_system_data', key: 'glasshaus' }).catch(quiet);
  conn.subscribeMessage<{ value: unknown }>((m) => { personal = parsePersonal(m.value); apply(); }, { type: 'frontend/subscribe_user_data', key: 'glasshaus' }).catch(quiet);
};

/** Saves the house's settings (administrators only: Home Assistant refuses the others) */
export const saveHouse = (hass: Hass, value: HouseSettings) => hass.callWS({ type: 'frontend/set_system_data', key: 'glasshaus', value });
/** Saves the person's own settings */
export const savePersonal = (hass: Hass, value: PersonalSettings) => hass.callWS({ type: 'frontend/set_user_data', key: 'glasshaus', value });
/** Shows settings on this page before they are saved (the panel's live preview); null goes back to the saved ones */
export const previewHouse = (draft: HouseSettings | null) => {
  if (draft) { const saved = house; house = draft; apply(false); house = saved; } else apply(false);
};
