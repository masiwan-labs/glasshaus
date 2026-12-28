import { navigate } from '../core/utils.ts';
import { LitElement, css, html, nothing, unsafeCSS, type TemplateResult } from 'lit';
import { language, locale, plural, setLanguage, t } from '../core/i18n.ts';
import {
  HOUSE_DEFAULTS, PERSONAL_DEFAULTS, SHELL_PARTS, PILL_PARTS, NOTIFY_PARTS, type NotifyPart, type PillPart, contrastWith, followSettings, houseSettings, onSettings, parseHouse, parsePersonal,
  personalSettings, previewHouse, saveHouse, savePersonal, deviceSettings, saveDevice, SCREENSAVER_MINUTES, HOME_MINUTES,
  type Density, type DeviceSettings, type HouseSettings, type PersonalSettings, type ShellPart, type Tabs,
} from '../core/settings.ts';
import { shellStatus } from '../shell/shell.ts';
import { fadeCss, followScroll } from '../shell/fade.ts';
import { toast } from '../shell/toasts.ts';
import { troubleText } from '../shell/voice.ts';
import { assist, followAssist, hasAssist, onAssist, languageGap } from '../core/assist.ts';
import type { GlasshausCheckup } from './checkup.ts';
import './checkup.ts';
import { choice } from '../core/choice.ts';
import { VERSION } from '../version.ts';
import { reportFacts, reportUrl } from '../core/report.ts';
import type { Hass } from '../types.ts';
import { isOurs, isUntidy, rearrange, type Dashboard } from '../cards/setup/rearrange.ts';
import { conversionReport, convertCopy } from '../cards/setup/convert.ts';
import { hasMushroom } from '../cards/setup/mushroom.ts';
import type { Kept, Reason, Report } from '../cards/setup/convert-parts.ts';
import { THEMES } from '../core/theme-list.ts';
/* ------------------------------------------------------------------ */
/* The Glasshaus panel (sidebar › Glasshaus)                            */
/* ------------------------------------------------------------------ */
/* Registered by the integration (panel_custom). Six tabs: the house's look, Home Assistant's interface,
   dashboards (the setup wizard), the house check-up, each person's own preferences, and what is installed.
   A change shows at once on this page; Save writes it for every device (settings.ts). */

type Tab = 'checkup' | 'look' | 'interface' | 'dashboards' | 'personal' | 'about';
const TABS: [Tab, string, string][] = [
  ['look', 'Appearance', 'M12 3a9 9 0 0 0 0 18c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16a5 5 0 0 0 5-5c0-4.42-4.03-8-9-8Zm-5.5 9a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm3-4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm3 4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z'],
  ['interface', 'Home Assistant', 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8h5Z'],
  ['dashboards', 'Dashboards', 'M13 3v6h8V3h-8Zm0 18h8V11h-8v10ZM3 21h8v-6H3v6Zm0-8h8V3H3v10Z'],
  ['checkup', 'Check-up', 'M19 3h-4.18a3 3 0 0 0-5.64 0H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2Zm-7 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2Zm-2 14-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8Z'],
  ['personal', 'For me', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4Z'],
  ['about', 'About', 'M11 7h2v2h-2V7Zm0 4h2v6h-2v-6Zm1-9a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z'],
];
/** Accent colours offered (the theme's own comes first) */
const ACCENTS = ['#7cc4ff', '#2f6fde', '#5b5fa8', '#8e7cf0', '#e46fa8', '#f08a5d', '#f2c46d', '#4fbf8b', '#3aa6a0'];
const SHELL_LABELS: Record<ShellPart, [string, string]> = {
  sidebar: ['Sidebar', 'A floating glass panel, rounded, with the theme\'s colours'],
  header: ['Header and tabs', 'No band: the title and the view tabs float over the background'],
  dialogs: ['Dialogs', 'Rounded glass windows, a blurred page behind them'],
  menus: ['Menus and lists', 'Rounded menus with soft highlights'],
  fields: ['Fields and buttons', 'Text fields, selects, switches and buttons in the same shape'],
  settings: ['Settings pages', 'Glass title bars and underlined tabs on the Settings pages'],
  edit: ['Dashboard edit mode', 'The edit bar in glass, tinted with the accent'],
};
const PILL_LABELS: Record<PillPart, [string, string]> = {
  appliances: ['Appliances', 'Washing machine, dryer, dishwasher: the time left, and a tick when it is done'],
  timers: ['Timers', 'The countdown, with one more minute, pause and stop'],
  media: ['Music and video', 'What is playing, with its buttons'],
  alerts: ['Doors and alerts', 'A door or a garage left open for 5 minutes, a leak, smoke, a jammed lock. Not on the pages with an Alerts card, which shows them'],
};
const NOTIFY_LABELS: Record<NotifyPart, [string, string]> = {
  appliances: ['A machine has finished', 'Washing machine, dryer, dishwasher'],
  timers: ['A timer has ended', 'Home Assistant\'s timers'],
  doorbell: ['Someone rings the doorbell', 'A doorbell connected to Home Assistant'],
  air: ['A room needs air', 'Open or close the windows, turn on the purifier. Not over an Air quality or Alerts card, which says it'],
  alerts: ['Leak, smoke, gas', 'Stays on screen until someone touches it'],
};
/** Alerts sent to the phone (custom_components/glasshaus/phone.py) */
type PhonePart = 'danger' | 'air' | 'doorbell' | 'appliances' | 'open';
const PHONE_LABELS: [PhonePart, string, string][] = [
  ['danger', 'Leak, smoke, gas', 'Also a jammed lock. Sounds even when the phone is silent'],
  ['air', 'A room needs air', 'Open or close the windows, turn on the purifier. Not between 22:00 and 7:00, unless it is carbon monoxide'],
  ['doorbell', 'Someone rings the doorbell', 'A doorbell connected to Home Assistant'],
  ['appliances', 'A machine has finished', 'Washing machine, dryer, dishwasher, at each cycle. Replaces the bell on their card. Without sound between 22:00 and 7:00'],
  ['open', 'Something stays open', 'A door, a window or a garage open, or a lock unlocked, for 10 minutes'],
];
interface PhoneState { phones: string[]; parts: Record<PhonePart, boolean> | null; language?: string | null }
/** How the dashboard's view tabs show (house and personal setting "tabs", applied by shell.ts) */
const TAB_LABELS = (): [Tabs, string][] => [['auto', t('tabs|Like each view')], ['icons', t('tabs|Icons')], ['text', t('tabs|Text')], ['both', t('tabs|Icon and text')]];
const DENSITY_LABELS = (): [Density, string][] => [['compact', t('density|Compact')], ['normal', t('density|Normal')], ['airy', t('density|Airy')]];
const minutesLabel = (n: number) => (n ? t('{n} min', { n }) : t('Never'));
/** Why a card stays as it is when its dashboard is converted */
const KEPT_LABELS = (): Record<Reason, string> => ({ text: t('a text worked out by a template'), action: t('an action Glasshaus does not have'), other: t('no equivalent') });
type DashboardEntry = { url_path: string | null; title?: string; mode?: string; icon?: string; show_in_sidebar?: boolean; require_admin?: boolean };
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export class GlasshausPanel extends LitElement {
  static properties = { hass: { attribute: false }, narrow: { type: Boolean }, _tab: { state: true }, _device: { state: true }, _house: { state: true }, _personal: { state: true }, _saving: { state: true }, _note: { state: true } };
  declare hass: Hass;
  declare narrow: boolean;
  declare _tab: Tab;
  _auto: string | null | undefined = undefined;
  _autoTaken: string[] = [];
  /** The dashboards "Rearrange" can tidy up (undefined before knowing) */
  _ours: { url: string | null; title: string; untidy: boolean; undo: boolean }[] | undefined = undefined;
  /** The dashboards with Mushroom cards or Home Assistant's own, and the one just converted */
  _toConvert: { entry: DashboardEntry; title: string; report: Report }[] = [];
  _converted: { url: string; title: string; report: Report; /** Did it use Mushroom, and does the copy still? */ mushroom: { before: boolean; now: boolean } } | null = null;
  _converting = false;
  _taken: string[] = [];
  /** What is shown and edited: starts from what is saved */
  declare _house: HouseSettings;
  declare _personal: PersonalSettings;
  declare _saving: boolean;
  declare _note: string;
  private _offAssist: (() => void) | undefined;
  declare _unfollow: (() => void) | undefined;
  declare _wizard: HTMLElement | undefined;
  /** This device's settings: saved at once, in this browser */
  declare _device: DeviceSettings;
  /** The alerts on this person's phones: undefined before knowing, null without the integration */
  _phone: PhoneState | null | undefined = undefined;

  constructor() {
    super();
    this._tab = (new URLSearchParams(location.search).get('tab') as Tab) || 'look';
    this._house = houseSettings();
    this._personal = personalSettings();
    this._device = deviceSettings();
    this._saving = false;
    this._note = '';
  }
  /* The tab follows the address: the wizard's last screen opens ?tab=interface while the panel is already on screen */
  _onLocation = () => {
    if (!location.pathname.startsWith('/glasshaus')) return;
    const tab = new URLSearchParams(location.search).get('tab') as Tab;
    if (tab && tab !== this._tab) this._tab = tab;
  };
  connectedCallback() {
    super.connectedCallback();
    window.addEventListener('location-changed', this._onLocation);
    /* Saved on another device, or saved here: the form follows, unless something is being edited */
    this._offAssist = onAssist(() => this.requestUpdate());
    this._unfollow = onSettings(() => {
      if (!this._dirtyHouse) this._house = houseSettings();
      if (!this._dirtyPersonal) this._personal = personalSettings();
      this._device = deviceSettings();
    });
  }
  disconnectedCallback() { super.disconnectedCallback(); this._unfollow?.(); this._offAssist?.(); window.removeEventListener('location-changed', this._onLocation); previewHouse(null); }
  willUpdate() { if (this.hass) { this.toggleAttribute('light', !this.hass.themes?.darkMode); followSettings(this.hass); setLanguage(this.hass); } }

  get _admin() { return !!this.hass?.user?.is_admin; }
  get _dirtyHouse() { return !same(this._house, houseSettings()); }
  get _dirtyPersonal() { return !same(this._personal, personalSettings()); }

  _setHouse(patch: Partial<HouseSettings>) {
    if (!this._admin) return;
    this._house = parseHouse({ ...this._house, ...patch });
    previewHouse(this._house);
  }
  _setPersonal(patch: Partial<PersonalSettings>) { this._personal = parsePersonal({ ...this._personal, ...patch }); }
  async _save() {
    this._saving = true;
    try {
      if (this._dirtyHouse && this._admin) await saveHouse(this.hass, this._house);
      if (this._dirtyPersonal) await savePersonal(this.hass, this._personal);
      this._note = t('Saved. Every open page follows.');
    } catch (e) {
      this._note = t('Could not save: {error}', { error: (e as Error)?.message || String(e) });
    }
    this._saving = false;
  }
  _discard() { this._house = houseSettings(); this._personal = personalSettings(); previewHouse(null); this._note = ''; }

  /* ---------- small building blocks ---------- */
  _switch(on: boolean, change: (v: boolean) => void, label: string, disabled = false) {
    return html`<button class="switch" role="switch" aria-checked=${String(on)} aria-label=${label} ?disabled=${disabled} @click=${() => change(!on)}><span></span></button>`;
  }
  _choices<T extends string>(value: T, options: [T, string][], change: (v: T) => void, label: string, disabled = false) {
    return choice(label, value, options, (v) => change(v as T), disabled);
  }
  _row(title: string, hint: string, control: TemplateResult) {
    return html`<div class="row"><div class="txt"><div class="t">${title}</div>${hint ? html`<div class="h">${hint}</div>` : nothing}</div>${control}</div>`;
  }
  _readOnly() {
    return this._admin ? nothing : html`<p class="note">${t('Only an administrator can change the house\'s settings.')}</p>`;
  }

  /* ---------- tabs ---------- */
  _look() {
    const h = this._house, locked = !this._admin;
    const accent = h.accent || '';
    const weak = accent && Math.max(contrastWith(accent, '#ffffff'), contrastWith(accent, '#10131c')) < 4.5;
    return html`
      <section class="card">
        <h2>${t('Accent colour')}</h2>
        <p class="h">${t('Buttons, sliders and highlights of the cards. The theme\'s own colour is the first one.')}</p>
        <div class="swatches" role="radiogroup" aria-label=${t('Accent colour')}>
          <button class="sw theme" role="radio" aria-checked=${String(!accent)} ?disabled=${locked} @click=${() => this._setHouse({ accent: '' })} title=${t('The theme\'s colour')}><span>A</span></button>
          ${ACCENTS.map((c) => html`<button class="sw" role="radio" style="background:${c}" aria-checked=${String(accent === c)} aria-label=${c} ?disabled=${locked} @click=${() => this._setHouse({ accent: c })}></button>`)}
          <label class="sw custom" title=${t('Another colour')}>
            <input type="color" .value=${accent || '#7cc4ff'} ?disabled=${locked} @input=${(e: Event) => this._setHouse({ accent: (e.target as HTMLInputElement).value })}>
            <span>+</span>
          </label>
        </div>
        ${weak ? html`<p class="warn">${t('This colour is hard to read on some backgrounds: pick a deeper or a lighter one.')}</p>` : nothing}
      </section>
      <section class="card">
        <h2>${t('Shape')}</h2>
        ${this._row(t('Corners of the cards'), '', this._choices(h.shape, [['round', t('Round')], ['soft', t('Soft')], ['square', t('Square')]], (v) => this._setHouse({ shape: v }), t('Shape'), locked))}
        ${this._row(t('Blur behind the cards'), t('Prettier on a photo background; heavier for old tablets. The floating bar and the details panel are always blurred.'), this._switch(h.blur, (v) => this._setHouse({ blur: v }), t('Blur behind the cards'), locked))}
        ${this._row(t('Density'), t('Space between the cards and inside them. Compact shows more on a small screen; airy is calmer on a big one.'),
          this._choices(h.density, DENSITY_LABELS(), (v) => this._setHouse({ density: v }), t('Density'), locked))}
        ${this._row(t('Animations'), t('Subtle movements when a state changes. Each person can choose for themselves in "For me".'), this._switch(h.motion === 'on', (v) => this._setHouse({ motion: v ? 'on' : 'off' }), t('Animations'), locked))}
      </section>
      <section class="card preview">
        <h2>${t('Preview')}</h2>
        <div class="cards">${this._preview()}</div>
      </section>
      ${this._readOnly()}`;
  }
  /** Two real Glasshaus tiles on made-up lights: they take the settings being edited */
  _preview() {
    if (!this.hass || !customElements.get('glasshaus-tile-card')) return nothing;
    const now = new Date().toISOString();
    const light = (id: string, name: string, on: boolean) => ({ entity_id: id, state: on ? 'on' : 'off', last_changed: now, last_updated: now,
      attributes: { friendly_name: name, brightness: on ? 170 : 0, supported_color_modes: ['brightness'], color_mode: on ? 'brightness' : null } });
    const fake = { ...this.hass, states: { 'light.glasshaus_preview_lamp': light('light.glasshaus_preview_lamp', t('Floor lamp'), true), 'light.glasshaus_preview_ceiling': light('light.glasshaus_preview_ceiling', t('Ceiling'), false) },
      callService: async () => undefined };
    return ['light.glasshaus_preview_lamp', 'light.glasshaus_preview_ceiling'].map((entity) => {
      const el = document.createElement('glasshaus-tile-card') as HTMLElement & { setConfig(c: unknown): void; hass: unknown };
      el.setConfig({ type: 'custom:glasshaus-tile-card', entity });
      el.hass = fake;
      return el;
    });
  }

  _interface() {
    const h = this._house, locked = !this._admin;
    const current = this.hass?.themes?.default_theme || 'default';
    const installed = Object.keys(this.hass?.themes?.themes || {});
    const missing = !installed.includes('Glasshaus Midnight');
    window.Glasshaus?.shell?.refresh?.();
    const status = shellStatus();
    return html`
      <section class="card">
        <h2>${t('Theme for everyone')}</h2>
        <p class="h">${t('The theme of every device that hasn\'t picked its own in its profile.')}</p>
        ${missing ? html`<p class="warn">${t('The Glasshaus themes are not loaded: see Settings › Repairs.')}</p>` : nothing}
        <div class="themes">${[...THEMES, ['default', '', '']].map(([name, light, dark]) => html`
          <button class="theme-opt" aria-pressed=${String(current === name)} ?disabled=${locked || (name !== 'default' && !installed.includes(name))}
            @click=${() => this._setDefaultTheme(name)}>${light ? html`<i style=${`background:linear-gradient(135deg,${light} 50%,${dark} 50%)`}></i>` : nothing}${name === 'default' ? t('Home Assistant\'s') : name.replace('Glasshaus ', '')}</button>`)}</div>
        <p class="h looks">${t('Each theme has a light and a dark look, and follows the device. To always keep one of them on a device, choose Light or Dark under the theme in its')} <a class="link" href="/profile/general">${t('profile')}</a>.</p>
      </section>
      <section class="card">
        <h2>${t('Dashboard tabs')}</h2>
        <p class="h">${t('The views at the top of the dashboards (Home, Living room, Lights…). "Like each view" keeps what each view says in its settings. Works with every theme; each person can choose for themselves in "For me".')}</p>
        ${this._row(t('Show the tabs as'), '', this._choices(h.tabs, TAB_LABELS(), (v) => this._setHouse({ tabs: v }), t('Show the tabs as'), locked))}
      </section>
      <section class="card">
        <h2>${t('Live pill')}</h2>
        <p class="h">${t('A small glass capsule at the top of the dashboards that shows what is going on, and goes away when nothing is. A tap opens it, a swipe goes to the next thing. Turn everything off to remove it.')}</p>
        ${PILL_PARTS.map((p) => this._row(t(PILL_LABELS[p][0]), t(PILL_LABELS[p][1]), this._switch(h.pill[p], (v) => this._setHouse({ pill: { ...h.pill, [p]: v } }), t(PILL_LABELS[p][0]), locked)))}
      </section>
      ${this._voiceCard()}
      <section class="card">
        <h2>${t('Sensitive actions')}</h2>
        ${this._row(t('Ask before opening the home'), t('Unlocking a door, opening a garage or a gate, turning the alarm off without a code: a question comes first. Locking and closing stay immediate.'),
          this._switch(h.confirm, (v) => this._setHouse({ confirm: v }), t('Ask before opening the home'), locked))}
      </section>
      <section class="card">
        <h2>${t('Glass notifications')}</h2>
        <p class="h">${t('A message slides in at the top of every open screen, wall tablets included. Your automations can show their own with the action "Show a glass notification" (glasshaus.notify).')}</p>
        ${NOTIFY_PARTS.map((p) => this._row(t(NOTIFY_LABELS[p][0]), t(NOTIFY_LABELS[p][1]), this._switch(h.notify[p], (v) => this._setHouse({ notify: { ...h.notify, [p]: v } }), t(NOTIFY_LABELS[p][0]), locked)))}
        <div class="links"><button class="btn" @click=${() => this._tryToast()}>${t('Try it on this screen')}</button></div>
      </section>
      <section class="card">
        <h2>${t('Home Assistant\'s interface')}</h2>
        <p class="h">${t('With a Glasshaus theme on, these parts of Home Assistant take the glass look. Turn one off to keep Home Assistant\'s own.')}</p>
        ${status.active ? nothing : html`<p class="warn">${t('No Glasshaus theme is on for this page: pick one above, or in your profile, to see these.')}</p>`}
        ${SHELL_PARTS.map((p) => this._row(t(SHELL_LABELS[p][0]), status.parts[p] === 'changed'
          ? t('Home Assistant changed this part in its last update: it keeps its own look until Glasshaus is updated.') : t(SHELL_LABELS[p][1]),
          this._switch(h.shell[p], (v) => this._setHouse({ shell: { ...h.shell, [p]: v } }), t(SHELL_LABELS[p][0]), locked)))}
      </section>
      ${this._readOnly()}`;
  }
  /** The voice command (shell/voice.ts), and whether this device can listen */
  _voiceCard() {
    const h = this._house;
    followAssist(this.hass);
    const why = this.hass && h.voice && hasAssist(this.hass) ? assist.blocked(this.hass) : '';
    const gap = this.hass && h.voice && hasAssist(this.hass) ? languageGap(this.hass) : null;
    const named = (code: string) => { try { return new Intl.DisplayNames([locale()], { type: 'language' }).of(code) || code; } catch { return code; } };
    return html`
      <section class="card">
        <h2>${t('Voice command')}</h2>
        <p class="h">${t('A microphone at the bottom of the dashboards, beside the navigation bar. Touch it and speak: "turn off all the lights", "is the garage closed?". It shows what changed, with a button to undo it. Home Assistant\'s own voice assistant does the work, and nothing listens until you touch it.')}</p>
        ${this._row(t('Microphone on the dashboards'), '', this._switch(h.voice, (v) => this._setHouse({ voice: v }), t('Microphone on the dashboards'), !this._admin))}
        ${this.hass && !hasAssist(this.hass) ? html`<p class="warn">${t('Assist, Home Assistant\'s voice assistant, is not on: the microphone does not show.')}</p>` : nothing}
        ${why ? html`<p class="warn">${t('On this device, requests are written:')} ${troubleText(why)} ${why === 'no-speech' ? html`<a class="link" href="/config/voice-assistants/assistants">${t('Open')}</a>` : nothing}</p>` : nothing}
        ${gap ? html`<p class="warn">${t('Home Assistant\'s voice assistant is set to another language ({assistant}) than yours ({person}): set it to yours to speak to it.', { assistant: named(gap.assistant), person: named(gap.person) })} <a class="link" href="/config/voice-assistants/assistants">${t('Open')}</a></p>` : nothing}
      </section>`;
  }
  _tryToast() {
    if (!deviceSettings().toasts) { this._note = t('Notifications are off on this device: see "For me".'); return; }
    toast({ id: 'try', title: t('Washing machine'), message: t('It can be emptied'), icon: 'mdi:washing-machine', level: 'success' });
  }
  async _setDefaultTheme(name: string) {
    try {
      await this.hass.callService('frontend', 'set_theme', { name, mode: 'light' });
      if (name !== 'default') await this.hass.callService('frontend', 'set_theme', { name, mode: 'dark' });
      else await this.hass.callService('frontend', 'set_theme', { name: 'none', mode: 'dark' });
      this._note = t('Theme for everyone: {name}', { name: name === 'default' ? t('Home Assistant\'s') : name });
    } catch (e) { this._note = t('Could not save: {error}', { error: (e as Error)?.message || String(e) }); }
  }

  _dashboards() {
    if (!this._wizard && customElements.get('glasshaus-setup-card')) {
      const w = document.createElement('glasshaus-setup-card') as HTMLElement & { setConfig(c: unknown): void };
      w.setConfig({ type: 'custom:glasshaus-setup-card' });
      this._wizard = w;
    }
    if (this._wizard) (this._wizard as any).hass = this.hass;
    this._findAuto();
    this._findOurs();
    return html`${this._autoCard()}${this._convertCard()}${this._rearrangeCard()}<p class="h lead">${t('Create a complete dashboard from your rooms and devices, or convert an older one.')}</p>${this._wizard || nothing}`;
  }

  /** The automatic dashboard (src/strategy/): its address once it exists, null when there is none, undefined before knowing */
  async _findAuto() {
    if (this._auto !== undefined || !this.hass) return;
    this._auto = null;
    try {
      const list = await this.hass.callWS<{ url_path: string; mode?: string }[]>({ type: 'lovelace/dashboards/list' });
      for (const d of list) {
        if (d.mode && d.mode !== 'storage') continue;
        const config = await this.hass.callWS<{ strategy?: { type?: string } }>({ type: 'lovelace/config', url_path: d.url_path }).catch(() => null);
        if (config?.strategy?.type === 'custom:glasshaus') { this._auto = d.url_path; break; }
      }
      this._autoTaken = list.map((d) => d.url_path);
    } catch { /* an older Home Assistant: the button still creates it */ }
    this.requestUpdate();
  }
  async _createAuto() {
    this._note = t('Creating…');
    try {
      let url = 'automatic-home';
      for (let i = 2; this._autoTaken.includes(url); i++) url = `automatic-home-${i}`;
      await this.hass.callWS({ type: 'lovelace/dashboards/create', url_path: url, title: t('My home'), icon: 'mdi:home-variant-outline', show_in_sidebar: true, require_admin: false, mode: 'storage' });
      await this.hass.callWS({ type: 'lovelace/config/save', url_path: url, config: { strategy: { type: 'custom:glasshaus' } } });
      this._auto = url; this._note = '';
      navigate(`/${url}`);
    } catch (e) { this._note = t('Could not save: {error}', { error: (e as Error)?.message || String(e) }); }
  }
  _autoCard() {
    return html`<section class="card">
      <h2>${t('Automatic dashboard')}</h2>
      <p class="h">${t('Home, Rooms, Lights, Climate and Energy, built from your house each time it opens. A new device appears by itself, and there is nothing to arrange. To place each card yourself, use the wizard below.')}</p>
      <div class="links">${this._auto ? html`<button class="btn main" @click=${() => navigate(`/${this._auto}`)}>${t('Open it')}</button>`
        : html`<button class="btn main" ?disabled=${!this._admin} @click=${() => this._createAuto()}>${t('Create it')}</button>`}</div>
    </section>`;
  }

  /** "Rearrange": every dashboard with Glasshaus cards, tidied up in one tap; the one before is kept on this device, for Undo */
  async _findOurs() {
    if (this._ours !== undefined || !this.hass || !this._admin) return;
    this._ours = [];
    try {
      const list = await this.hass.callWS<DashboardEntry[]>({ type: 'lovelace/dashboards/list' });
      const all: DashboardEntry[] = [...(list.some((d) => d.url_path === 'lovelace') ? [] : [{ url_path: null, title: t('Overview') }]), ...list];
      const toConvert: GlasshausPanel['_toConvert'] = [];
      const found = await Promise.all(all.map(async (d) => {
        const config = await this._readDashboard(d.url_path), name = d.title || d.url_path || '';
        const report = conversionReport(config, this.hass);
        if (report) toConvert.push({ entry: d, title: name, report });
        /* One written in a YAML file can be read, not changed */
        if (d.mode && d.mode !== 'storage') return [];
        return config && isOurs(config) ? [{ url: d.url_path, title: name, untidy: isUntidy(config, this._classOf), undo: !!this._before(d.url_path, config) }] : [];
      }));
      this._ours = found.flat();
      this._toConvert = toConvert.sort((x, y) => all.indexOf(x.entry) - all.indexOf(y.entry));
      this._taken = list.map((d) => d.url_path || '');
    } catch { /* no list: nothing to offer */ }
    this.requestUpdate();
  }
  _classOf = (id: string): string | undefined => this.hass.states[id]?.attributes.device_class;
  _readDashboard(url: string | null) { return this.hass.callWS<Dashboard>({ type: 'lovelace/config', url_path: url }).catch(() => null); }
  /** The dashboard as it was before "Rearrange", unless it was edited since: Undo must not lose that work */
  _before(url: string | null, now: Dashboard): Dashboard | null {
    try {
      const kept = JSON.parse(localStorage.getItem(`glasshaus-before-${url || 'lovelace'}`) || 'null');
      return kept && same(kept.after, now) ? kept.before : null;
    } catch { return null; }
  }
  async _rearrange(url: string | null, undo: boolean) {
    const key = `glasshaus-before-${url || 'lovelace'}`;
    try {
      const now = await this._readDashboard(url);
      const next = now && (undo ? this._before(url, now) : rearrange(now, this._classOf));
      if (!next) { this._note = t('This dashboard was edited since: it is left as it is.'); this._ours = undefined; this.requestUpdate(); return; }
      if (!undo) {
        try { localStorage.setItem(key, JSON.stringify({ before: now, after: next })); }
        catch { this._note = t('No room left in this browser to keep the current layout: nothing was changed.'); return; }
      }
      await this.hass.callWS({ type: 'lovelace/config/save', url_path: url, config: next });
      if (undo) localStorage.removeItem(key);
      this._note = undo ? t('Back to the layout before.') : t('Rearranged. Not to your taste? Undo brings the layout before back.');
    } catch (e) { this._note = t('Could not save: {error}', { error: (e as Error)?.message || String(e) }); }
    this._ours = undefined;
    this.requestUpdate();
  }
  _rearrangeCard() {
    if (!this._ours?.length) return nothing;
    return html`<section class="card">
      <h2>${t('Rearrange a dashboard')}</h2>
      <p class="h">${t('Holes, narrow cards, everything mixed up? One tap sorts your cards by theme (rooms, comfort, security, media…) and lines them up in even columns, with compact tiles. Your other settings stay the same.')}</p>
      ${this._ours.map((d) => this._row(d.title, d.untidy ? '' : t('Well arranged'), html`<div class="links in">
        <button class="btn" @click=${() => navigate(`/${d.url || 'lovelace'}`)}>${t('Open it')}</button>
        ${d.undo ? html`<button class="btn" data-undo=${d.url || 'lovelace'} @click=${() => this._rearrange(d.url, true)}>${t('Undo')}</button>` : nothing}
        ${d.untidy ? html`<button class="btn main" data-rearrange=${d.url || 'lovelace'} @click=${() => this._rearrange(d.url, false)}>${t('Rearrange')}</button>` : nothing}</div>`))}
    </section>`;
  }

  /** A Glasshaus copy of a dashboard made with Mushroom cards or Home Assistant's own (src/cards/setup/convert.ts). The original is only read */
  async _convert(entry: DashboardEntry, name: string) {
    if (this._converting) return;
    this._converting = true;
    this._converted = null;
    this._note = t('Creating…');
    let id: string | undefined;
    try {
      const now = await this._readDashboard(entry.url_path);
      if (!now) throw new Error(t('This dashboard can\'t be read.'));
      const from = entry.url_path || 'lovelace', base = `${entry.url_path || 'home'}-glasshaus`;
      let url = base;
      for (let i = 2; this._taken.includes(url); i++) url = `${base}-${i}`;
      const label = `${name} · Glasshaus`;
      const { config, report } = convertCopy(now, this.hass, { from, to: url, title: name });
      id = (await this.hass.callWS<{ id?: string }>({ type: 'lovelace/dashboards/create', url_path: url, title: label, icon: entry.icon || 'mdi:home-variant-outline',
        show_in_sidebar: true, require_admin: !!entry.require_admin, mode: 'storage' }))?.id;
      await this.hass.callWS({ type: 'lovelace/config/save', url_path: url, config });
      this._converted = { url, title: label, report, mushroom: { before: hasMushroom(now), now: hasMushroom(config) } };
      this._note = '';
      this._ours = undefined;
    } catch (e) {
      /* No empty dashboard left behind */
      if (id) await this.hass.callWS({ type: 'lovelace/dashboards/delete', dashboard_id: id }).catch(() => undefined);
      this._note = t('Could not save: {error}', { error: (e as Error)?.message || String(e) });
    }
    this._converting = false;
    this.requestUpdate();
    /* The report takes its place above the button that was touched */
    if (this._converted) { await this.updateComplete; this.shadowRoot?.querySelector('[data-converted]')?.scrollIntoView({ block: 'center' }); }
  }
  _convertCard() {
    if (!this._toConvert.length && !this._converted) return nothing;
    const kept = (k: Kept) => `${k.view}: ${k.name || k.type} (${KEPT_LABELS()[k.reason]})`;
    const c = this._converted, SHOWN = 8;
    return html`<section class="card">
      <h2>${t('Convert a dashboard')}</h2>
      <p class="h">${t('Made with Home Assistant\'s own cards, with Mushroom, or with both? One tap makes a Glasshaus copy, with the same pages, groups and actions. Yours stays as it is, beside it. What has no equivalent (map, text, picture…) is copied unchanged.')}</p>
      ${c ? html`<div class="done" data-converted=${c.url}>
        <div class="t">${t('"{title}" is ready, in the sidebar.', { title: c.title })}</div>
        <p class="h">${plural(c.report.converted, '{n} card converted.', '{n} cards converted.')} ${c.mushroom.now ? t('Keep Mushroom installed for its cards listed below.') : c.mushroom.before ? t('It no longer needs Mushroom.') : ''}</p>
        ${c.report.kept.length ? html`<p class="h">${t('Left as they are:')}</p><ul class="h">${c.report.kept.slice(0, SHOWN).map((k) => html`<li>${kept(k)}</li>`)}${c.report.kept.length > SHOWN ? html`<li>${t('and {n} more', { n: c.report.kept.length - SHOWN })}</li>` : nothing}</ul>` : nothing}
        ${c.report.doubleTaps ? html`<p class="h">${t('Double taps were left out: Glasshaus cards have a tap and a long press.')}</p>` : nothing}
        ${c.report.switches ? html`<p class="h">${t('The switch above a list, that turned everything on or off, was left out.')}</p>` : nothing}
        ${c.report.buttons ? html`<p class="h">${t('The menu and back buttons were left out: Home Assistant has its own.')}</p>` : nothing}
        <div class="links"><button class="btn main" data-open-converted @click=${() => navigate(`/${c.url}`)}>${t('Open it')}</button></div></div>` : nothing}
      ${this._toConvert.map((d) => this._row(d.title, [plural(d.report.converted, '{n} card to convert', '{n} cards to convert'), d.report.kept.length ? plural(d.report.kept.length, '{n} stays as it is', '{n} stay as they are') : ''].filter(Boolean).join(' · '),
        html`<button class="btn ${c ? '' : 'main'}" data-convert=${d.entry.url_path || 'lovelace'} ?disabled=${this._converting} @click=${() => this._convert(d.entry, d.title)}>${t('Convert')}</button>`))}
    </section>`;
  }

  /** The house check-up (checkup.ts) */
  _checkup() {
    const el = this._check ||= Object.assign(document.createElement('glasshaus-checkup') as GlasshausCheckup, { ignore: (ids: string[]) => this._ignore(ids) });
    if (!el._config) el.setConfig({});
    el.hass = this.hass;
    return html`${el}`;
  }
  declare _check: GlasshausCheckup | undefined;
  /** Saved at once, over what is saved: changes not saved yet in the other tabs stay so */
  async _ignore(ignored: string[]) {
    await saveHouse(this.hass, { ...houseSettings(), ignored });
    this._house = { ...this._house, ignored };
  }

  /** On a phone, the tab that is open stays in sight in the row of tabs; another tab opens at its top */
  updated(changed: Map<string, unknown>) {
    if (this.shadowRoot) followScroll(this.shadowRoot, '.scroll');
    if (!changed.has('_tab')) return;
    this.shadowRoot?.querySelector('.scroll')?.scrollTo(0, 0);
    const nav = this.shadowRoot?.querySelector('nav'), on = nav?.querySelector<HTMLElement>('[aria-selected=true]');
    if (nav && on) nav.scrollLeft = on.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2;
  }

  _personalTab() {
    const p = this._personal;
    return html`
      <section class="card">
        <h2>${t('Your preferences')}</h2>
        <p class="h">${t('Only for you, on every device you sign in to.')}</p>
        ${this._row(t('Language of the cards'), t('Automatic follows your Home Assistant profile.'),
          this._choices(p.language, [['auto', t('Automatic')], ['en', 'English'], ['fr', 'Français'], ['de', 'Deutsch'], ['es', 'Español']], (v) => this._setPersonal({ language: v }), t('Language of the cards')))}
        ${this._row(t('Animations'), '', this._choices(p.motion, [['house', t('Like the house')], ['on', t('motion|On')], ['off', t('motion|Off')]], (v) => this._setPersonal({ motion: v }), t('Animations')))}
        ${this._row(t('Density'), '', this._choices(p.density, [['house', t('Like the house')], ...DENSITY_LABELS()], (v) => this._setPersonal({ density: v }), t('Density')))}
        ${this._row(t('Dashboard tabs'), '', this._choices(p.tabs, [['house', t('Like the house')], ...TAB_LABELS()], (v) => this._setPersonal({ tabs: v }), t('Dashboard tabs')))}
        ${this._row(t('Your theme'), t('Each device can keep its own theme, in your profile.'),
          html`<a class="link" href="/profile/general">${t('Open the profile')}</a>`)}
      </section>
      ${this._phoneCard()}
      ${this._deviceCard()}`;
  }
  async _findPhone() {
    if (this._phone !== undefined || !this.hass) return;
    this._phone = null;
    try {
      const phone = await this.hass.callWS<PhoneState>({ type: 'glasshaus/phone/get' });
      if (!Array.isArray(phone?.phones)) return;
      this._phone = phone;
      /* The language was changed since: the messages follow */
      if (phone.parts && phone.language !== language()) await this._setPhone(phone.parts);
    } catch { /* cards without the integration, or an older one */ }
    this.requestUpdate();
  }
  /** Saved at once; null: nothing is sent any more */
  async _setPhone(parts: Partial<Record<PhonePart, boolean>> | null) {
    try {
      const saved = await this.hass.callWS<{ parts: PhoneState['parts'] }>({ type: 'glasshaus/phone/set', parts, language: language() });
      this._phone = { ...this._phone!, parts: saved.parts };
    } catch (e) { this._note = t('Could not save: {error}', { error: (e as Error)?.message || String(e) }); }
    this.requestUpdate();
  }
  async _tryPhone() {
    try {
      const { sent } = await this.hass.callWS<{ sent: number }>({ type: 'glasshaus/phone/try', language: language() });
      this._note = sent ? t('Sent: look at your phone.') : t('Your phone could not be reached: open the Home Assistant app on it, then try again.');
    } catch (e) { this._note = t('Could not send: {error}', { error: (e as Error)?.message || String(e) }); }
  }
  /** Important alerts on this person's phones, Home Assistant open or not */
  _phoneCard() {
    this._findPhone();
    const p = this._phone;
    if (!p) return nothing;
    const reachable = p.phones.length > 0;
    return html`
      <section class="card phone">
        <h2>${t('Alerts on your phone')}</h2>
        <p class="h">${t('Sent by Home Assistant itself, even when nothing is open. Only for you, saved at once.')}</p>
        ${reachable ? nothing : html`<p class="warn">${t('No phone found for your account. Install the Home Assistant app on it, sign in with this account, allow notifications, then reload this page.')}
          <a class="link" href="https://companion.home-assistant.io/" target="_blank" rel="noopener">${t('Get the app')}</a></p>`}
        ${this._row(t('Send me the important alerts'), p.phones.join(', '),
          this._switch(!!p.parts, (v) => this._setPhone(v ? {} : null), t('Send me the important alerts'), !reachable && !p.parts))}
        ${p.parts ? PHONE_LABELS.map(([part, title, hint]) => this._row(t(title), t(hint),
          this._switch(p.parts![part], (v) => this._setPhone({ ...p.parts!, [part]: v }), t(title)))) : nothing}
        ${reachable ? html`<div class="links"><button class="btn" @click=${() => this._tryPhone()}>${t('Send a test')}</button></div>` : nothing}
      </section>`;
  }
  _setDevice(patch: Partial<DeviceSettings>) { saveDevice({ ...this._device, ...patch }); this._device = deviceSettings(); }
  /** Wall tablet mode: this screen only, saved at once (tablet.ts) */
  _deviceCard() {
    const d = this._device;
    const time = (value: string, change: (v: string) => void, label: string) => html`<input class="time" type="time" .value=${value} aria-label=${label}
      @change=${(e: Event) => change((e.target as HTMLInputElement).value)}>`;
    return html`
      <section class="card">
        <h2>${t('This device')}</h2>
        <p class="h">${t('Only for this screen, saved at once. On a kiosk browser, the address ?glasshaus_tablet=on turns it on and ?glasshaus_tablet=off turns it off.')}</p>
        ${this._row(t('Glass notifications'), t('Messages at the top of this screen: machine finished, doorbell, leak, your automations.'),
          this._switch(d.toasts, (v) => this._setDevice({ toasts: v }), t('Glass notifications')))}
        ${this._row(t('Wall tablet'), t('For a screen that stays on the wall: full-screen dashboards, a clock when nobody uses it, a darker screen at night.'),
          this._switch(d.tablet, (v) => this._setDevice({ tablet: v }), t('Wall tablet')))}
        ${d.tablet ? html`
          ${this._row(t('Hide the header and the sidebar'), t('On the dashboards only. The Glasshaus panel and the settings keep them.'),
            this._switch(d.kiosk, (v) => this._setDevice({ kiosk: v }), t('Hide the header and the sidebar')))}
          ${this._row(t('Clock screen after'), t('The time, the date and the weather outside. A touch brings the dashboard back.'),
            this._choices(String(d.screensaver), SCREENSAVER_MINUTES.map((n) => [String(n), minutesLabel(n)] as [string, string]), (v) => this._setDevice({ screensaver: Number(v) }), t('Clock screen after')))}
          ${this._row(t('Back to the first view after'), '',
            this._choices(String(d.home), HOME_MINUTES.map((n) => [String(n), minutesLabel(n)] as [string, string]), (v) => this._setDevice({ home: Number(v) }), t('Back to the first view after')))}
          ${this._row(t('Darker at night'), '', html`<div class="night">
            ${d.night ? html`${time(d.nightFrom, (v) => this._setDevice({ nightFrom: v }), t('From'))}<span>–</span>${time(d.nightTo, (v) => this._setDevice({ nightTo: v }), t('To'))}` : nothing}
            ${this._switch(d.night, (v) => this._setDevice({ night: v }), t('Darker at night'))}</div>`)}
          <p class="h">${t('The screen stays awake where the browser allows it (Home Assistant opened over https). Otherwise, set it in the tablet or in its kiosk browser.')}</p>` : nothing}
      </section>`;
  }

  _about() {
    const themes = Object.keys(this.hass?.themes?.themes || {}).filter((n) => n.startsWith('Glasshaus'));
    const cards = (window.customCards || []).filter((c) => c.type?.startsWith('glasshaus-')).length;
    return html`
      <section class="card">
        <h2>Glasshaus ${VERSION}</h2>
        ${this._row(t('Cards'), t('{n} cards ready in "Add card"', { n: cards }), html`<span class="ok">✓</span>`)}
        ${this._row(t('Themes'), themes.length ? themes.join(', ') : t('Not loaded: see Settings › Repairs.'), html`<span class=${themes.length ? 'ok' : 'bad'}>${themes.length ? '✓' : '!'}</span>`)}
        <div class="links">
          <a class="link" href="/config/repairs">${t('Repairs')}</a>
          <a class="link" href="https://github.com/masiwan-labs/glasshaus/blob/main/docs/INSTALLATION.md" target="_blank" rel="noopener">${t('Installation guide')}</a>
          <a class="link" href="https://github.com/masiwan-labs/glasshaus/releases" target="_blank" rel="noopener">${t('What\'s new')}</a>
        </div>
      </section>
      ${this._report()}
      <section class="card">
        <h2>${t('Back up the settings')}</h2>
        <p class="h">${t('They are in Home Assistant\'s backups already. A file lets you take them to another house.')}</p>
        <div class="links">
          <button class="btn" @click=${() => this._export()}>${t('Export')}</button>
          <label class="btn" ?hidden=${!this._admin}>${t('Import')}<input type="file" accept="application/json" hidden @change=${(e: Event) => this._import(e)}></label>
        </div>
      </section>`;
  }
  /** The bug form on GitHub, versions included: what it will carry is shown first */
  _report() {
    const facts = reportFacts(this.hass);
    const lines: [string, string][] = [['Glasshaus', facts.version], ['Home Assistant', facts['ha-version']], [t('Theme'), facts.theme], [t('Device'), facts.device]];
    return html`
      <section class="card report">
        <h2>${t('Something not working?')}</h2>
        <p class="h">${t('This opens a form on GitHub, with the lines below already filled in. You add what happens, read it over, and nothing is sent until you submit it. A free GitHub account is needed.')}</p>
        <dl>${lines.filter(([, value]) => value).map(([label, value]) => html`<div><dt>${label}</dt><dd>${value}</dd></div>`)}</dl>
        <a class="btn main" href=${reportUrl(facts)} target="_blank" rel="noopener">${t('Report a problem')}</a>
        <p class="h foot">${t('Reports are public. Nothing about your home or what is connected to it is filled in.')}</p>
      </section>`;
  }
  _export() {
    const blob = new Blob([JSON.stringify({ glasshaus: VERSION, house: houseSettings(), personal: personalSettings() }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'glasshaus-settings.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  async _import(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      this._house = parseHouse(data.house ?? HOUSE_DEFAULTS);
      this._personal = parsePersonal(data.personal ?? PERSONAL_DEFAULTS);
      previewHouse(this._house);
      this._note = t('Imported: check, then Save.');
    } catch { this._note = t('This file is not a Glasshaus settings file.'); }
  }

  render() {
    if (!this.hass) return nothing;
    const dirty = this._dirtyHouse || this._dirtyPersonal;
    const body = { look: () => this._look(), interface: () => this._interface(), dashboards: () => this._dashboards(), checkup: () => this._checkup(), personal: () => this._personalTab(), about: () => this._about() }[this._tab]?.() ?? this._look();
    return html`
      <header>
        <ha-menu-button .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>
        <h1>Glasshaus</h1>
      </header>
      <nav role="tablist">${TABS.map(([id, label, path]) => html`
        <button role="tab" aria-selected=${String(this._tab === id)} @click=${() => { this._tab = id; history.replaceState(null, '', `?tab=${id}`); }}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d=${path}></path></svg><span>${t(label)}</span></button>`)}</nav>
      <div class="scroll"><main>${body}</main></div>
      ${dirty || this._note ? html`<div class="bar" role="status">
        <span>${dirty ? t('Changes not saved yet') : this._note}</span>
        ${dirty ? html`<button class="btn ghost" @click=${() => this._discard()}>${t('Discard')}</button>
          <button class="btn main" ?disabled=${this._saving} @click=${() => this._save()}>${t('Save')}</button>` : html`<button class="btn ghost" @click=${() => { this._note = ''; }}>${t('Close')}</button>`}
      </div>` : nothing}`;
  }

  static styles = css`
    /* The top of every page (src/shell/shell.ts): a glass title bar that stays in place, then the content fading out under it.
       The panel takes the whole page, status bar of the phone included, and only its content scrolls. */
    :host{display:flex;flex-direction:column;position:fixed;inset-block:0;inset-inline:var(--ha-sidebar-width,0px) 0;box-sizing:border-box;
      --_gap:var(--gh-shell-gap,14px);
      --_text:var(--gh-text,var(--primary-text-color));--_muted:var(--gh-muted,var(--secondary-text-color));
      --_glass:var(--gh-glass,var(--ha-card-background,var(--card-background-color)));--_stroke:var(--gh-stroke,var(--divider-color));--_line:var(--gh-line,var(--_stroke));
      --_accent:var(--ghs-accent,var(--gh-accent,var(--primary-color)));--_accentT:var(--ghs-accent-text,var(--gh-accent-text,var(--text-primary-color,#fff)));
      --_chip:var(--gh-chip,rgba(127,127,127,.12));--_track:var(--gh-track,var(--_chip));--_ring:inset 0 0 0 1px var(--gh-ring,transparent);--_r:var(--ghs-radius,var(--gh-radius,28px));
      background:var(--lovelace-background,var(--primary-background-color));background-attachment:fixed;color:var(--_text);
      font-family:var(--gh-font,Manrope,'Segoe UI',system-ui,sans-serif)}
    *{box-sizing:border-box}
    header{flex:none;display:flex;align-items:center;height:60px;margin:max(var(--_gap),var(--safe-area-inset-top,0px)) var(--_gap) 0 22px;padding:0 8px 0 4px;border-radius:22px;
      background:var(--gh-popup-background,var(--card-background-color));border:1px solid var(--_stroke);
      box-shadow:0 18px 40px -18px var(--gh-shadow,rgba(0,0,0,.25)),inset 0 1px 0 var(--gh-highlight,transparent);backdrop-filter:blur(24px) saturate(160%);-webkit-backdrop-filter:blur(24px) saturate(160%)}
    h1{margin:0 0 0 12px;font-size:22px;font-weight:800;letter-spacing:-.01em}
    @media (max-width:870px){header{margin-inline:var(--_gap)}h1{font-size:20px;font-weight:700}}
    .scroll{flex:1;min-height:0;overflow-y:auto;margin-top:8px;padding-bottom:calc(96px + var(--safe-area-inset-bottom,0px))}
    ${unsafeCSS(fadeCss('.scroll'))}
    nav{flex:none;display:flex;gap:6px;padding:8px 16px 0;overflow-x:auto;scrollbar-width:none}
    nav button{display:flex;align-items:center;gap:8px;border:1px solid transparent;background:none;color:var(--_muted);
      border-radius:999px;padding:9px 16px;font:inherit;font-size:14px;font-weight:600;cursor:pointer;white-space:nowrap}
    nav svg{width:18px;height:18px;fill:currentColor}
    main{max-width:760px;margin:0 auto;padding:4px 16px;display:grid;grid-template-columns:minmax(0,1fr);gap:16px}
    .card{background:var(--_glass);border:1px solid var(--_stroke);border-radius:var(--_r);padding:20px 22px}
    h2{margin:0 0 6px;font-size:16px;font-weight:700}
    .h{margin:0;font-size:13px;line-height:1.45;color:var(--_muted)}
    .lead{padding:0 4px}
    .row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 16px;padding:14px 0;border-top:1px solid var(--_line)}
    .row:first-of-type{border-top:0}
    .row .t{font-size:14.5px;font-weight:600}
    /* The text gives way first; a control that still doesn't fit goes under it */
    .row .txt{flex:1 1 160px;min-width:0}
    .switch{flex:none;width:48px;height:28px;border-radius:999px;border:1px solid var(--_line);background:var(--_chip);position:relative;cursor:pointer;padding:0}
    .switch span{position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:var(--_muted);transition:transform .2s,background .2s}
    .switch[aria-checked=true]{background:var(--_accent);border-color:transparent}
    .switch[aria-checked=true] span{transform:translateX(20px);background:var(--_accentT)}
    /* A choice stays beside its text, which wraps instead */
    .row:has(glasshaus-choice){flex-wrap:nowrap}.row:has(glasshaus-choice) .txt{flex-basis:0}
    button:disabled,label[disabled]{opacity:.55;cursor:default}
    .swatches{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}
    .sw{width:38px;height:38px;border-radius:50%;border:2px solid transparent;cursor:pointer;padding:0;position:relative;display:grid;place-items:center;
      box-shadow:inset 0 0 0 1px rgba(0,0,0,.12)}
    .sw[aria-checked=true]{outline:2px solid var(--_text);outline-offset:2px}
    .sw.theme{background:var(--gh-accent,var(--primary-color));color:var(--gh-accent-text,#fff);font-weight:700}
    .sw.custom{background:conic-gradient(#f66,#fd6,#6f9,#6cf,#a6f,#f66);color:#fff;font-weight:700;font-size:20px;overflow:hidden}
    .sw.custom input{position:absolute;inset:0;opacity:0;cursor:pointer}
    .warn{margin:12px 0 0;font-size:13px;color:var(--warning-color,#d08a00)}
    .note{margin:0;padding:0 4px;font-size:13px;color:var(--_muted)}
    .preview .cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px;margin-top:12px;
      padding:16px;border-radius:calc(var(--_r) - 6px);background:var(--lovelace-background,var(--primary-background-color))}
    .night{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:8px;min-width:0}
    .time{border:1px solid var(--_line);background:var(--_chip);color:var(--_text);border-radius:12px;padding:6px 8px;font:inherit;font-size:13.5px}
    .themes{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
    .theme-opt i{flex:none;width:18px;height:18px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(127,127,127,.45)}
    .h.looks{margin-top:14px}
    .theme-opt{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--_line);background:var(--_chip);color:var(--_text);border-radius:999px;padding:9px 16px;font:inherit;font-size:13.5px;font-weight:600;cursor:pointer}
    .theme-opt[aria-pressed=true]{background:color-mix(in srgb,var(--_accent) 24%,transparent);border-color:color-mix(in srgb,var(--_accent) 60%,transparent)}
    /* The open tab is a lighter glass; the plain accent stays for the switches and the main buttons */
    nav button[aria-selected=true]{background:color-mix(in srgb,var(--_text) 16%,transparent);border-color:color-mix(in srgb,var(--_text) 26%,transparent);color:var(--_text)}
    :host([light]) nav button[aria-selected=true]{background:rgba(255,255,255,.75);border-color:var(--_line);box-shadow:0 2px 10px rgba(20,30,60,.10)}
    .done{margin:14px 0 6px;padding:14px 16px;border-radius:calc(var(--_r) - 8px);background:var(--_chip);box-shadow:var(--_ring)}.done .t{font-size:14.5px;font-weight:600;margin-bottom:4px}
    .done p+p,.done ul+p{margin-top:8px}.done ul{margin:4px 0 0;padding-left:18px}
    .links{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}.links.in{margin:0}
    .link{color:var(--_accent);font-weight:600;text-decoration:none;font-size:14px}
    .ok{color:var(--success-color,#43a047);font-weight:700}.bad{color:var(--error-color,#db4437);font-weight:700}
    .btn{display:inline-flex;align-items:center;border:1px solid var(--_line);background:var(--_chip);color:var(--_text);border-radius:999px;padding:9px 18px;font:inherit;font-size:14px;font-weight:600;cursor:pointer}
    .btn.main{background:var(--_accent);color:var(--_accentT);border-color:transparent}
    .btn.ghost{background:none}
    a.btn{text-decoration:none}
    .report dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:10px 20px;margin:16px 0 18px;padding:14px 16px;border-radius:calc(var(--_r) - 8px);background:var(--_chip);box-shadow:var(--_ring)}
    .report dt{font-size:12.5px;color:var(--_muted)}.report dd{margin:2px 0 0;font-size:14px;font-weight:600;overflow-wrap:anywhere}
    .report .foot{margin-top:12px}
    @media (max-width:600px){.report dl{gap:8px}.report dl div{display:flex;align-items:baseline;justify-content:space-between;gap:12px}.report dt{flex:none}.report dd{margin:0;text-align:right}}
    .bar{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:8px 8px 8px 20px;
      border-radius:999px;background:var(--gh-popup-background,var(--card-background-color));border:1px solid var(--_stroke);
      backdrop-filter:blur(20px) saturate(160%);-webkit-backdrop-filter:blur(20px) saturate(160%);box-shadow:0 12px 32px rgba(0,0,0,.25);
      font-size:14px;font-weight:600;max-width:calc(100% - 32px);z-index:5}
    @media (max-width:600px){.bar{left:16px;right:16px;transform:none}}
    @media (prefers-reduced-motion:reduce){.switch span{transition:none}}
  `;
}
if (!customElements.get('glasshaus-panel')) customElements.define('glasshaus-panel', GlasshausPanel);
