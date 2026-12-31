import { GlassBase } from '../../core/base.ts';
import { html, type PropertyValues } from 'lit';
import { press } from '../../core/lit.ts';
import { countMatching, defaultIcon, domainOf, icon, runAction, stateIcon, stateLabel } from '../../core/utils.ts';
import { plural, t } from '../../core/i18n.ts';
import { addBanner, bannerCount, explainedByBanner, giveReasons, houseAlerts, inPill, onBanners, removeBanner, toldByBanner } from '../../core/alerts.ts';
import { beside, reasonsIn, summary, type Sentence, type Topic } from '../../core/summary.ts';
import type { HassEntity } from '../../types.ts';
import type { GlassAlertsCard } from '../alerts/alerts.ts';
import { FactsReader } from './facts.ts';
import { chipIds, chipParts, chipsCss, chipsRow, isButton } from '../chips/chips.ts';
/* ------------------------------------------------------------------ */
/* 1. Home header                                                      */
/* ------------------------------------------------------------------ */
/* Every state of the house can change the summary: it is worked out once a second at most */
const PAUSE = 1000;
const nameOf = (st: HassEntity): string => String(st.attributes.friendly_name || st.entity_id);
/* Time left to the forecast and the calendars to arrive, before saying that all is quiet */
const PATIENCE = 4000;

export class GlassHeaderCard extends GlassBase {
  declare _reader: FactsReader;
  declare _list: Sentence[];
  declare _more: boolean;
  /** The Alerts card drawn inside this one (show_alerts) */
  declare _alerts: GlassAlertsCard | undefined;
  /** The chip whose list is unfolded (chips_icons) */
  declare _unfolded: number | undefined;
  declare _alertsFor: unknown;
  declare _stops: (() => void)[];
  declare _computedAt: number;
  declare _later: ReturnType<typeof setTimeout> | undefined;
  declare _since: number;
  constructor() { super(); this._reader = new FactsReader(() => this.redraw()); this._list = []; this._more = false; this._stops = []; this._computedAt = 0; this._since = 0; }
  static getStubConfig() { return { title: t('My home') }; }
  shows() { return false; }
  watched() {
    return [...(this._config.badges || []).flatMap((b) => (b.entity ? [b.entity] : countMatching(this._hass, b).ids)), ...chipIds(this._hass, this._config.chips)];
  }
  /* ---- The summary of the day (src/core/summary.ts) ---- */
  connectedCallback() { super.connectedCallback(); this.followHouse(); }
  disconnectedCallback() {
    super.disconnectedCallback();
    this._stops.forEach((off) => off()); this._stops = [];
    clearTimeout(this._later); this._later = undefined;
  }
  setConfig(config) { super.setConfig(config); this._computedAt = 0; this._unfolded = undefined; this.setAlerts(); if (this.isConnected) this.followHouse(); }
  hassChanged() { this.setAlerts(); this.followHouse(); }
  /* The alerts, in the same glass: the Alerts card itself, with its options */
  setAlerts() {
    const c = this._config;
    if (!c?.show_alerts) { this._alerts = undefined; return; }
    if (!this._hass) return;
    if (!this._alerts) { this._alerts = document.createElement('glasshaus-alerts-card') as GlassAlertsCard; this._alerts.setAttribute('inside', ''); }
    if (this._alertsFor !== c) {
      this._alertsFor = c;
      this._alerts.setConfig(Object.fromEntries(Object.entries({ open_minutes: c.open_minutes, battery_threshold: c.battery_threshold, battery_exclude: c.battery_exclude, batteries: c.batteries, silent: c.silent, air: c.air, exclude: c.exclude, alerts: c.alerts }).filter(([, v]) => v !== undefined)));
    }
    this._alerts.hass = this._hass;
  }
  needsRedraw(o, n) {
    if (super.needsRedraw(o, n)) return true;
    if (!this._config?.summary || o.states === n.states) return false;
    const wait = this._computedAt + PAUSE - Date.now();
    if (wait <= 0) return true;
    this._later ??= setTimeout(() => { this._later = undefined; this.redraw(); }, wait);
    return false;
  }
  followHouse() {
    if (!this._config?.summary) { this._stops.forEach((off) => off()); this._stops = []; return; }
    if (!this._hass || !this.isConnected) return;
    this._reader.follow(this._hass, this._config.summary_calendars);
    if (this._stops.length) return;
    this._since = Date.now();
    addBanner(this);
    const tick = setInterval(() => { this._reader.follow(this._hass, this._config.summary_calendars); this.redraw(); }, 60e3);
    const patience = setTimeout(() => this.redraw(), PATIENCE);
    this._stops = [() => removeBanner(this), () => giveReasons(new Map()), () => clearInterval(tick), () => clearTimeout(patience), () => this._reader.stop(), onBanners(() => this.redraw())];
  }
  /** The live pill leaves out what is read here */
  tells(id: string): boolean { return this.shown().some((s) => s.id === id || !!s.about?.includes(id)); }
  shown(): Sentence[] { return this._more ? this._list : this._list.slice(0, this._config.summary_lines ?? 2); }
  protected willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    if (!this._config.summary) { this._list = []; return; }
    this._computedAt = Date.now();
    const all = summary(this._hass, this._reader.facts, { topics: this._config.summary_topics as Topic[] | undefined, told: (id) => toldByBanner(id, this), changed: () => this.redraw() });
    if (this._stops.length) giveReasons(reasonsIn(all));
    this._list = beside(all, { explained: explainedByBanner, pill: inPill, alert: () => (bannerCount() ?? houseAlerts(this._hass, { batteries: false, silent: false }).length) > 0 });
    if (this._list[0]?.tone === 'calm' && Date.now() - this._since < PATIENCE && !this._reader.facts.daily.length) this._list = [];
  }
  sentences() {
    if (!this._config.summary) return '';
    if (!this._list.length && Date.now() - this._since >= PATIENCE) return ''; // what matters is told by the alerts below
    const list = this.shown(), rest = this._list.length - list.length;
    const toggle = () => { this._more = !this._more; this.redraw(); };
    return html`<div class="sum" role="group" aria-label=${t('Summary of the day')}>${list.map((s) => {
      const inside = html`${icon(s.icon)}<span>${s.text}</span>`;
      return s.action ? html`<div class="s press ${s.tone}" data-rule=${s.rule} tabindex="0" role="button" ${press(() => runAction(this, this._hass, s.action))}>${inside}</div>` : html`<div class="s ${s.tone}" data-rule=${s.rule}>${inside}</div>`;
    })}${rest > 0 || (this._more && this._list.length > (this._config.summary_lines ?? 2)) ? html`<button class="s plus" type="button" aria-expanded=${String(this._more)} aria-label=${this._more ? t('Show less') : plural(rest, '+ {n} other', '+ {n} others')} @click=${toggle}>${this._more ? t('Show less') : `+${rest}`}</button>` : ''}</div>`;
  }
  /* ---- The chips as a line of icons: a tap unfolds what is behind one, in the card ---- */
  icons() {
    const chips = this._config.chips || [];
    return html`<div class="stats">${chips.map((c, i) => {
      if (isButton(c)) return html`<div class="st press" tabindex="0" role="button" aria-label=${c.name || t('Button')} title=${c.name || ''} ${this.press(undefined, c.tap_action, c.hold_action || { action: 'none' })}>${icon(c.icon || 'mdi:gesture-tap')}</div>`;
      const { name, value, short, ic, on, st, ids } = chipParts(this, c), open = this._unfolded === i;
      const label = `${name}${t(': ')}${value}`, inside = html`${stateIcon(st, ic)}<span>${short}</span>`;
      /* An action of its own, or a single device: opened at once */
      if (c.tap_action || c.entity || (c.temperature && ids.length === 1)) return html`<div class="st press ${on ? 'on' : ''}" tabindex="0" role="button" aria-label=${label} title=${label} ${this.press(ids[0], c.tap_action, c.hold_action, { action: 'more-info' })}>${inside}</div>`;
      return html`<button type="button" class="st ${on ? 'on' : ''} ${open ? 'open' : ''}" aria-expanded=${String(open)} aria-label=${label} title=${label} @click=${() => { this._unfolded = open ? undefined : i; this.redraw(); }}>${inside}</button>`;
    })}</div>${this.unfolded()}`;
  }
  unfolded() {
    const c = this._unfolded === undefined ? undefined : this._config.chips?.[this._unfolded];
    if (!c) return '';
    const { name, value, ids } = chipParts(this, c);
    const rows = ids.map((id) => this.st(id)).filter((st) => !!st).sort((a, b) => nameOf(a!).localeCompare(nameOf(b!)));
    return html`<div class="behind" role="group" aria-label=${name}><div class="what"><b>${name}</b><span class="m">${value}</span></div>
      ${rows.map((st) => html`<div class="row press" tabindex="0" role="button" ${this.press(st!.entity_id, { action: 'more-info' })}>${stateIcon(st!, defaultIcon(st!))}<span>${nameOf(st!)}</span><span class="m">${stateLabel(this._hass, st!)}</span></div>`)}</div>`;
  }
  greeting() {
    const h = new Date().getHours();
    const base = t(h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening');
    const name = this._config.name || (this._hass.user && this._hass.user.name);
    return this._config.subtitle || this._config.greeting || (name ? `${base}, ${name}` : base);
  }
  css() {
    return `.card{display:flex;align-items:center;gap:12px;padding:calc(12px * var(--ghs-pad, 1));border-radius:calc(var(--_r) - 2px)}
    .t{flex:1;min-width:0} h1{margin:0;font-size:20px;font-weight:700;line-height:1.2}
    .badges{display:flex;gap:6px}
    .badge{display:flex;align-items:center;gap:6px;padding:8px 12px;border-radius:999px;background:var(--_chip);box-shadow:var(--_ring);font-weight:700;font-size:14px}
    .badge ha-icon{--mdc-icon-size:18px}.badge.warn ha-icon{color:var(--_heatI)}.badge.ok ha-icon{color:var(--_okI)}
    /* Status chips: beside the title when there is room for all of them on one line, otherwise under it */
    ${this._config.chips?.length && !this._config.chips_icons ? `.line{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.line>.card{flex:1 1 300px;box-sizing:border-box}.line>.wrap{flex:1 1 auto;min-width:0;max-width:100%}${chipsCss()}` : ''}
    ${this._config.show_alerts || this._config.chips_icons ? `:host{container-type:inline-size}.card{flex-wrap:wrap}glasshaus-alerts-card{flex:1 0 100%;min-width:0}glasshaus-alerts-card:not([hidden])~.sum{border-top:0;margin-top:-6px;min-height:32px}
    .stats{flex:1 0 100%;box-sizing:border-box;display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 4px;border-top:1px solid var(--_line);padding-top:4px;margin-bottom:-6px}
    .st{display:flex;align-items:center;justify-content:center;gap:7px;min-width:44px;min-height:44px;padding:0 8px;border:0;border-radius:14px;background:none;color:var(--_text);font:inherit;font-size:13px;font-weight:700;cursor:pointer;-webkit-tap-highlight-color:transparent}
    .st ha-icon{--mdc-icon-size:19px;color:var(--_muted)}.st.on ha-icon{color:var(--_onI)}.st.open{background:var(--_chip);box-shadow:var(--_ring)}.st:focus-visible{outline:2px solid var(--_accent);outline-offset:-2px}
    .behind{flex:1 0 100%;box-sizing:border-box;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,280px),1fr));gap:0 20px;padding:4px 8px 2px;font-size:14px;font-weight:500;max-height:300px;overflow-y:auto;animation:unfold .25s both}
    .what{grid-column:1/-1;display:flex;gap:8px;align-items:baseline;padding:4px 0}.what .m{font-size:13px}
    .row{display:flex;align-items:center;gap:10px;min-height:40px;min-width:0;border-radius:10px}.row ha-icon{--mdc-icon-size:18px;color:var(--_muted);flex:none}.row span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.row .m{margin-left:auto;flex:none}
    @keyframes unfold{from{opacity:0;transform:translateY(-6px)}}@media (prefers-reduced-motion:reduce){.behind{animation:none}}:host(.noanim) .behind{animation:none}` : ''}
    ${this._config.summary ? `:host{container-type:inline-size}.card{flex-wrap:wrap}.line>.card{flex:1 0 100%}
    .sum{flex:1 0 100%;box-sizing:border-box;display:flex;flex-wrap:wrap;gap:0 20px;min-height:37px;margin-top:-2px;padding:4px 4px 0;border-top:1px solid var(--_line);font-size:14px;line-height:1.4;font-weight:500}
    .s{display:flex;align-items:center;gap:8px;min-height:32px;max-width:100%;border-radius:8px;animation:said .4s both}.s span{min-width:0;text-wrap:pretty}
    .s ha-icon{--mdc-icon-size:17px;flex:none;color:var(--_muted)}.now ha-icon{color:var(--_heatI)}.calm ha-icon{color:var(--_okI)}.danger ha-icon{color:var(--error-color,#e5484d)}
    .plus{border:0;background:none;color:var(--_muted);font:inherit;font-weight:700;font-size:13px;min-width:32px;padding:0 6px;cursor:pointer}
    /* Room for it: on the title's line */
    @container (min-width:900px){.card{flex-wrap:${this._config.show_alerts || this._config.chips_icons ? 'wrap' : 'nowrap'}}.card>.t{flex:0 0 auto}.sum{order:1;flex:1 1 0;min-width:0;min-height:32px;margin:0 6px 0 10px;padding:0 0 0 20px;border-top:0;border-left:1px solid var(--_line)}.badges{order:2}}
    @media (hover:hover){.s.press:hover span{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px}}
    @keyframes said{from{opacity:0}}@media (prefers-reduced-motion:reduce){.s{animation:none}}:host(.noanim) .s{animation:none}` : ''}
    ${this._config.show_alerts || this._config.chips_icons ? `@container (min-width:900px){.card>.t{flex:${this._config.summary ? '0 0 auto' : '1 1 0'}}.stats{order:2;flex:0 1 auto;border:0;padding:0;margin:0;gap:0 6px}.badges{order:3}glasshaus-alerts-card{order:4}.behind{order:5}glasshaus-alerts-card:not([hidden])~.sum{margin:0 6px 0 10px;min-width:240px}}` : ''}`;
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
      <div class="badges">${badges}</div>${this._alerts || ''}${this.sentences()}${c.chips_icons && c.chips?.length ? this.icons() : ''}</div>`;
    return c.chips?.length && !c.chips_icons ? html`<div class="line">${head}${chipsRow(this, c.chips)}</div>` : head;
  }
  getCardSize() { return 1; }
}

