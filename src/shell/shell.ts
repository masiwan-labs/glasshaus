import { followSettings, houseSettings, onSettings, SHELL_PARTS, tabsMode, type ShellPart, type Tabs } from '../core/settings.ts';
import type { Hass } from '../types.ts';
import { addThumb, removeThumb } from './thumb.ts';
import { fadeCss, followScroll } from './fade.ts';
import { followNotifications, onPill, showPill } from './pill.ts';
import { showVoice } from './voice.ts';
import { followToasts, onToast, onToasts, toast } from './toasts.ts';
import { kioskOn, startTablet } from './tablet.ts';
import { followEnds } from '../core/ongoing.ts';
/* ------------------------------------------------------------------ */
/* The shell: Home Assistant's own interface in the glass look         */
/* ------------------------------------------------------------------ */
/* The integration loads glasshaus.js on every page of Home Assistant (frontend extra module), so this
   file also runs outside the dashboards. When a Glasshaus theme is on for the whole page (its --gh-glass
   variable is set on <html>), it restyles Home Assistant's frame: a floating glass sidebar, a header
   with no bar and underlined tabs, glass dialogs and menus, rounder fields and buttons, the settings
   pages in the same style. The cards themselves never change.

   How: Home Assistant's components draw in shadow roots, which a theme can't reach. Each rule below
   is a small style sheet "adopted" by the shadow root of one component (adoptedStyleSheets), plus
   page-wide variables for what Home Assistant already lets themes set. Nothing of Home Assistant is
   replaced, and taking a sheet back restores it exactly.

   Safety: every rule names a part of the component it expects (`expect`). If a Home Assistant update
   renames it, the rule switches itself off for that part and the panel says so, instead of drawing
   something broken. Each group (sidebar, header…) can be turned off in the panel (house settings). */

interface Rule {
  part: ShellPart;
  /** Component whose shadow root takes the sheet */
  tag: string;
  /** Selector that must exist in that shadow root once drawn, otherwise the rule stays off */
  expect: string;
  css: string;
  /** A list in that shadow root whose scroll bar Glasshaus draws itself (thumb.ts) */
  thumb?: string;
  /** The areas in that shadow root that scroll under a title bar: their top fades out once scrolled (fade.ts) */
  fade?: string;
  /** A choice rather than a look: on when this says so, whatever the theme and the part's switch */
  when?: () => boolean;
}

const ON = 'var(--ghs-accent, var(--gh-on))';
const ON_TEXT = 'var(--ghs-accent-text, var(--gh-on-text))';
/* Text of a button that can't be used: dimmed, still readable (Home Assistant's grey is lost on the glass) */
const OFF_TEXT = 'color-mix(in srgb, var(--gh-text) 85%, transparent)';
const GLASS = 'background: var(--gh-popup-background); border: 1px solid var(--gh-stroke); box-shadow: 0 18px 40px -18px var(--gh-shadow), inset 0 1px 0 var(--gh-highlight); backdrop-filter: blur(24px) saturate(160%); -webkit-backdrop-filter: blur(24px) saturate(160%);';
/* What text scrolls under: the colour of the dialogs, laid on the page's own so that nothing shows through */
const OVER_TEXT = 'background: linear-gradient(var(--gh-popup-background), var(--gh-popup-background)) var(--primary-background-color) !important;';
const GAP = 'var(--gh-shell-gap, 14px)';
/* Height of the phone's status bar, which the companion app draws the pages under (0 in a browser) */
const STATUS = 'var(--safe-area-inset-top, 0px)';
/* Space above a title bar: the status bar already leaves room under the clock, so the usual gap isn't added to it */
const TOP = `max(${GAP}, ${STATUS})`;
/* Every page has the same top: a glass title bar that stays in place, a small gap (BELOW), then the content fading out
   under it. On a dashboard (gh-wall, set by followWall), the background stays still, and the cards fade out below the
   title bar instead of showing above it or behind the clock. The background can't hide the cards, being under them: a
   strip of it is drawn again above them, over the same area so that no edge shows. The other pages scroll in an area
   of their own, which starts after the gap and fades by itself (fade.ts). */
const BELOW = '8px';
const FADE = `linear-gradient(#000 calc(var(--edge) + ${BELOW}), rgba(0, 0, 0, .5) calc(var(--edge) + 18px), rgba(0, 0, 0, .15) calc(var(--edge) + 28px), transparent calc(var(--edge) + 38px))`;
const STRIP = `content: ''; position: fixed; inset: 0; z-index: -1; pointer-events: none; --edge: calc(60px + ${TOP}); mask-image: ${FADE}; -webkit-mask-image: ${FADE};`;

/* Settings and other pages with a title bar (Settings, Developer tools, History, Logbook…) */
const SUBPAGE = `
  .toolbar { background: none !important; border: 0 !important; height: auto !important; padding: ${TOP} ${GAP} 0 22px !important; }
  :host([narrow]) .toolbar { padding-inline: ${GAP} !important; }
  .toolbar-content { ${GLASS} border-radius: 22px; height: 60px !important; padding: 0 8px !important; box-sizing: border-box; }
  .main-title { font-size: 22px; font-weight: 800; letter-spacing: -0.01em; color: var(--gh-text) !important; }
  @media (max-width: 870px) { .main-title { font-size: 20px; font-weight: 700; } }
  ha-menu-button, ha-icon-button-arrow-prev, ::slotted([slot="toolbar-icon"]) { color: var(--gh-text) !important; }
  #tabbar a { color: inherit !important; }
  .container { height: calc(100% - 60px - ${BELOW} - ${TOP}) !important; margin-top: ${BELOW}; }
  #tabbar.bottom-bar { background: var(--gh-popup-background) !important; border-top: 1px solid var(--gh-stroke) !important; }
  ${fadeCss('.content')}`;

/* Pages with a plain top bar, with or without a side pane. Their content works out its height from --header-height:
   it gets the room the glass bar really takes. */
const APP_BAR = `
  .top-app-bar { background: none !important; box-shadow: none !important; padding: ${TOP} ${GAP} 0 22px !important; }
  :host([narrow]) .top-app-bar { padding-inline: ${GAP} !important; }
  .row { ${GLASS} border-radius: 22px; height: 60px !important; padding-inline: 4px 8px !important; }
  .sub-row { border-bottom: 0 !important; }
  .title { font-size: 22px; font-weight: 800; letter-spacing: -0.01em; line-height: 60px !important; padding-inline-start: 12px !important; color: var(--gh-text); }
  ::slotted(h1[slot="title"]) { font: inherit !important; letter-spacing: inherit !important; }
  :host([narrow]) .title { font-size: 20px; font-weight: 700; }
  ::slotted([slot="navigationIcon"]), ::slotted([slot="actionItems"]) { color: var(--gh-text); }
  .top-app-bar-fixed-adjust { top: calc(60px + ${BELOW} + var(--sub-row-height, 0px) + ${TOP}) !important; --header-height: calc(60px + ${BELOW} + ${TOP} - ${STATUS}); }`;
const PANE = '.top-app-bar-fixed-adjust--pane';

export const RULES: Rule[] = [
  /* Sidebar: a floating glass panel, with the page's background behind it */
  { part: 'sidebar', tag: 'home-assistant-main', expect: 'ha-drawer', css: `
    :host { --ha-sidebar-width: calc(80px + var(--safe-area-inset-left, 0px)); }
    :host([expanded]) { --ha-sidebar-width: calc(276px + var(--safe-area-inset-left, 0px)); }
    :host([modal]) { --ha-sidebar-width: unset; }
    partial-panel-resolver::before { background: var(--lovelace-background, var(--primary-background-color)) !important; }` },
  { part: 'sidebar', tag: 'ha-drawer', expect: '.sidebar-shell, wa-drawer', css: `
    .sidebar-shell { border: 0 !important; padding: ${TOP} 0 ${GAP} ${GAP}; }
    :host([type="modal"]) .sidebar-shell, wa-drawer { padding: 0; }
    wa-drawer::part(dialog) { background: transparent !important; box-shadow: none !important; }` },
  { part: 'sidebar', tag: 'ha-sidebar', expect: '.menu', css: `
    :host { border-radius: 28px; ${GLASS} font-family: inherit; }
    :host([narrow]) { margin: max(12px, ${STATUS}) 12px 12px; height: calc(100% - 12px - max(12px, ${STATUS})); width: calc(100% - 24px); }
    .menu { border: 0 !important; background: none !important; height: 72px !important; padding-top: 0 !important; padding-inline: 8px !important; }
    /* On a phone, the title is level with the dashboard's title bar */
    :host([narrow]) .menu { height: 64px !important; padding-block: 0 4px !important; }
    .title { font-size: 16px; font-weight: 800; letter-spacing: -0.01em; color: var(--gh-text); }
    .menu ha-icon-button { color: var(--gh-muted); }
    ha-list-nav { margin-block: 0 !important; padding-inline: 8px; }
    ha-list-item-button { border-radius: 14px !important; --ha-row-item-min-height: 44px; margin-inline-start: 0 !important; margin-bottom: 4px !important; }
    :host([expanded]) ha-list-item-button { width: 100% !important; }
    :host(:not([expanded])) ha-list-item-button { width: 48px !important; }
    ha-list-item-button::part(headline) { color: var(--gh-text); }
    ha-list-item-button .item-text { font-weight: 600 !important; font-size: 14px !important; }
    ha-icon[slot="start"], ha-svg-icon[slot="start"] { color: var(--gh-muted) !important; --mdc-icon-size: 21px; }
    ha-list-item-button.selected::before { background: ${ON} !important; opacity: .2 !important; border-radius: 14px !important; }
    ha-list-item-button.selected::part(headline) { color: var(--gh-text) !important; font-weight: 700; }
    ha-list-item-button.selected ha-svg-icon[slot="start"], ha-list-item-button.selected ha-icon[slot="start"] { color: var(--gh-text) !important; }
    .badge { background: ${ON} !important; color: ${ON_TEXT} !important; font-weight: 700 !important; }
    ha-list-nav.after-spacer { padding-bottom: 8px; }
    ha-user-badge { --ha-user-badge-size: 32px; }
    /* The list of panels: the browser's scroll bar is hidden, Glasshaus draws a thin one that shows while scrolling (thumb.ts) */
    ha-list-nav.ha-scrollbar { scrollbar-gutter: auto; scrollbar-width: none; }
    ha-list-nav.ha-scrollbar::-webkit-scrollbar { display: none; }`, thumb: 'ha-list-nav.ha-scrollbar' },

  /* Dashboard header: no bar, the title and underlined tabs on the background; glass once scrolled */
  { part: 'header', tag: 'hui-root', expect: '.toolbar', css: `
    .header { background: transparent !important; backdrop-filter: none !important; box-shadow: none !important; padding-top: ${TOP} !important; }
    :host([scrolled]) .header .toolbar { ${GLASS} }
    :host([gh-wall]) hui-view-background { position: fixed !important; }
    :host([gh-wall][scrolled]) .header::before { ${STRIP} background: var(--primary-background-color); }
    :host([gh-wall][scrolled]) .header::after { ${STRIP} background: var(--gh-shell-wall); opacity: var(--gh-shell-wall-opacity, 1); }
    .toolbar { margin-inline: 22px ${GAP}; border-radius: 22px; border: 1px solid transparent !important; height: 60px !important; padding-inline: 12px 8px !important; box-sizing: border-box; transition: background .2s, box-shadow .2s; }
    .narrow .toolbar { margin-inline: ${GAP} !important; }
    ha-tab-group { --ha-tab-indicator-color: ${ON} !important; --ha-tab-active-text-color: var(--gh-text) !important; --track-width: 3px; align-self: center !important; height: auto !important; }
    ha-tab-group-tab { --ha-tab-group-tab-height: 44px !important; height: 44px !important; color: var(--gh-muted); font-size: 15px; font-weight: 700; }
    ha-tab-group-tab::part(base) { padding-inline: 12px !important; padding-top: 11px !important; }
    .action-items { gap: 8px; }
    .action-items ha-icon-button, .action-items ha-dropdown > ha-icon-button { --ha-icon-button-size: 42px; border-radius: 50%; background: var(--gh-chip); border: 1px solid var(--gh-line, var(--gh-stroke)); color: var(--gh-text); }
    hui-view-container { padding-top: calc(60px + ${GAP} + ${TOP}) !important; }
    .main-title { font-size: 22px; font-weight: 800; letter-spacing: -0.01em; color: var(--gh-text); }
    /* On a phone, page titles keep the size of the Glasshaus panel's */
    @media (max-width: 870px) { .main-title { font-size: 20px; font-weight: 700; } }` },

  /* The view tabs as icons, text or both (house or personal setting "tabs"), with any theme.
     Home Assistant draws a tab with an icon as the icon alone (class icon-only), or icon and title when
     the view asks for it (icon-and-title); the icon carries the view's title. Text comes from that title,
     so a view without a title keeps its icon, and a view without an icon keeps its title. */
  ...tabRules(),

  /* The new Overview's banner sits under the taller header */
  { part: 'header', tag: 'ha-panel-home', expect: 'hui-root', css: `
    .banner { top: calc(60px + ${GAP} + ${TOP}) !important; left: calc(var(--ha-sidebar-width, 0px) + 22px) !important; right: ${GAP} !important; border-radius: 18px; }
    @media (max-width: 870px) { .banner { left: ${GAP} !important; } }` },

  /* Dashboard edit mode: the bar stays glass, tinted with the accent, so it's clear the page is being edited */
  { part: 'edit', tag: 'hui-root', expect: '.toolbar', css: `
    .edit-mode .toolbar { ${GLASS} background: color-mix(in srgb, ${ON} 16%, var(--gh-popup-background)) !important; border-color: color-mix(in srgb, ${ON} 45%, var(--gh-stroke)) !important; }
    .edit-mode .main-title { font-size: 20px; }
    .edit-mode ha-button { --ha-button-border-radius: 999px; }` },

  /* Settings pages */
  { part: 'settings', tag: 'hass-tabs-subpage', expect: '.toolbar', fade: '.content', css: SUBPAGE },
  { part: 'settings', tag: 'hass-subpage', expect: '.toolbar', fade: '.content', css: `${SUBPAGE}
  .content { margin-top: ${BELOW}; height: calc(100% - 60px - ${BELOW} - ${TOP} - var(--safe-area-inset-bottom, 0px)) !important; }` },
  /* Pages with a plain top bar (Settings' home, the profile…) */
  { part: 'settings', tag: 'ha-top-app-bar-fixed', expect: '.top-app-bar', fade: '.top-app-bar-fixed-adjust', css: `${APP_BAR}
    ${fadeCss('.top-app-bar-fixed-adjust')}` },
  /* The same bar with a side pane on a computer (Calendar, To-do lists) */
  { part: 'settings', tag: 'ha-two-pane-top-app-bar-fixed', expect: '.top-app-bar', fade: `${PANE} .content, .top-app-bar-fixed-adjust:not(${PANE})`, css: `${APP_BAR}
    .shadow-container { display: none; }
    ${fadeCss(`${PANE} .content, .top-app-bar-fixed-adjust:not(${PANE})`)}` },
  /* Lists that scroll by themselves, below a row of filters */
  { part: 'settings', tag: 'hass-tabs-subpage-data-table', expect: '*', css: `
    :host(:not([narrow])) ha-data-table, .pane { height: calc(100vh - 60px - ${BELOW} - ${TOP} - var(--safe-area-inset-bottom, 0px)) !important; }
    .pane-content { height: calc(100vh - 60px - 56px - ${BELOW} - ${TOP} - var(--safe-area-inset-bottom, 0px)) !important; }` },
  ...Object.entries({ 'ha-data-table': '.scroller', 'ha-panel-history': '.results', 'ha-logbook-renderer': '.container, lit-virtualizer', 'ha-media-player-browse': '.content, lit-virtualizer', 'ha-config-logs': '.content-column' })
    .map(([tag, fade]): Rule => ({ part: 'settings', tag, expect: '*', fade, css: fadeCss(fade) })),
  { part: 'settings', tag: 'ha-tab', expect: 'div', css: `
    :host { color: var(--gh-muted) !important; font-weight: 700; }
    :host([active]) { color: var(--gh-text) !important; }
    div { height: 56px !important; }
    :host(:not([narrow])[active]) div { border-bottom: 3px solid ${ON} !important; }
    ::slotted([slot="icon"]) { --mdc-icon-size: 20px; color: inherit; }` },
  { part: 'settings', tag: 'ha-tab-group', expect: '*', css: `
    .tab-group-top .tabs { border-bottom: 0 !important; } .indicator { border-bottom-width: 3px !important; border-radius: 3px; }` },
  { part: 'settings', tag: 'ha-config-integrations-dashboard', expect: '.search', css: `
    .search { border-bottom: 0 !important; height: 68px !important; padding: 0 16px 0 22px !important; }` },

  /* Wall tablet mode (tablet.ts), on a dashboard only: no header and no sidebar, the cards use the whole screen */
  { part: 'header', tag: 'hui-root', expect: '.header', when: () => kioskOn() && onDashboard, css: `
    .header { display: none !important; }
    :host hui-view-container { padding-top: var(--safe-area-inset-top, 0px) !important; }` },
  { part: 'sidebar', tag: 'home-assistant-main', expect: 'ha-drawer', when: () => kioskOn() && onDashboard, css: `
    :host, :host([expanded]), :host([modal]) { --ha-sidebar-width: 0px !important; }` },
  { part: 'sidebar', tag: 'ha-drawer', expect: '.sidebar-shell, wa-drawer', when: () => kioskOn() && onDashboard, css: `
    .sidebar-shell, wa-drawer { display: none !important; }` },

  /* What stays in place in a dialog while its content scrolls under it. Home Assistant paints it like the dialog, which
     is see-through here: the text would show behind the buttons. Not every dialog has one at all times, hence no "expect". */
  ...['more-info-update', 'ha-more-info-view-vacuum-segment-mapping', 'ha-more-info-view-vacuum-clean-areas']
    .map((tag): Rule => ({ part: 'dialogs', tag, expect: '*', css: `.footer { ${OVER_TEXT} }` })),
  { part: 'dialogs', tag: 'dialog-startup-progress', expect: '*', css: `.status { ${OVER_TEXT} }` },

  /* Menus (the ⋮ menus and drop-down lists) */
  { part: 'menus', tag: 'ha-dropdown', expect: '#menu', css: `
    :host { --wa-color-surface-raised: var(--gh-popup-background) !important; --wa-color-surface-border: var(--gh-stroke) !important; --wa-border-radius-m: 18px !important; }
    #menu { backdrop-filter: blur(24px) saturate(160%); -webkit-backdrop-filter: blur(24px) saturate(160%); box-shadow: 0 18px 40px -18px var(--gh-shadow), inset 0 1px 0 var(--gh-highlight) !important; padding: 6px !important; }` },
];

function tabRules(): Rule[] {
  /* The icon of a tab, when it carries a title to show (a sub-view's back icon is left alone) */
  const ICON = 'ha-icon[title]:not([title=""]):not(.child-view-icon)';
  const css: Record<Exclude<Tabs, 'auto'>, string> = {
    icons: `
      ha-tab-group-tab.icon-and-title { font-size: 0 !important; }
      ha-tab-group-tab.icon-and-title ha-icon { margin-inline-end: 0 !important; }`,
    text: `
      ha-tab-group-tab.icon-and-title ${ICON} { display: none !important; }
      ha-tab-group-tab.icon-only ${ICON} { --ha-icon-display: none; --mdc-icon-size: 0px; display: inline !important; }
      ha-tab-group-tab.icon-only ${ICON}::after { content: attr(title); }`,
    both: `
      ha-tab-group-tab.icon-only ${ICON} { display: inline-flex !important; align-items: center; gap: var(--ha-space-2, 8px); }
      ha-tab-group-tab.icon-only ${ICON}::after { content: attr(title); }`,
  };
  return (Object.keys(css) as (keyof typeof css)[]).map((mode) => ({
    /* Not "ha-tab-group": the Overview and the rooms' sub-views have no tabs, which would turn the choice off for the whole visit */
    part: 'header' as const, tag: 'hui-root', expect: '.toolbar', css: css[mode], when: () => tabsMode() === mode,
  }));
}

/* What Home Assistant already lets a page set: variables on <html>, one class per part */
const PAGE = `
html.gh-shell { --ha-font-family-body: Manrope, var(--ha-font-family-fallback, Roboto), sans-serif; --ha-font-family-heading: Manrope, sans-serif; --ha-font-family-longform: Manrope, sans-serif; }
html.gh-shell-dialogs {
  --ha-dialog-surface-background: var(--gh-popup-background) !important; --ha-dialog-surface-backdrop-filter: blur(30px) saturate(160%) !important;
  --ha-dialog-border-radius: 30px !important; --dialog-backdrop-filter: blur(4px) !important; --ha-dialog-scrim-backdrop-filter: blur(4px) !important;
  --wa-color-overlay-modal: color-mix(in srgb, var(--primary-background-color) 45%, transparent) !important; }
html.gh-shell-fields {
  --ha-color-fill-primary-loud-resting: var(--gh-button) !important; --ha-color-fill-primary-loud-hover: color-mix(in srgb, var(--gh-button) 88%, ${ON}) !important; --ha-color-on-primary-loud: var(--gh-button-text) !important;
  --ha-color-fill-disabled-loud-resting: color-mix(in srgb, var(--gh-text) 10%, transparent) !important; --ha-color-on-disabled-loud: ${OFF_TEXT} !important; --ha-color-on-disabled-normal: ${OFF_TEXT} !important; --ha-color-on-disabled-quiet: ${OFF_TEXT} !important;
  --ha-button-border-radius: 999px !important; --ha-border-radius-pill: 999px !important; --ha-input-search-border-radius: 999px !important; --ha-input-search-height: 44px !important;
  --wa-form-control-border-radius: 14px !important; --ha-switch-checked-background-color: ${ON} !important; --ha-switch-checked-border-color: ${ON} !important; }
html.gh-shell-header { --ha-panel-toolbar-background: transparent !important; }`;

/* Components we never look inside: the cards (they already are Glasshaus or the user's), big tables, editors */
const SKIP = /^(glasshaus-|hui-.*-card$|ha-card$|hui-view$|hui-section$|hui-grid-section$|ha-data-table$|ha-code-editor$|ha-chart-base$)/;
const TAGS = new Set(RULES.map((r) => r.tag));
/* Looks (one a second) before deciding a part is gone: pages show a loading state first, sometimes for a while */
const PATIENCE = 10;

type State = 'on' | 'off' | 'changed';
export interface ShellStatus {
  /** A Glasshaus theme is on for the page */
  active: boolean;
  /** Each part: on, turned off in the settings, or switched itself off (Home Assistant changed) */
  parts: Record<ShellPart, State>;
  /** Components carrying a Glasshaus sheet at the last look */
  styled: string[];
  /** Components whose expected part is missing (Home Assistant changed them) */
  changed: string[];
}

const sheets = new Map<Rule, CSSStyleSheet>();
const changed = new Set<Rule>();
const seen = new Set<Rule>();
const misses = new WeakMap<Element, Map<Rule, number>>();
let active = false;
/** A dashboard is on screen (wall tablet mode hides the header and sidebar there only) */
let onDashboard = false;
let dashboard: Element | null = null;
let styled: string[] = [];

const sheetOf = (r: Rule) => {
  let s = sheets.get(r);
  if (!s) { s = new CSSStyleSheet(); s.replaceSync(r.css); sheets.set(r, s); }
  return s;
};

/* Every component of interest on the page, through the shadow roots */
const collect = (root: Document | ShadowRoot, out: Element[] = []) => {
  for (const el of root.querySelectorAll('*')) {
    if (TAGS.has(el.localName)) out.push(el);
    if (el.shadowRoot && !SKIP.test(el.localName)) collect(el.shadowRoot, out);
  }
  return out;
};

/* The rule's part is there? Only judged once the component has drawn. A rule that already fitted once on
   this page is never declared changed (a component can be in a state without that part, e.g. loading). */
const fits = (el: Element, sr: ShadowRoot, r: Rule) => {
  if (!sr.childElementCount) return false;
  if (sr.querySelector(r.expect)) { seen.add(r); misses.get(el)?.delete(r); return true; }
  if (seen.has(r)) return false;
  const m = misses.get(el) ?? new Map<Rule, number>();
  misses.set(el, m);
  const n = (m.get(r) ?? 0) + 1;
  m.set(r, n);
  if (n >= PATIENCE) {
    changed.add(r);
    console.info(`Glasshaus: ${r.tag} changed in this Home Assistant version, its ${r.part} style is off`);
  }
  return false;
};

const wanted = (r: Rule) => (r.when ? r.when() : active && houseSettings().shell[r.part]) && !changed.has(r);

/* The strip behind the dashboard's title bar (STRIP) copies the background of the view, which can have its own (picture,
   opacity, theme) */
const followWall = (root: Element | null) => {
  const wall = root?.shadowRoot?.querySelector('hui-view-background');
  if (!root || !wall) return;
  if (!root.hasAttribute('gh-wall')) root.toggleAttribute('gh-wall', true);
  const { background, opacity } = getComputedStyle(wall);
  const style = (root as HTMLElement).style;
  for (const [name, value] of [['--gh-shell-wall', background], ['--gh-shell-wall-opacity', opacity]]) {
    if (style.getPropertyValue(name) !== value) style.setProperty(name, value);
  }
};

/** Applies or takes back each sheet where it belongs; cheap enough to run every second */
export const refresh = (): void => {
  const html = document.documentElement;
  active = getComputedStyle(html).getPropertyValue('--gh-glass').trim() !== '';
  const shell = houseSettings().shell;
  html.classList.toggle('gh-shell', active);
  for (const p of SHELL_PARTS) html.classList.toggle(`gh-shell-${p}`, active && shell[p]);
  const now = new Set<string>();
  const found = collect(document);
  dashboard = found.find((el) => el.localName === 'hui-root') || null;
  onDashboard = !!dashboard;
  if (active && shell.header) followWall(dashboard);
  for (const el of found) {
    const sr = el.shadowRoot;
    if (!sr) continue;
    for (const r of RULES) {
      if (r.tag !== el.localName) continue;
      const s = sheets.get(r);
      const has = !!s && sr.adoptedStyleSheets.includes(s);
      const want = wanted(r) && fits(el, sr, r);
      if (want && !has) sr.adoptedStyleSheets = [...sr.adoptedStyleSheets, sheetOf(r)];
      else if (has && !wanted(r)) sr.adoptedStyleSheets = sr.adoptedStyleSheets.filter((x) => x !== s);
      const on = sheets.has(r) && sr.adoptedStyleSheets.includes(sheets.get(r)!);
      if (on) now.add(el.localName);
      if (r.fade && on) followScroll(sr, r.fade);
      if (r.thumb) {
        const list = on ? sr.querySelector<HTMLElement>(r.thumb) : null;
        if (list) addThumb(sr, list); else removeThumb(sr);
      }
    }
  }
  styled = [...now].sort();
};

/** What the shell is doing, for the panel */
export const shellStatus = (): ShellStatus => ({
  active,
  parts: Object.fromEntries(SHELL_PARTS.map((p) => [p,
    RULES.some((r) => r.part === p && changed.has(r)) ? 'changed' : houseSettings().shell[p] ? 'on' : 'off'])) as Record<ShellPart, State>,
  styled,
  changed: [...changed].map((r) => `${r.tag} (${r.part})`),
});

/* Home Assistant applies the theme when its list of themes arrives, but gives up, for the whole visit, if its
   configuration is not there yet: now and then a page opens without its theme (hass.themes.theme stays empty).
   Reading the list again through Home Assistant's own collection makes it apply the theme, and saves nothing. */
let themeTries = 0;
const applyMissedTheme = (hass?: Hass) => {
  if (!hass?.config || !hass.themes?.themes || hass.themes.theme || themeTries >= 5) return;
  themeTries++;
  hass.connection?._thm?.refresh?.()?.catch(() => {});
};

/* Starts on Home Assistant's own pages only (not on the demo site, nor in the documentation scripts) */
const start = () => {
  const style = document.createElement('style');
  style.id = 'glasshaus-shell';
  style.textContent = PAGE;
  document.head.append(style);
  let tries = 0;
  const tick = () => {
    const app = document.querySelector('home-assistant') as (Element & { hass?: Hass }) | null;
    if (!app) { if (++tries > 20) clearInterval(timer); return; }
    applyMissedTheme(app.hass);
    followSettings(app.hass);
    followToasts(app.hass, onPill);
    if (app.hass?.states) followEnds(app.hass);
    if (document.visibilityState !== 'hidden') { refresh(); showPill(app.hass, dashboard); showVoice(app.hass, dashboard); }
  };
  onToasts(() => followNotifications(onToast));
  const timer = setInterval(tick, 1000);
  /* The pill follows what its buttons do at once, and the header when the window changes size */
  setInterval(() => {
    const open = document.querySelector('glasshaus-pill');
    const app = document.querySelector('home-assistant') as (Element & { hass?: Hass }) | null;
    if (open && !open.hidden && app?.hass && open.hass !== app.hass) { followToasts(app.hass, onPill); open.hass = app.hass; }
    const voice = document.querySelector('glasshaus-voice');
    if (voice?.open && app?.hass?.states) voice.hass = app.hass;
  }, 250);
  window.addEventListener('resize', () => { const app = document.querySelector('home-assistant') as (Element & { hass?: Hass }) | null; if (dashboard?.isConnected) { showPill(app?.hass, dashboard); showVoice(app?.hass, dashboard); } });
  for (const ev of ['location-changed', 'popstate', 'settheme']) window.addEventListener(ev, () => setTimeout(tick, 60));
  onSettings(() => { if (document.querySelector('home-assistant')) refresh(); });
  tick();
  startTablet();
};

if (typeof globalThis.CSSStyleSheet === 'function' && typeof globalThis.document?.head?.append === 'function'
  && 'adoptedStyleSheets' in (globalThis.Document?.prototype ?? {})
  && !(globalThis as { __glasshausShell?: boolean }).__glasshausShell) {
  (globalThis as { __glasshausShell?: boolean }).__glasshausShell = true;
  window.Glasshaus = Object.assign(window.Glasshaus || {}, { shell: { refresh, status: shellStatus }, toasts: { follow: followToasts, show: toast } });
  start();
}
