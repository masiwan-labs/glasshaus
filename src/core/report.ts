import { THEMES } from './theme-list.ts';
import { VERSION } from '../version.ts';
import type { Hass } from '../types.ts';
/* ------------------------------------------------------------------ */
/* "Report a problem"                                                   */
/* ------------------------------------------------------------------ */
/* The bug form on GitHub, with what we always have to ask already filled in. Nothing is sent from here: the link opens the form,
   and the person reads it before submitting. Issues are public, so nothing personal goes in: no address, no name, no entity,
   not the browser's full signature (it can carry the phone's model), not the name of a home-made theme. */
const FORM = 'https://github.com/masiwan-labs/glasshaus/issues/new';

/** The keys are the ids of the form's fields (.github/ISSUE_TEMPLATE/bug.yml) */
export type ReportFacts = { version: string; 'ha-version': string; theme: string; device: string };
type Browser = { userAgent: string; maxTouchPoints?: number };

const SYSTEMS: [RegExp, string][] = [[/iPhone/, 'iPhone'], [/iPad/, 'iPad'], [/Android/, 'Android'], [/CrOS/, 'ChromeOS'], [/Windows/, 'Windows'], [/Macintosh/, 'Mac'], [/Linux/, 'Linux']];
/* The order matters: Edge, Opera and Samsung Internet also say Chrome, and nearly all of them say Safari */
const BROWSERS: [RegExp, string][] = [[/(?:Edg|EdgA|EdgiOS)\/(\d+)/, 'Edge'], [/OPR\/(\d+)/, 'Opera'], [/SamsungBrowser\/(\d+)/, 'Samsung Internet'], [/(?:Firefox|FxiOS)\/(\d+)/, 'Firefox'],
  [/(?:Chrome|CriOS)\/(\d+)/, 'Chrome'], [/Version\/([\d.]+).*Safari/, 'Safari']];

/** "iPhone, Home Assistant app" · "Windows, Chrome 143" */
export function deviceText({ userAgent, maxTouchPoints = 0 }: Browser, app: boolean): string {
  let system = SYSTEMS.find(([re]) => re.test(userAgent))?.[1] || '';
  if (system === 'Mac' && maxTouchPoints > 1) system = 'iPad'; // an iPad says it is a Mac
  const found = BROWSERS.map(([re, name]) => [name, re.exec(userAgent)?.[1]]).find(([, version]) => version);
  const browser = found ? found.join(' ') : '';
  return [system, app ? `Home Assistant app${browser ? ` (${browser})` : ''}` : browser].filter(Boolean).join(', ');
}
/** Is this page shown by Home Assistant's own app? It leaves its bridge on the window. */
const inApp = (): boolean => {
  const w = window as any;
  return !!(w.externalApp || w.externalAppV2 || w.webkit?.messageHandlers?.externalBus) || /Home ?Assistant\//.test(navigator.userAgent);
};
/** "Glasshaus Dune (dark)" */
export function themeText(hass: Hass): string {
  const name = hass.themes?.theme || 'default';
  const shown = name === 'default' ? 'Home Assistant' : THEMES.some(([n]) => n === name) ? name : 'Another theme';
  return `${shown} (${hass.themes?.darkMode ? 'dark' : 'light'})`;
}
/** What the form will carry, in English like the issues */
export const reportFacts = (hass: Hass, browser: Browser = navigator, app = inApp()): ReportFacts =>
  ({ version: VERSION, 'ha-version': hass.config?.version || '', theme: themeText(hass), device: deviceText(browser, app) });
export const reportUrl = (facts: ReportFacts): string =>
  `${FORM}?${new URLSearchParams({ template: 'bug.yml', ...Object.fromEntries(Object.entries(facts).filter(([, v]) => v)) })}`;
