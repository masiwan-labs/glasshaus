import { GlassBase } from '../../core/base.ts';
import { html } from 'lit';
import { press } from '../../core/lit.ts';
import { runAction } from '../../core/utils.ts';
import { locale, plural, t } from '../../core/i18n.ts';
/* ------------------------------------------------------------------ */
/* 12. Transit (next Île-de-France Mobilités departures)               */
/* ------------------------------------------------------------------ */
/* Line colours (Paris-region network line charter). Tram and bus: `color` option. */
export const LINE_COLORS = {
  metro: { 1: '#FFCD00', 2: '#003CA6', 3: '#837902', '3bis': '#6EC4E8', 4: '#CF009E', 5: '#FF7E2E', 6: '#6ECA97', 7: '#FA9ABA', '7bis': '#6ECA97',
    8: '#E19BDF', 9: '#B6BD00', 10: '#C9910D', 11: '#704B1C', 12: '#007852', 13: '#6EC4E8', 14: '#62259D', 15: '#B90845', 16: '#F3A4BA', 17: '#D5C900', 18: '#00A88F' },
  rer: { A: '#E2231A', B: '#5291CE', C: '#FFCE00', D: '#00814F', E: '#C04191' },
  transilien: { H: '#8D5E2A', J: '#D5C900', K: '#9F9825', L: '#CEADD2', N: '#00A88F', P: '#F28E42', R: '#F49FB3', U: '#D60058' },
};
export const MODE_NAMES = { metro: 'Metro', rer: 'RER', transilien: 'Train', tram: 'Tram', bus: 'Bus' };
const modeText = (mode: string): string => (MODE_NAMES[mode] ? t(MODE_NAMES[mode]) : '');
export const modeOf = (cfg) => {
  if (cfg.mode) return String(cfg.mode).toLowerCase().replace('é', 'e');
  const l = String(cfg.line ?? '').trim();
  if (/^[A-E]$/i.test(l)) return 'rer';
  if (/^[HJKLNPRUV]$/i.test(l)) return 'transilien';
  if (/^T\d/i.test(l)) return 'tram';
  if (/^\d{1,2}(bis)?$/i.test(l) && parseInt(l, 10) <= 18) return 'metro';
  return 'bus';
};
export const lineColor = (cfg, mode) => cfg.color || (LINE_COLORS[mode] && LINE_COLORS[mode][String(cfg.line ?? '').toUpperCase().replace('BIS', 'bis')]) || null;
export const inkFor = (hex) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) return '#fff';
  const n = parseInt(m[1], 16);
  const lightEnt = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lightEnt > 0.62 ? '#1a1a1a' : '#fff';
};
export const normStatus = (s) => String(s || '').replace(/^TransportStatus\./i, '').toLowerCase();
export const hhmm = (t) => new Date(t).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });

export class GlassTransportCard extends GlassBase {
  declare _fresh: any;
  declare _open: any;
  declare _prev: any;
  declare _tick: any;
  static getStubConfig(hass) {
    const ids = Object.keys(hass.states);
    const entity = ids.find((id) => /^sensor\.idfm_.*_0$/.test(id)) || ids.find((id) => id.startsWith('sensor.idfm_')) || 'sensor.idfm_gare_de_lyon_saint_denis_pleyel_0';
    return { line: '14', entity };
  }
  validate(c) {
    const lines = c.lines || [c];
    if (!Array.isArray(lines) || !lines.length) throw new Error(t('"{option}" must be a list', { option: 'lines' }));
    lines.forEach((l, i) => { if (!l.entity && !l.entities) throw new Error(t('Line {n}: "entity" (IDFM sensor) is required', { n: i + 1 })); });
  }
  constructor() { super(); this._open = new Set(); this._prev = {}; }
  connectedCallback() { super.connectedCallback(); clearInterval(this._tick); this._tick = setInterval(() => this.redraw(), 15e3); }
  disconnectedCallback() { super.disconnectedCallback(); clearInterval(this._tick); }
  lines() { const c = this._config; return c.lines || [c]; }
  /* A line's sensors: the given list, or sensor.xxx_0 followed by its siblings _1, _2… created by the integration */
  sensors(l) {
    if (l.entities) return [].concat(l.entities);
    const m = /^(.*_)(\d+)$/.exec(l.entity);
    if (!m || !this._hass) return [l.entity];
    const out = [];
    for (let i = Number(m[2]); i < Number(m[2]) + 10; i++) { if (this._hass.states[`${m[1]}${i}`]) out.push(`${m[1]}${i}`); else if (out.length) break; }
    return out.length ? out : [l.entity];
  }
  watched() { return [].concat(...this.lines().map((l) => [...this.sensors(l), l.traffic])).filter(Boolean); }
  /* Filter by destination: "destinations" keeps only those, "exclude_destinations" hides them.
     Part of a name is enough, ignoring case and accents ("montigny" matches "Montigny-Beauchamp"). */
  kept(l, dest) {
    const norm = (x) => String(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const list = (x) => [].concat(x || []).map(norm).filter(Boolean);
    const d = norm(dest);
    const keep = list(l.destinations), hide = list(l.exclude_destinations);
    if (keep.length && !keep.some((x) => d.includes(x))) return false;
    return !hide.some((x) => d.includes(x));
  }
  departures(l) {
    const now = Date.now();
    const out = [];
    this.sensors(l).forEach((id) => {
      const st = this.st(id);
      if (!st) return;
      const a = st.attributes;
      if (Array.isArray(a.MonitoredStopVisit)) {
        /* REST sensor plugged straight into the PRIM API (SIRI Lite format) */
        a.MonitoredStopVisit.forEach((v) => {
          const j = v.MonitoredVehicleJourney || {}; const call = j.MonitoredCall || {};
          if (l.line_ref && !String((j.LineRef || {}).value || '').includes(l.line_ref)) return;
          const val = (x) => (Array.isArray(x) ? x[0] && x[0].value : x && x.value) || '';
          const dest = val(j.DestinationName) || val(call.DestinationDisplay);
          if (!this.kept(l, dest)) return;
          const t = Date.parse(call.ExpectedDepartureTime || call.ExpectedArrivalTime || call.AimedDepartureTime || call.AimedArrivalTime);
          if (!Number.isFinite(t)) return;
          out.push({ t, dest, status: normStatus(call.DepartureStatus || call.ArrivalStatus), atStop: !!call.VehicleAtStop,
            platform: val(call.ArrivalPlatformName) || (call.ArrivalPlatformName || {}).value || '', mission: val(j.JourneyNote) });
        });
        return;
      }
      /* Timestamp sensor from the "Île-de-France Mobilités" integration (one sensor per departure) */
      const t = Date.parse(st.state);
      if (!Number.isFinite(t)) return;
      const dest = a.destination || a.direction || '';
      if (!this.kept(l, dest)) return;
      out.push({ t, dest, status: normStatus(a.status), atStop: a.at_stop === true, platform: a.platform || '', mission: a.details || '' });
    });
    return out.filter((d) => d.t > now - 45e3).sort((x, y) => x.t - y.t);
  }
  css() {
    return `.card{padding:14px 14px 4px}
    .hd{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;padding:0 2px 6px;position:relative}
    .hd .clock{font-size:12px;font-weight:600;font-variant-numeric:tabular-nums}
    .row{display:grid;grid-template-columns:42px minmax(0,1fr) auto;align-items:center;gap:12px;padding:11px 2px;position:relative}
    .row+.row,.row+.more+.row{border-top:1px solid var(--_line)}
    .bd{justify-self:center;min-width:34px;height:34px;padding:0 6px;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:800;letter-spacing:-.3px;
      background:var(--_l,var(--_chip));color:var(--_lt,var(--_text));box-shadow:var(--_ring),inset 0 1px 0 rgba(255,255,255,.25)}
    .bd.metro{border-radius:50%}.bd.rer,.bd.transilien{border-radius:10px}.bd.tram{border-radius:8px;height:28px}.bd.bus{border-radius:7px;height:28px;min-width:42px}
    .bd small{font-size:9px;margin-left:1px;align-self:flex-start;margin-top:7px}
    .tx{min-width:0}.dir{font-size:15px;font-weight:700;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .sub{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .tag{font-weight:700;color:var(--_heatI)}.go{font-weight:700;color:var(--_okI)}
    .dot{display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--_heatI);margin:0 6px 1px 0;vertical-align:middle}
    .when{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
    .min{font-size:24px;font-weight:800;line-height:1.05;letter-spacing:-.5px;display:inline-flex;align-items:baseline;gap:3px}
    .min span{font-size:12px;font-weight:700;letter-spacing:0;color:var(--_muted)}
    .min.late{color:var(--_heatI)}.min.soon{font-size:15px;align-items:center;gap:7px;letter-spacing:0;line-height:24px}
    .min.soon i{width:7px;height:7px;border-radius:50%;background:var(--_accent);animation:gh-near 2.4s ease-in-out infinite}
    .min.tk{animation:gh-tick .5s cubic-bezier(.2,.8,.2,1)}
    .nx{font-size:12px;font-weight:600;color:var(--_muted);margin-top:1px}
    .row.off{opacity:.55}
    .more{padding:0 2px 12px 58px;display:flex;flex-direction:column;gap:7px;animation:gh-open .35s cubic-bezier(.2,.8,.2,1)}
    .more.still{animation:none}
    .dep{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:8px;font-size:13px;align-items:baseline}
    .dep b{font-variant-numeric:tabular-nums}.dep .m{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .dep.x{opacity:.5}.dep.x b,.dep.x .d{text-decoration:line-through}
    .msg{position:relative;font-size:13px;line-height:1.4;padding:10px 12px;border-radius:14px;overflow:hidden}
    .msg::before{content:'';position:absolute;inset:0;background:var(--_warm);z-index:-1}.msg{isolation:isolate}
    .empty{padding:16px 2px 18px}
    @keyframes gh-near{50%{opacity:.35;transform:scale(.8)}}
    @keyframes gh-tick{from{transform:translateY(-5px);opacity:0}}
    @keyframes gh-open{from{opacity:0;transform:translateY(-4px)}}`;
  }
  template() {
    const c = this._config;
    const now = Date.now();
    const walk = Number(c.walk_minutes) || 0;
    const count = Math.max(1, c.count || 3);
    const rows = this.lines().map((l, i) => {
      const mode = modeOf(l);
      const col = lineColor(l, mode);
      const lineLabel = String(l.line ?? modeText(mode));
      const bis = /bis$/i.exec(lineLabel);
      const lineTxt = bis ? html`${lineLabel.slice(0, bis.index)}<small>bis</small>` : lineLabel;
      const badge = html`<div class="bd ${mode}" style=${col ? `--_l:${col};--_lt:${inkFor(col)}` : ''} aria-label=${`${modeText(mode)} ${l.line ?? ''}`}>${lineTxt}</div>`;
      const all = this.departures(l);
      const live = all.filter((d) => d.status !== 'cancelled');
      const reach = walk ? live.filter((d) => d.t - now >= walk * 60e3 - 30e3) : live;
      const first = reach[0];
      const traffic = this.st(l.traffic);
      const disrupted = traffic && traffic.state === 'on';
      const dir = l.direction || (first && first.dest) || (all[0] && all[0].dest) || l.name || t('Next departures');
      let sub: unknown = l.stop || (first && first.platform ? t('Platform {p}', { p: first.platform }) : modeText(mode));
      if (first && walk) {
        const leave = Math.floor((first.t - now) / 60e3) - walk;
        sub = leave <= 0 ? html`<span class="go">${t('Leave now')}</span>` : leave <= 3 ? html`<span class="go">${t('Leave in {n} min', { n: leave })}</span>` : t('Leave in {n} min', { n: leave });
      }
      if (first && first.status === 'delayed') sub = html`<span class="tag">${t('Delayed')}</span>${l.stop ? ` · ${l.stop}` : ''}`;
      if (all.length > live.length && !(first && first.status === 'delayed')) sub = html`<span class="tag">${plural(all.length - live.length, '{n} cancelled', 'many|{n} cancelled')}</span> · ${sub}`;
      if (disrupted) sub = html`<span class="dot"></span><span class="tag">${t('Traffic disrupted')}</span>`;
      let when = html`<div class="min m" style="font-size:14px;font-weight:600">—</div>`;
      if (first) {
        const mins = Math.max(0, Math.floor((first.t - now) / 60e3));
        const key = `${i}:${first.t}:${mins}`;
        const tk = this._prev[i] && this._prev[i] !== key ? ' tk' : '';
        this._prev[i] = key;
        const late = first.status === 'delayed' ? ' late' : '';
        const big = first.atStop ? html`<div class="min soon${tk}"><i></i>${t('At platform')}</div>`
          : mins < 1 ? html`<div class="min soon${tk}"><i></i>${t('Approaching')}</div>`
            : mins > 59 ? html`<div class="min${late}${tk}">${hhmm(first.t)}</div>`
              : html`<div class="min${late}${tk}">${mins}<span>min</span></div>`;
        const next = reach.slice(1, count).map((d) => { const m = Math.floor((d.t - now) / 60e3); return m > 59 ? hhmm(d.t) : m; });
        when = html`${big}${next.length ? html`<div class="nx">${t('then')} ${next.join(' · ')}${typeof next[next.length - 1] === 'number' ? ' min' : ''}</div>` : ''}`;
      }
      const open = this._open.has(i);
      const shortPress = () => {
        if (l.tap_action) { runAction(this, this._hass, l.tap_action, this.sensors(l)[0]); return; }
        if (this._open.has(i)) this._open.delete(i); else { this._open.add(i); this._fresh = i; }
        this.redraw();
      };
      const longPress = () => runAction(this, this._hass, l.hold_action || { action: 'more-info' }, l.traffic && this.st(l.traffic) && this.st(l.traffic).state === 'on' ? l.traffic : this.sensors(l)[0]);
      const row = html`<div class="row press${first ? '' : ' off'}" tabindex="0" role="button" aria-expanded=${String(open)} ${press(shortPress, longPress)}>${badge}
        <div class="tx"><div class="dir">${dir}</div><div class="lbl m sub">${sub || ' '}</div></div><div class="when">${when}</div></div>`;
      if (!open) return row;
      const deps = all.slice(0, Math.max(count + 2, 5)).map((d) => {
        const late = walk && d.t - now < walk * 60e3 - 30e3;
        const extra = [d.mission, d.platform && t('platform {p}', { p: d.platform }), d.status === 'delayed' && t('delayed'), d.status === 'cancelled' && t('cancelled'), late && t('too late')].filter(Boolean).join(' · ');
        return html`<div class="dep${d.status === 'cancelled' || late ? ' x' : ''}"><b>${hhmm(d.t)}</b><span class="d m">${d.dest}</span><span class="lbl m">${extra}</span></div>`;
      });
      const msg = disrupted ? html`<div class="msg">${traffic.attributes.description || traffic.attributes.message || t('Traffic disrupted on the line.')}</div>` : '';
      return html`${row}<div class="more${this._fresh === i ? '' : ' still'}">${msg}${deps.length ? deps : html`<div class="lbl m">${t('No departure planned for now.')}</div>`}</div>`;
    });
    this._fresh = null;
    const title = c.title ?? (this.lines().length === 1 && this.lines()[0].stop) ?? t('Transport');
    return html`<div class="card"><div class="hd"><div><div class="lbl m">${t('Next departures')}</div><div class="name">${title || t('Transport')}</div></div>
      <div class="clock m">${hhmm(now)}</div></div>${rows}</div>`;
  }
  getCardSize() { return 1 + this.lines().length * 1.5; }
}
