import { since } from '../../details/history.ts';
import { GlassBase } from '../../core/base.ts';
import { html, type PropertyValues } from 'lit';
import { addBanner, ageOf, bannersChanged, houseAlerts, onBanners, reasonOf, removeBanner, SEV } from '../../core/alerts.ts';
import { press, stopEvents } from '../../core/lit.ts';
import { defaultIcon, icon, navigate, runAction, stateLabel } from '../../core/utils.ts';
import { plural, t } from '../../core/i18n.ts';
/* ------------------------------------------------------------------ */
/* 11. Alerts banner                                                  */
/* ------------------------------------------------------------------ */
export { ALERT_BIN, OPENING, SEV } from '../../core/alerts.ts';

export class GlassAlertsCard extends GlassBase {
  declare _list: any;
  declare _open: any;
  declare _tick: any;
  declare _off: (() => void) | undefined;
  declare _shown: string;
  static getStubConfig() { return { auto: true }; }
  /** Hidden, it stays on the page: it goes on watching for alerts (read by Home Assistant) */
  connectedWhileHidden = true;
  /** In the Header card (show_alerts), which draws the glass around it */
  get inside(): boolean { return this.hasAttribute('inside'); }
  declare _fold: boolean;
  /** Set by the Header card on a phone: several alerts share one line, unfolded by a tap; a single one keeps its button */
  set fold(v: boolean) { if (v !== this._fold) { this._fold = v; this.redraw(); } }
  get folded(): boolean { return !!this._fold && (this._list?.length ?? 0) > 1; }
  constructor() { super(); this._open = false; this._fold = false; }
  connectedCallback() { super.connectedCallback(); addBanner(this); this._off = onBanners(() => this.redraw()); this._tick = setInterval(() => this.redraw(), 60e3); }
  disconnectedCallback() { super.disconnectedCallback(); removeBanner(this); this._off?.(); clearInterval(this._tick); }
  /** This card looks after the alerts of this entity: all of them, or only its own rules (auto: false) */
  tells(id: string): boolean { return !!this._config && (this._config.auto !== false || !!this._list?.some((x) => x.id === id)); }
  /** On screen, found by the card itself: it says why it matters now, and the summary of the day doesn't.
      So does a rule of your own on the same pair, such as a window (id) and its heating (by) */
  explains(id: string, by?: string): boolean { return !this.hidden && (this.folded ? this._list : this.visible()).some((x) => x.id === id && (x.found || (!!by && x.by === by))); }
  count(): number { return this._list?.length ?? 0; }
  /** On one line, a single alert is shown as it is; several become a summary, unfolded by a tap */
  visible() {
    const list = this._list || [], c = this._config;
    return this._open ? list : list.slice(0, c?.one_line || this.folded ? (list.length > 1 ? 0 : 1) : c?.max ?? 3);
  }
  needsRedraw(o, n) { return o.states !== n.states; }
  alerts() {
    const c = this._config; const h = this._hass; const out = [];
    const name = (st) => st.attributes.friendly_name || st.entity_id;
    if (c.auto !== false) out.push(...houseAlerts(h, { exclude: c.exclude, open_minutes: c.open_minutes, batteries: c.batteries, silent: c.silent, air: c.air, battery_threshold: c.battery_threshold, battery_exclude: c.battery_exclude }).map((x) => {
      const why = reasonOf(x.id);
      return { ...x, found: true, why: !!why, sub: why ? `${why} · ${x.sub}` : x.sub };
    }));
    (c.alerts || []).forEach((r) => {
      const st = h.states[r.entity]; if (!st) return;
      let hit = r.state != null ? [].concat(r.state).map(String).includes(st.state) : true;
      if (r.above != null) hit = hit && Number(st.state) > r.above;
      if (r.below != null) hit = hit && Number(st.state) < r.below;
      if (r.for_minutes) hit = hit && ageOf(st) >= r.for_minutes;
      if (r.condition_entity) {
        const cs = h.states[r.condition_entity];
        hit = hit && !!cs && (r.condition_state == null || [].concat(r.condition_state).map(String).includes(cs.state));
      }
      if (!hit) return;
      out.push({ id: r.entity, by: r.condition_entity, sev: r.severity || 'warning', icon: r.icon || defaultIcon(st), title: r.message || `${name(st)}${t(': ')}${stateLabel(h, st)}`,
        sub: r.secondary || since(st.last_changed), action: r.action ? { label: r.action.label || t('Act'), run: r.action } : null });
    });
    const seen = new Set();
    return out.filter((x) => (seen.has(x.id + x.title) ? false : seen.add(x.id + x.title))).sort((a, b) => SEV[a.sev] - SEV[b.sev] || Number(!!b.why) - Number(!!a.why));
  }
  css() {
    return `${this.inside ? `:host{container-type:inline-size}.card:is(.al,.pack){background:none;border:0!important;backdrop-filter:none;-webkit-backdrop-filter:none;border-radius:22px!important;box-shadow:var(--_ring)}.more{justify-self:center}
    .al .ic{width:auto;height:auto;background:none;box-shadow:none;margin:0 2px 0 4px;animation:none}.al .act{min-height:38px;padding:8px 14px;background:var(--_chip);box-shadow:var(--_ring);color:var(--_text)}
    @container (min-width:900px){.list{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(380px,1fr))}}` : ''}.list{display:flex;flex-direction:column;gap:8px}
    .al{display:flex;align-items:center;gap:12px;padding:calc(10px * var(--ghs-pad, 1)) 10px calc(10px * var(--ghs-pad, 1)) 12px;}.card:is(.al,.pack){border-radius:calc(var(--_r) - 6px)}
    .card .tint{position:absolute;inset:0;pointer-events:none}
    .critical .tint{background:var(--_heat)}.warning .tint{background:var(--_warm)}.info .tint{background:var(--_cool)}
    .critical .ic{color:var(--_heatI)}.warning .ic{color:var(--_onI)}.info .ic{color:var(--_coolI)}
    .al.critical .ic{animation:pulse 1.6s ease-in-out infinite}@keyframes pulse{50%{box-shadow:0 0 0 6px rgba(255,120,90,.18)}}
    .tx{flex:1;min-width:0;position:relative}.tt{font-size:14px;font-weight:700;line-height:1.25}.al .ic{position:relative}
    .act{position:relative;border:0;border-radius:999px;padding:10px 14px;min-height:40px;background:var(--_text);color:var(--gh-popup-background,var(--card-background-color,#0c1322));font:inherit;font-size:13px;font-weight:700;cursor:pointer}
    .more{align-self:center;background:var(--_chip);border:1px solid var(--_line);color:var(--_text);border-radius:999px;padding:8px 14px;font:inherit;font-size:12px;font-weight:700;cursor:pointer}
    .ok{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:999px;width:fit-content}.ok ha-icon{color:var(--_okI);--mdc-icon-size:18px}
    /* One line: lower rows. Several alerts are one panel: its heading unfolds them inside, as rows without a glass of their own */
    .card.pack{display:block;padding:0;overflow:hidden}
    .one .al{padding:7px 8px 7px 10px;gap:10px}.one .al .ic{width:36px;height:36px}.one .al .ic ha-icon{--mdc-icon-size:19px}
    .one .tt,.one .al .lbl{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.one .act{padding:6px 12px;min-height:36px}
    .pack .al{position:relative}.pack .al:not(.sum){margin:0 12px;padding-inline:0;border-top:1px solid var(--_line)}.pack .sum{min-height:48px;padding-inline:12px 8px;box-sizing:border-box}
    .fold .al:not(.sum) :is(.tt,.lbl){white-space:normal}
    .fold .al .ic{width:auto;height:auto}
    .chev{position:relative;flex:none;margin-right:6px;--mdc-icon-size:22px;transition:transform .25s}.open .chev{transform:rotate(180deg)}
    @media (prefers-reduced-motion:reduce){.al.critical .ic{animation:none}.chev{transition:none}}`;
  }
  protected willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    this._list = this.alerts();
    /* The summary of the day says the rest */
    const shown = `${this._list.length} ${this.visible().map((x) => x.id).join()}`;
    if (shown !== this._shown) { this._shown = shown; bannersChanged(); }
    /* With no alert (and no "All good"), the card disappears from the dashboard */
    const hidden = !this._list.length && !this._config.show_empty;
    this.style.display = hidden ? 'none' : '';
    /* Home Assistant then gives its place back too, instead of leaving an empty slot */
    if (hidden !== this.hidden) { this.hidden = hidden; if (!this.inside) this.dispatchEvent(new CustomEvent('card-visibility-changed', { detail: { value: !hidden }, bubbles: true, composed: true })); }
  }
  template() {
    const list = this._list;
    if (!list.length) return this._config.show_empty ? html`<div class="card ok">${icon('mdi:check-circle-outline')}<span class="lbl">${this._config.empty_message || t('All is well at home')}</span></div>` : html``;
    const one = !!this._config.one_line || this.folded;
    const max = this._config.max ?? 3, shown = this.visible();
    const toggle = () => { this._open = !this._open; this.redraw(); };
    const act = (x) => () => {
      if (x.action.svc) this._hass.callService(x.action.svc[0], x.action.svc[1], { entity_id: x.id });
      else runAction(this, this._hass, x.action.run, x.id);
    };
    const row = (x, glass: boolean) => html`<div class="${glass ? 'card ' : ''}al ${x.sev} press" tabindex="0" role="button" ${x.checkup && this._hass.panels?.glasshaus ? press(() => navigate('/glasshaus?tab=checkup')) : this.press(x.id, { action: 'more-info' })}>${glass ? html`<div class="tint"></div>` : ''}
        <div class="ic">${icon(x.icon)}</div><div class="tx"><div class="tt">${x.title}</div><div class="lbl m">${x.sub}</div></div>
        ${x.action ? html`<button class="act" ${stopEvents()} @click=${act(x)}>${x.action.label}</button>` : ''}</div>`;
    const look = `list${this._config.one_line ? ' one' : this.folded ? ' one fold' : ''}`;
    if (one && list.length > 1) return html`<div class=${look}><div class="card pack ${list[0].sev}"><div class="tint"></div>${this.summary(list, toggle)}${shown.map((x) => row(x, false))}</div></div>`;
    return html`<div class=${look}>${shown.map((x) => row(x, true))}
      ${!one && list.length > max ? html`<button class="more" @click=${toggle}>${this._open ? t('Show less') : plural(list.length - max, '+ {n} other', '+ {n} others')}</button>` : ''}</div>`;
  }
  /* A critical alert keeps its own words: a leak must not hide behind "3 alerts". Unfolded, the heading only counts: the rows say the rest */
  summary(list, toggle: () => void) {
    const [first, ...others] = list;
    const critical = first.sev === 'critical' && !this._open;
    const title = critical ? first.title : plural(list.length, '{n} alert', '{n} alerts');
    const sub = critical ? `${first.sub} · ${plural(others.length, '+ {n} other', '+ {n} others')}` : list.map((x) => x.title).join(' · ');
    return html`<div class="al sum ${first.sev} press${this._open ? ' open' : ''}" tabindex="0" role="button" aria-expanded=${String(!!this._open)} ${press(toggle, toggle)}>
      <div class="ic">${icon(critical ? first.icon : 'mdi:bell-outline')}</div><div class="tx"><div class="tt">${title}</div>${this._open ? '' : html`<div class="lbl m">${sub}</div>`}</div>${icon('mdi:chevron-down', 'chev')}</div>`;
  }
  getCardSize() { return 1; }
}

