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
export interface HouseSettings {
  /** Accent colour (#rrggbb) replacing the theme's, or '' to keep the theme's */
  accent: string;
  /** Corner radius of the cards */
  shape: Shape;
  /** Blur behind the cards (prettier on a photo background, heavier for old tablets) */
  blur: boolean;
  /** Subtle animations */
  motion: Motion;
  /** Parts of Home Assistant's own interface restyled when a Glasshaus theme is on (see shell.ts) */
  shell: Record<ShellPart, boolean>;
}
export type ShellPart = 'sidebar' | 'header' | 'dialogs' | 'menus' | 'fields' | 'settings' | 'edit';
export const SHELL_PARTS: ShellPart[] = ['sidebar', 'header', 'dialogs', 'menus', 'fields', 'settings', 'edit'];
export interface PersonalSettings {
  /** 'auto' follows Home Assistant's language */
  language: 'auto' | 'en' | 'fr';
  /** 'house' follows the house's choice */
  motion: 'house' | Motion;
}

export const HOUSE_DEFAULTS: HouseSettings = {
  accent: '', shape: 'round', blur: false, motion: 'on',
  shell: { sidebar: true, header: true, dialogs: true, menus: true, fields: true, settings: true, edit: true },
};
export const PERSONAL_DEFAULTS: PersonalSettings = { language: 'auto', motion: 'house' };
export const RADIUS: Record<Shape, string> = { round: '28px', soft: '20px', square: '12px' };

const oneOf = <T extends string>(v: unknown, list: readonly T[], fallback: T): T => (list.includes(v as T) ? (v as T) : fallback);
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Reads stored house settings; anything that doesn't make sense takes its default */
export const parseHouse = (raw: unknown): HouseSettings => {
  const r = isObject(raw) ? raw : {};
  const shell = isObject(r.shell) ? r.shell : {};
  return {
    accent: typeof r.accent === 'string' && /^#[0-9a-f]{6}$/i.test(r.accent) ? r.accent.toLowerCase() : '',
    shape: oneOf(r.shape, ['round', 'soft', 'square'] as const, HOUSE_DEFAULTS.shape),
    blur: r.blur === true,
    motion: oneOf(r.motion, ['on', 'off'] as const, HOUSE_DEFAULTS.motion),
    shell: Object.fromEntries(SHELL_PARTS.map((p) => [p, shell[p] !== false])) as Record<ShellPart, boolean>,
  };
};
export const parsePersonal = (raw: unknown): PersonalSettings => {
  const r = isObject(raw) ? raw : {};
  return {
    language: oneOf(r.language, ['auto', 'en', 'fr'] as const, 'auto'),
    motion: oneOf(r.motion, ['house', 'on', 'off'] as const, 'house'),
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
let house: HouseSettings = HOUSE_DEFAULTS;
let personal: PersonalSettings = PERSONAL_DEFAULTS;
let subscribedTo: unknown;
const listeners = new Set<() => void>();

try {
  const kept = JSON.parse(globalThis.localStorage?.getItem(STORAGE) || 'null');
  if (kept) { house = parseHouse(kept.house); personal = parsePersonal(kept.personal); }
} catch { /* no storage, or nothing kept yet */ }

export const houseSettings = (): HouseSettings => house;
export const personalSettings = (): PersonalSettings => personal;
/** Animations wanted, from the person's choice, else the house's */
export const motionOn = (): boolean => (personal.motion === 'house' ? house.motion : personal.motion) === 'on';
/** Called when the settings change (returns the function that stops listening) */
export const onSettings = (cb: () => void): (() => void) => { listeners.add(cb); return () => listeners.delete(cb); };

/** CSS variables the settings put on the page; the cards read them before the theme's (styles.ts) */
export const settingsVars = (h: HouseSettings = house): Record<string, string> => ({
  '--ghs-radius': RADIUS[h.shape],
  '--ghs-card-backdrop': h.blur ? 'blur(24px) saturate(160%)' : 'none',
  ...(h.accent ? { '--ghs-accent': h.accent, '--ghs-accent-text': textOn(h.accent) } : {}),
});

const apply = (persist = true) => {
  const root = globalThis.document?.documentElement;
  /* A real page only (the documentation scripts load this file with a stand-in document) */
  if (typeof root?.style?.setProperty === 'function') {
    for (const name of ['--ghs-radius', '--ghs-card-backdrop', '--ghs-accent', '--ghs-accent-text']) root.style.removeProperty(name);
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
