import { GlassBase } from '../../core/base.ts';
import { html } from 'lit';
import { press } from '../../core/lit.ts';
import { countMatching, defaultIcon, domainOf, icon, runAction, stateLabel } from '../../core/utils.ts';
import { t } from '../../core/i18n.ts';
/* ------------------------------------------------------------------ */
/* 1. Home header                                                      */
/* ------------------------------------------------------------------ */
export class GlassHeaderCard extends GlassBase {
  static getStubConfig() { return { title: t('My home') }; }
  watched() {
    return (this._config.badges || []).flatMap((b) => (b.entity ? [b.entity] : countMatching(this._hass, b).ids));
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
    .badge{display:flex;align-items:center;gap:6px;padding:8px 12px;border-radius:999px;background:var(--_chip);font-weight:700;font-size:14px}
    .badge ha-icon{--mdc-icon-size:18px}.badge.warn ha-icon{color:var(--_heatI)}.badge.ok ha-icon{color:var(--_okI)}`;
  }
  template() {
    const c = this._config;
    const badges = (c.badges || []).map((b, i) => {
      if (b.entity) {
        const st = this.st(b.entity);
        const warn = st && ['unlocked', 'open', 'on'].includes(st.state) && ['lock', 'binary_sensor', 'cover'].includes(domainOf(b.entity));
        return html`<div class="badge press ${warn ? 'warn' : ''}" data-i=${i} tabindex="0" role="button" ${this.press(b.entity, b.tap_action, b.hold_action, { action: 'more-info' })}>${icon(b.icon || defaultIcon(st))}${b.show_state === false ? '' : stateLabel(this._hass, st)}</div>`;
      }
      const { n } = countMatching(this._hass, b);
      if (!n && b.hide_if_zero !== false) return '';
      return html`<div class="badge press ${b.color || 'warn'}" data-i=${i} tabindex="0" role="button" ${this.press(b.entity, b.tap_action, b.hold_action, { action: 'more-info' })}>${icon(b.icon || 'mdi:alert-circle-outline')}${n}</div>`;
    });
    return html`<div class="card">
      <div class="ic press" id="home" tabindex="0" role="button" aria-label=${t('Home page')} ${press(() => runAction(this, this._hass, c.tap_action || { action: 'navigate', navigation_path: c.home_path || '/lovelace/0' }))}>${icon(c.icon || 'mdi:home')}</div>
      <div class="t"><div class="lbl m">${this.greeting()}</div><h1>${c.title || t('My home')}</h1></div>
      <div class="badges">${badges}</div></div>`;
  }
  getCardSize() { return 1; }
}

