import { since } from '../../details/historique.ts';
import { GlassBase } from '../../socle/base.ts';
import { defaultIcon, domainOf, esc, icon, num, runAction, stateLabel, stop } from '../../socle/outils.ts';
/* ------------------------------------------------------------------ */
/* 11. Bandeau d'alertes                                               */
/* ------------------------------------------------------------------ */
export const ALERT_BIN = {
  moisture: ['critical', "Fuite d'eau détectée", 'mdi:water-alert'], smoke: ['critical', 'Fumée détectée', 'mdi:smoke-detector-alert'],
  gas: ['critical', 'Gaz détecté', 'mdi:gas-cylinder'], carbon_monoxide: ['critical', 'Monoxyde de carbone détecté', 'mdi:molecule-co'],
  safety: ['critical', 'Problème de sécurité', 'mdi:shield-alert'], problem: ['warning', 'Problème signalé', 'mdi:alert-circle-outline'],
  tamper: ['warning', 'Sabotage détecté', 'mdi:shield-alert-outline'],
};
export const OPENING = new Set(['door', 'window', 'garage_door', 'opening']);
export const SEV = { critical: 0, warning: 1, info: 2 };

export class GlassAlertsCard extends GlassBase {
  declare _list: any;
  declare _open: any;
  declare _tick: any;
  static getStubConfig() { return { auto: true }; }
  constructor() { super(); this._open = false; }
  connectedCallback() { this._tick = setInterval(() => this._render(), 60e3); }
  disconnectedCallback() { clearInterval(this._tick); }
  shouldUpdate(o, n) { return o.states !== n.states; }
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
          out.push({ id, sev: 'warning', icon: 'mdi:train-variant', title: `${name(st)} : trafic perturbé`, sub: st.attributes.description || since(st.last_changed) });
        } else if (d === 'binary_sensor' && st.state === 'on' && ALERT_BIN[dc]) {
          const [sev, msg, ic] = ALERT_BIN[dc];
          out.push({ id, sev, icon: ic, title: msg, sub: `${name(st)} · ${since(st.last_changed)}` });
        } else if (d === 'binary_sensor' && st.state === 'on' && OPENING.has(dc) && age(st) >= mins) {
          out.push({ id, sev: 'warning', icon: defaultIcon(st), title: `${name(st)} ouverte`, sub: `depuis ${Math.round(age(st))} min` });
        } else if (d === 'lock' && (st.state === 'unlocked' || st.state === 'jammed') && (st.state === 'jammed' || age(st) >= mins)) {
          out.push({ id, sev: st.state === 'jammed' ? 'critical' : 'warning', icon: 'mdi:lock-open-variant', title: `${name(st)} ${st.state === 'jammed' ? 'bloquée' : 'déverrouillée'}`, sub: since(st.last_changed),
            action: st.state === 'unlocked' ? { label: 'Verrouiller', svc: ['lock', 'lock'] } : null });
        } else if (d === 'cover' && dc === 'garage' && st.state === 'open' && age(st) >= mins) {
          out.push({ id, sev: 'warning', icon: 'mdi:garage-open', title: `${name(st)} ouvert`, sub: `depuis ${Math.round(age(st))} min`, action: { label: 'Fermer', svc: ['cover', 'close_cover'] } });
        } else if (d === 'sensor' && dc === 'battery' && c.batteries !== false && Number(st.state) < batt && st.attributes.unit_of_measurement === '%' && !(c.battery_exclude || []).includes(id)) {
          out.push({ id, sev: 'info', icon: 'mdi:battery-alert-variant-outline', title: `Batterie faible · ${num(st.state, 0)} %`, sub: name(st) });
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
      out.push({ id: r.entity, sev: r.severity || 'warning', icon: r.icon || defaultIcon(st), title: r.message || `${name(st)} : ${stateLabel(h, st)}`,
        sub: r.secondary || since(st.last_changed), action: r.action ? { label: r.action.label || 'Agir', run: r.action } : null });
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
    .act{position:relative;border:0;border-radius:999px;padding:10px 14px;min-height:40px;background:var(--_text);color:var(--gc-popup-background,var(--card-background-color,#0c1322));font:inherit;font-size:13px;font-weight:700;cursor:pointer}
    .more{align-self:center;background:var(--_chip);border:1px solid var(--_stroke);color:var(--_text);border-radius:999px;padding:8px 14px;font:inherit;font-size:12px;font-weight:700;cursor:pointer}
    .ok{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:999px;width:fit-content}.ok ha-icon{color:var(--_okI);--mdc-icon-size:18px}
    @media (prefers-reduced-motion:reduce){.critical .ic{animation:none}}`;
  }
  template() {
    const list = this.alerts();
    this._list = list;
    this.style.display = list.length || this._config.show_empty ? '' : 'none';
    if (!list.length) return this._config.show_empty ? `<div class="card ok">${icon('mdi:check-circle-outline')}<span class="lbl">${esc(this._config.empty_message || 'Tout va bien à la maison')}</span></div>` : '';
    const max = this._config.max ?? 3;
    const shown = this._open ? list : list.slice(0, max);
    return `<div class="list">${shown.map((x, i) => `<div class="card al ${x.sev} press" data-i="${i}" tabindex="0" role="button"><div class="tint"></div>
        <div class="ic">${icon(x.icon)}</div><div class="tx"><div class="tt">${esc(x.title)}</div><div class="lbl m">${esc(x.sub)}</div></div>
        ${x.action ? `<button class="act" data-a="${i}">${esc(x.action.label)}</button>` : ''}</div>`).join('')}
      ${list.length > max ? `<button class="more">${this._open ? 'Réduire' : `+ ${list.length - max} autre${list.length - max > 1 ? 's' : ''}`}</button>` : ''}</div>`;
  }
  bind() {
    const R = this.shadowRoot;
    R.querySelectorAll<HTMLElement>('.al').forEach((el) => { const x = this._list[Number(el.dataset.i)]; this.press(el, x.id, { action: 'more-info' }); });
    R.querySelectorAll<HTMLElement>('.act').forEach((b) => {
      stop(b);
      b.addEventListener('click', () => {
        const x = this._list[Number(b.dataset.a)];
        if (x.action.svc) this._hass.callService(x.action.svc[0], x.action.svc[1], { entity_id: x.id });
        else runAction(this, this._hass, x.action.run, x.id);
      });
    });
    const more = R.querySelector<HTMLElement>('.more');
    if (more) more.addEventListener('click', () => { this._open = !this._open; this._render(); });
  }
  getCardSize() { return 1; }
}

