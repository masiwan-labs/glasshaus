import { since } from '../../details/history.ts';
import { GlassBase } from '../../core/base.ts';
import { html, type PropertyValues } from 'lit';
import { stopEvents } from '../../core/lit.ts';
import { defaultIcon, domainOf, icon, num, runAction, stateLabel } from '../../core/utils.ts';
import { pct, plural, t } from '../../core/i18n.ts';
/* ------------------------------------------------------------------ */
/* 11. Alerts banner                                                  */
/* ------------------------------------------------------------------ */
export const ALERT_BIN = {
  moisture: ['critical', 'Water leak detected', 'mdi:water-alert'], smoke: ['critical', 'Smoke detected', 'mdi:smoke-detector-alert'],
  gas: ['critical', 'Gas detected', 'mdi:gas-cylinder'], carbon_monoxide: ['critical', 'Carbon monoxide detected', 'mdi:molecule-co'],
  safety: ['critical', 'Safety problem', 'mdi:shield-alert'], problem: ['warning', 'Problem reported', 'mdi:alert-circle-outline'],
  tamper: ['warning', 'Tampering detected', 'mdi:shield-alert-outline'],
};
export const OPENING = new Set(['door', 'window', 'garage_door', 'opening']);
export const SEV = { critical: 0, warning: 1, info: 2 };

export class GlassAlertsCard extends GlassBase {
  declare _list: any;
  declare _open: any;
  declare _tick: any;
  static getStubConfig() { return { auto: true }; }
  constructor() { super(); this._open = false; }
  connectedCallback() { super.connectedCallback(); this._tick = setInterval(() => this.redraw(), 60e3); }
  disconnectedCallback() { super.disconnectedCallback(); clearInterval(this._tick); }
  needsRedraw(o, n) { return o.states !== n.states; }
  alerts() {
    const c = this._config; const h = this._hass; const out = [];
    const excl = new Set(c.exclude || []);
    const mins = c.open_minutes ?? 10; const batt = c.battery_threshold ?? 20;
    const name = (st) => st.attributes.friendly_name || st.entity_id;
    const age = (st) => (Date.now() - new Date(st.last_changed).getTime()) / 60e3;
    if (c.auto !== false) {
      Object.values(h.states).forEach((st) => {
        const id = st.entity_id; if (excl.has(id)) return;
        const d = domainOf(id); const dc = st.attributes.device_class;
        if (d === 'binary_sensor' && st.state === 'on' && id.startsWith('binary_sensor.idfm_')) {
          out.push({ id, sev: 'warning', icon: 'mdi:train-variant', title: t('{name}: traffic disrupted', { name: name(st) }), sub: st.attributes.description || since(st.last_changed) });
        } else if (d === 'binary_sensor' && st.state === 'on' && ALERT_BIN[dc]) {
          const [sev, msg, ic] = ALERT_BIN[dc];
          out.push({ id, sev, icon: ic, title: t(msg), sub: `${name(st)} · ${since(st.last_changed)}` });
        } else if (d === 'binary_sensor' && st.state === 'on' && OPENING.has(dc) && age(st) >= mins) {
          out.push({ id, sev: 'warning', icon: defaultIcon(st), title: t('{name} is open', { name: name(st) }), sub: t('for {n} min', { n: Math.round(age(st)) }) });
        } else if (d === 'lock' && (st.state === 'unlocked' || st.state === 'jammed') && (st.state === 'jammed' || age(st) >= mins)) {
          out.push({ id, sev: st.state === 'jammed' ? 'critical' : 'warning', icon: 'mdi:lock-open-variant', title: t(st.state === 'jammed' ? '{name} is jammed' : '{name} is unlocked', { name: name(st) }), sub: since(st.last_changed),
            action: st.state === 'unlocked' ? { label: t('Lock it'), svc: ['lock', 'lock'] } : null });
        } else if (d === 'cover' && dc === 'garage' && st.state === 'open' && age(st) >= mins) {
          out.push({ id, sev: 'warning', icon: 'mdi:garage-open', title: t('garage|{name} is open', { name: name(st) }), sub: t('for {n} min', { n: Math.round(age(st)) }), action: { label: t('Close'), svc: ['cover', 'close_cover'] } });
        } else if (d === 'sensor' && dc === 'battery' && c.batteries !== false && Number(st.state) < batt && st.attributes.unit_of_measurement === '%' && !(c.battery_exclude || []).includes(id)) {
          out.push({ id, sev: 'info', icon: 'mdi:battery-alert-variant-outline', title: `${t('Low battery')} · ${pct(num(st.state, 0))}`, sub: name(st) });
        }
      });
    }
    (c.alerts || []).forEach((r) => {
      const st = h.states[r.entity]; if (!st) return;
      let hit = r.state != null ? [].concat(r.state).map(String).includes(st.state) : true;
      if (r.above != null) hit = hit && Number(st.state) > r.above;
      if (r.below != null) hit = hit && Number(st.state) < r.below;
      if (r.for_minutes) hit = hit && age(st) >= r.for_minutes;
      if (r.condition_entity) {
        const cs = h.states[r.condition_entity];
        hit = hit && !!cs && (r.condition_state == null || [].concat(r.condition_state).map(String).includes(cs.state));
      }
      if (!hit) return;
      out.push({ id: r.entity, sev: r.severity || 'warning', icon: r.icon || defaultIcon(st), title: r.message || `${name(st)}${t(': ')}${stateLabel(h, st)}`,
        sub: r.secondary || since(st.last_changed), action: r.action ? { label: r.action.label || t('Act'), run: r.action } : null });
    });
    const seen = new Set();
    return out.filter((x) => (seen.has(x.id + x.title) ? false : seen.add(x.id + x.title))).sort((a, b) => SEV[a.sev] - SEV[b.sev]);
  }
  css() {
    return `.list{display:flex;flex-direction:column;gap:8px}
    .card.al{display:flex;align-items:center;gap:12px;padding:10px 10px 10px 12px;border-radius:calc(var(--_r) - 6px)}
    .card.al .tint{position:absolute;inset:0;pointer-events:none}
    .critical .tint{background:var(--_heat)}.warning .tint{background:var(--_warm)}.info .tint{background:var(--_cool)}
    .critical .ic{color:var(--_heatI)}.warning .ic{color:var(--_on)}.info .ic{color:var(--_coolI)}
    .critical .ic{animation:pulse 1.6s ease-in-out infinite}@keyframes pulse{50%{box-shadow:0 0 0 6px rgba(255,120,90,.18)}}
    .tx{flex:1;min-width:0;position:relative}.tt{font-size:14px;font-weight:700;line-height:1.25}.al .ic{position:relative}
    .act{position:relative;border:0;border-radius:999px;padding:10px 14px;min-height:40px;background:var(--_text);color:var(--gh-popup-background,var(--card-background-color,#0c1322));font:inherit;font-size:13px;font-weight:700;cursor:pointer}
    .more{align-self:center;background:var(--_chip);border:1px solid var(--_stroke);color:var(--_text);border-radius:999px;padding:8px 14px;font:inherit;font-size:12px;font-weight:700;cursor:pointer}
    .ok{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:999px;width:fit-content}.ok ha-icon{color:var(--_okI);--mdc-icon-size:18px}
    @media (prefers-reduced-motion:reduce){.critical .ic{animation:none}}`;
  }
  protected willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    this._list = this.alerts();
    /* With no alert (and no "All good"), the card disappears from the dashboard */
    this.style.display = this._list.length || this._config.show_empty ? '' : 'none';
  }
  template() {
    const list = this._list;
    if (!list.length) return this._config.show_empty ? html`<div class="card ok">${icon('mdi:check-circle-outline')}<span class="lbl">${this._config.empty_message || t('All is well at home')}</span></div>` : html``;
    const max = this._config.max ?? 3;
    const shown = this._open ? list : list.slice(0, max);
    const act = (x) => () => {
      if (x.action.svc) this._hass.callService(x.action.svc[0], x.action.svc[1], { entity_id: x.id });
      else runAction(this, this._hass, x.action.run, x.id);
    };
    return html`<div class="list">${shown.map((x) => html`<div class="card al ${x.sev} press" tabindex="0" role="button" ${this.press(x.id, { action: 'more-info' })}><div class="tint"></div>
        <div class="ic">${icon(x.icon)}</div><div class="tx"><div class="tt">${x.title}</div><div class="lbl m">${x.sub}</div></div>
        ${x.action ? html`<button class="act" ${stopEvents()} @click=${act(x)}>${x.action.label}</button>` : ''}</div>`)}
      ${list.length > max ? html`<button class="more" @click=${() => { this._open = !this._open; this.redraw(); }}>${this._open ? t('Show less') : plural(list.length - max, '+ {n} other', '+ {n} others')}</button>` : ''}</div>`;
  }
  getCardSize() { return 1; }
}

