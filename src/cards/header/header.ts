import { GlassBase } from '../../core/base.ts';
import { html } from 'lit';
import { press } from '../../core/lit.ts';
import { countMatching, domainOf, icon, runAction, stateIcon, stateLabel } from '../../core/utils.ts';
import { t } from '../../core/i18n.ts';
import { chipIds, chipsCss, chipsRow } from '../chips/chips.ts';
/* ------------------------------------------------------------------ */
/* 1. Home header                                                      */
/* ------------------------------------------------------------------ */
export class GlassHeaderCard extends GlassBase {
  static getStubConfig() { return { title: t('My home') }; }
  shows() { return false; }
  watched() {
    return [...(this._config.badges || []).flatMap((b) => (b.entity ? [b.entity] : countMatching(this._hass, b).ids)), ...chipIds(this._hass, this._config.chips)];
  }
  greeting() {
    const h = new Date().getHours();
    const base = t(h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening');
    const name = this._config.name || (this._hass.user && this._hass.user.name);
    return this._config.subtitle || this._config.greeting || (name ? `${base}, ${name}` : base);
  }
  css() {
    return `.card{display:flex;align-items:center;gap:12px;padding:12px;border-radius:calc(var(--_r) - 2px)}
    .t{flex:1;min-width:0} h1{margin:0;font-size:19px;font-weight:700;line-height:1.2}
    .badges{display:flex;gap:6px}
    .badge{display:flex;align-items:center;gap:6px;padding:8px 12px;border-radius:999px;background:var(--_chip);box-shadow:var(--_ring);font-weight:700;font-size:14px}
    .badge ha-icon{--mdc-icon-size:18px}.badge.warn ha-icon{color:var(--_heatI)}.badge.ok ha-icon{color:var(--_okI)}
    /* Status chips: beside the title when there is room for all of them on one line, otherwise under it */
    ${this._config.chips?.length ? `.line{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.line>.card{flex:1 1 300px;box-sizing:border-box}.line>.wrap{flex:1 1 auto;min-width:0;max-width:100%}${chipsCss()}` : ''}`;
  }
  template() {
    const c = this._config;
    const badges = (c.badges || []).map((b, i) => {
      if (b.entity) {
        const st = this.st(b.entity);
        const warn = st && ['unlocked', 'open', 'on'].includes(st.state) && ['lock', 'binary_sensor', 'cover'].includes(domainOf(b.entity));
        return html`<div class="badge press ${warn ? 'warn' : ''}" data-i=${i} tabindex="0" role="button" ${this.press(b.entity, b.tap_action, b.hold_action, { action: 'more-info' })}>${stateIcon(st, b.icon)}${b.show_state === false ? '' : stateLabel(this._hass, st)}</div>`;
      }
      const { n } = countMatching(this._hass, b);
      if (!n && b.hide_if_zero !== false) return '';
      return html`<div class="badge press ${b.color || 'warn'}" data-i=${i} tabindex="0" role="button" ${this.press(b.entity, b.tap_action, b.hold_action, { action: 'more-info' })}>${icon(b.icon || 'mdi:alert-circle-outline')}${n}</div>`;
    });
    const head = html`<div class="card">
      <div class="ic press" id="home" tabindex="0" role="button" aria-label=${t('Home page')} ${press(() => runAction(this, this._hass, c.tap_action || { action: 'navigate', navigation_path: c.home_path || '/lovelace/0' }))}>${icon(c.icon || 'mdi:home')}</div>
      <div class="t"><div class="lbl m">${this.greeting()}</div><h1>${c.title || t('My home')}</h1></div>
      <div class="badges">${badges}</div></div>`;
    return c.chips?.length ? html`<div class="line">${head}${chipsRow(this, c.chips)}</div>` : head;
  }
  getCardSize() { return 1; }
}

