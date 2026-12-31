import { GlassBase } from '../../core/base.ts';
import { ACTIONS, E, G, I, T, type EditorDef } from '../../core/editor.ts';
import { html } from 'lit';
import { defaultIcon, icon, isActive, stateLabel } from '../../core/utils.ts';
import { t } from '../../core/i18n.ts';
import type { CardConfig, Hass } from '../../types.ts';
/* ------------------------------------------------------------------ */
/* __NAME__ (__TAG__)                                                   */
/* ------------------------------------------------------------------ */
/* Created by `npm run new-card`. It's a starting point that already works:
 * an entity, its icon, its name and its state. Adapt it; the places to review are marked "TODO".
 * The card is a Lit component: the content is written with html`…` (text is escaped automatically).
 * Available helpers (src/core/): icon, stateLabel, defaultIcon, isActive, domainOf, num…
 * Texts are written in English inside t() and get their French version in src/core/i18n-fr.ts.
 * Shared styles: .card (glass), .ic (round icon, .on when on), .name, .lbl, .m (muted text), .press. */
export class __CLASS__ extends GlassBase {
  /* Configuration offered when the card is added from Home Assistant */
  static getStubConfig(hass?: Hass): CardConfig {
    const entity = hass && Object.keys(hass.states).find((id) => id.startsWith('__DOMAIN__.'));
    return { entity: entity || '__DOMAIN__.example' };
  }

  /* Visual editor: ha-form fields (E entity, T text, I icon, B yes/no, N number, G grid)
   * and labels for the fields that don't have one yet in src/core/editor.ts. */
  static get editor(): EditorDef {
    return {
      schema: [E('entity', '__DOMAIN__'), G([T('name'), I('icon')]), ACTIONS],
      labels: {},
    };
  }

  validate(c: CardConfig) { if (!c.entity) throw new Error(t('"{option}" is required', { option: 'entity' })); }

  /* Watched entities: the card redraws when one of them changes */
  watched() { return [this._config.entity]; }

  /* TODO: the card's own style. Colours: theme variables (--_on, --_muted…), never hard-coded. */
  css() {
    return `.card{padding:calc(14px * var(--ghs-pad, 1));display:flex;align-items:center;gap:12px}
    .t{min-width:0;flex:1}`;
  }

  /* TODO: the content, as a Lit html`…` template. Text coming from Home Assistant is escaped automatically.
   * Short press: turns on / off (or the "tap_action"). Long press: glass details panel. */
  template() {
    const c = this._config;
    const st = this.st(c.entity);
    if (!st) {
      return html`<div class="card"><div class="ic">${icon('mdi:help-circle-outline')}</div>
        <div class="t"><div class="lbl m">${t('Entity not found')}</div><div class="name">${c.entity}</div></div></div>`;
    }
    return html`<div class="card press" tabindex="0" role="button" ${this.press(c.entity, c.tap_action, c.hold_action)}>
      <div class="ic${isActive(st) ? ' on' : ''} ${this.anim(c.entity)}">${icon(c.icon || defaultIcon(st))}</div>
      <div class="t"><div class="lbl m">${stateLabel(this._hass, st)}</div>
      <div class="name">${c.name || st.attributes.friendly_name || c.entity}</div></div></div>`;
  }

  getCardSize() { return 1; }
}

