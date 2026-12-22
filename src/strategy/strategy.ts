import type { Hass } from '../types.ts';
import { html, LitElement, nothing } from 'lit';
import { loadHaForm } from '../core/editor.ts';
import { setLanguage, t } from '../core/i18n.ts';
import { fire } from '../core/utils.ts';
import { automaticDashboard, PAGES, type AutomaticOptions, type EnergyPrefs } from './automatic.ts';
/* ------------------------------------------------------------------ */
/* The automatic dashboard: Home Assistant's "strategy"                 */
/* ------------------------------------------------------------------ */
/* A dashboard whose whole configuration is
     strategy:
       type: custom:glasshaus
   Home Assistant asks this class for the views each time the dashboard opens, and again when an area, a device or an
   entity changes while it is open: a new device appears by itself, a removed one leaves. */

export interface StrategyConfig extends AutomaticOptions { type: string }

export class GlasshausDashboardStrategy extends HTMLElement {
  static registryDependencies = ['entities', 'devices', 'areas', 'floors'] as const;

  static async generate(config: StrategyConfig, hass: Hass) {
    setLanguage(hass);
    /* The energy page follows the house's energy dashboard, when there is one */
    const prefs = await hass.callWS<EnergyPrefs>({ type: 'energy/get_prefs' }).catch(() => ({}));
    return automaticDashboard(hass, config, location.pathname.split('/')[1] || 'lovelace', prefs || {});
  }
  static async getConfigElement() { await loadHaForm(); return document.createElement('glasshaus-strategy-editor'); }
}

const LABELS: Record<string, string> = { title: 'Title', pages: 'Pages', hidden_areas: 'Rooms to leave out', hidden_entities: 'Entities to leave out' };
const PAGE_LABELS = { rooms: 'Rooms', lights: 'Lights', climate: 'Climate', energy: 'Energy' };

/** Its options, in Home Assistant's dashboard editor */
export class GlasshausStrategyEditor extends LitElement {
  static properties = { hass: { attribute: false }, _config: { state: true } };
  declare hass: Hass | undefined;
  declare _config: StrategyConfig | undefined;
  protected createRenderRoot() { return this; }
  setConfig(config: StrategyConfig) { this._config = config; }
  private _changed(e: CustomEvent) {
    e.stopPropagation();
    const v = e.detail.value as StrategyConfig;
    const config = Object.fromEntries(Object.entries({ ...v, pages: v.pages?.length === PAGES.length ? undefined : v.pages })
      .filter(([k, x]) => x !== undefined && x !== '' && !(Array.isArray(x) && !x.length && k !== 'pages')));
    this._config = config as unknown as StrategyConfig;
    fire(this, 'config-changed', { config });
  }
  render() {
    if (!this._config || !this.hass) return nothing;
    setLanguage(this.hass);
    const schema = [
      { name: 'title', selector: { text: {} } },
      { name: 'pages', selector: { select: { multiple: true, mode: 'list', options: PAGES.map((value) => ({ value, label: t(PAGE_LABELS[value]) })) } } },
      { name: 'hidden_areas', selector: { area: { multiple: true } } },
      { name: 'hidden_entities', selector: { entity: { multiple: true } } },
    ];
    return html`<p style="margin:0 0 16px">${t('The dashboard is built from your rooms and devices each time it opens: a new device appears by itself.')}</p>
      <ha-form .hass=${this.hass} .schema=${schema} .data=${{ ...this._config, pages: this._config.pages || [...PAGES] }}
      .computeLabel=${(f: { name: string }) => t(LABELS[f.name])} @value-changed=${this._changed}></ha-form>`;
  }
}
declare global {
  interface HTMLElementTagNameMap { 'glasshaus-strategy-editor': GlasshausStrategyEditor }
}
if (!customElements.get('ll-strategy-dashboard-glasshaus')) customElements.define('ll-strategy-dashboard-glasshaus', GlasshausDashboardStrategy);
if (!customElements.get('glasshaus-strategy-editor')) customElements.define('glasshaus-strategy-editor', GlasshausStrategyEditor);
