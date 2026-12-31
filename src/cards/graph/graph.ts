import { GlassBase } from '../../core/base.ts';
import { html, nothing, svg, type TemplateResult } from 'lit';
import { kindOf, LEVEL_NAMES, stepsOf } from '../../core/air.ts';
import { clockText, icon, stateIcon, stateLabel } from '../../core/utils.ts';
import { hourText, locale, pct, t } from '../../core/i18n.ts';
import type { CardConfig, HassEntity } from '../../types.ts';
import { happenings, sourcesFor, telling, type Happening } from './events.ts';
import { ENOUGH, pastHours, unusual, usualDay, type Usual } from './usual.ts';
import { averages, counted, heightAt, isCounter, path, placed, readings, type Dot } from './curve.ts';
/* ------------------------------------------------------------------ */
/* 8. Graph / energy                                                   */
/* ------------------------------------------------------------------ */
/* What is used up is counted, in bars; what goes up and down is followed, on a curve */
const CURVES = new Set(['temperature', 'humidity', 'moisture', 'carbon_dioxide', 'co2', 'carbon_monoxide', 'pm25', 'pm10', 'pm1', 'aqi', 'volatile_organic_compounds',
  'volatile_organic_compounds_parts', 'nitrogen_dioxide', 'ozone', 'radon', 'pressure', 'atmospheric_pressure', 'illuminance', 'battery', 'voltage', 'signal_strength', 'sound_pressure', 'wind_speed', 'ph']);
export type GraphStyle = 'line' | 'levels' | 'compare' | 'events' | 'usual' | 'bars';
const STYLES: GraphStyle[] = ['line', 'levels', 'compare', 'events', 'usual', 'bars'];
const TOP = 6; // of the 100 units of the drawing: room for the line at its highest
const LEVELS = ['var(--_okI)', 'var(--_onI)', 'var(--_heatI)'];

/** What was read: the period, its averages, its lowest and highest readings, and the day before when the two are compared */
interface Data { style: GraphStyle; from: number; to: number; values: number[]; range: [number, number] | null; now?: number; before?: number[];
  /** What happened when the curve moved */ events?: (Happening & { x: number })[]; /** A usual day; a number: only that many days are known */ usual?: Usual | number }

/** What the drawing depends on: another answer is needed only when this changes */
const asks = (c: CardConfig): string => [c.entity, c.hours, c.bars, c.graph_style, c.events].join();

export class GlassGraphCard extends GlassBase {
  declare _data: Data | null;
  declare _fetched: number;
  /** Where the bead is, 0 to 100; null: on the latest value */
  declare _at: number | null;
  declare _down: { x: number; y: number } | null;
  declare _leave: ReturnType<typeof setTimeout> | undefined;
  static getStubConfig() { return { entity: 'sensor.power', name: t('Energy') }; }
  validate(c) { if (!c.entity) throw new Error(t('"{option}" is required', { option: 'entity' })); }
  constructor() { super(); this._data = null; this._at = null; this._down = null; this._fetched = 0; }
  setConfig(config: CardConfig) {
    const changed = this._config && asks(this._config) !== asks(config);
    super.setConfig(config);
    if (changed) { this._data = null; this._fetch(); }
  }
  disconnectedCallback() { super.disconnectedCallback(); clearTimeout(this._leave); this._at = null; }
  watched() { return [this._config.entity, this._config.secondary_entity].filter(Boolean); }
  hassChanged(old) {
    if (!old || !this._fetched || Date.now() - this._fetched > 5 * 60 * 1000) this._fetch();
  }
  /** The drawing asked for, otherwise the one that suits what the sensor measures */
  drawing(st: HassEntity | undefined): GraphStyle {
    const asked = this._config.graph_style;
    if (STYLES.includes(asked)) return asked;
    const air = kindOf(st);
    return air && air !== 'humidity' ? 'levels' : CURVES.has(st?.attributes.device_class) ? 'line' : 'bars';
  }
  async _fetch() {
    if (!this._hass?.callWS || !this._config) return;
    this._fetched = Date.now();
    const c = this._config, st = this.st(c.entity), style = this.drawing(st), hours = c.hours || 24, now = Date.now();
    const n = c.bars || (style === 'bars' || style === 'usual' ? 24 : Math.min(96, Math.max(24, Math.round(hours * 2))));
    try {
      let data: Data;
      if (style === 'compare' || style === 'usual') {
        const midnight = (days: number) => { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + days); return +d; };
        const [yesterday, today, tomorrow] = [-1, 0, 1].map(midnight);
        const all = await readings(this._hass, c.entity, yesterday, now), meter = isCounter(st);
        /* The value at midnight is the last one read before it */
        const last = all.filter((p) => p.t < today).pop();
        const day = [...(last ? [{ ...last, t: today }] : []), ...all.filter((p) => p.t >= today)];
        const [a, b] = meter ? [counted(all, today), counted(all.filter((p) => p.t < today), yesterday)] : [day, all.filter((p) => p.t < today)];
        data = { style, from: today, to: tomorrow, values: averages(a, today, tomorrow, style === 'usual' ? 24 : n), range: null, now: a[a.length - 1]?.v };
        if (style === 'compare') data.before = b.length ? averages(b, yesterday, today, n) : undefined;
        else data.usual = usualDay(await pastHours(this._hass, c.entity, today).catch(() => []), today, meter);
      } else {
        const from = now - hours * 3600e3, pts = await readings(this._hass, c.entity, from, now);
        data = { style, from, to: now, values: pts.length ? averages(pts, from, now, n) : [], now: pts[pts.length - 1]?.v,
          range: pts.length ? pts.reduce(([a, b], p) => [Math.min(a, p.v), Math.max(b, p.v)], [pts[0].v, pts[0].v]) : null };
        if (style === 'events' && st && pts.length) {
          data.events = telling(await happenings(this._hass, sourcesFor(this._hass, st, c.events), from, now).catch(() => []), placed(data.values, 100, data.now), from, now);
        }
      }
      if (asks(c) === asks(this._config)) { this._data = data; this.redraw(); }
    } catch (e) { /* history unavailable */ }
  }
  css() {
    return `.card{padding:calc(16px * var(--ghs-pad, 1));display:flex;flex-direction:column;gap:14px;height:100%;justify-content:space-between}
    .hd{display:flex;align-items:center;gap:12px;transition:opacity .2s}.hd .ic{color:var(--_onI)}.t{flex:1;min-width:0}.v{font-size:24px;font-weight:800}
    .r{text-align:right}.r .v2{font-size:15px;font-weight:700}
    .bars{display:flex;align-items:flex-end;gap:4px;height:${this._config.graph_height || 56}px}
    .bars div{flex:1;border-radius:3px;background:var(--_accent);opacity:.75;min-height:3px;transition:height .4s}
    .bars div:last-child{opacity:1}
    .plot{position:relative;height:${this._config.graph_height || 56}px;margin-right:5px;touch-action:pan-y;cursor:pointer}
    .plot::before{content:"";position:absolute;inset:-14px -8px}
    .plot>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
    .line{fill:none;stroke:var(--_accent);stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}
    .line.before{stroke:var(--_muted);stroke-dasharray:4 5;opacity:.8}
    .step{stroke:var(--_muted);stroke-width:1.2;stroke-dasharray:5 4;opacity:.55;vector-effect:non-scaling-stroke}
    .bead{position:absolute;box-sizing:border-box;width:14px;height:14px;transform:translate(-50%,-50%);border-radius:50%;pointer-events:none;border:1.5px solid rgba(255,255,255,.9);
      background:radial-gradient(circle at 32% 26%,rgba(255,255,255,.95),rgba(255,255,255,.3) 42%,transparent 72%),color-mix(in srgb,var(--c,var(--_accent)) 70%,transparent);
      box-shadow:0 0 0 1px color-mix(in srgb,var(--c,var(--_accent)) 55%,transparent),0 3px 8px rgba(10,16,40,.35);transition:width .18s,height .18s}
    .at{position:absolute;top:0;bottom:0;width:1px;background:var(--_text);opacity:.35;pointer-events:none}
    .say{position:absolute;bottom:calc(100% + 8px);transform:translateX(-50%);padding:5px 11px;border-radius:13px;background:var(--_btn);color:var(--_btnT);box-shadow:var(--_ring),0 2px 10px rgba(10,16,40,.18);
      font-size:13px;font-weight:700;line-height:1.35;white-space:nowrap;text-align:center;pointer-events:none;font-variant-numeric:tabular-nums}
    .say span{font-weight:500;opacity:.8;margin-right:7px}.say small{display:block;font-size:12px;font-weight:500;opacity:.8}
    .sliding .hd{opacity:.12}.sliding .bead{width:22px;height:22px}
    .scale,.key{display:flex;justify-content:space-between;gap:4px 8px;margin-top:9px;white-space:nowrap;font-variant-numeric:tabular-nums}
    .key{justify-content:flex-start;flex-wrap:wrap;gap:4px 16px}.key span{display:inline-flex;align-items:center;gap:6px}
    .key .ev ha-icon{--mdc-icon-size:15px;color:var(--_accent)}.key .ev b{font-weight:600;color:var(--_text)}
    .ev-dot{position:absolute;width:20px;height:20px;box-sizing:border-box;transform:translate(-50%,-50%);border-radius:50%;display:grid;place-items:center;pointer-events:none;background:var(--_btn);color:var(--_btnT);
      box-shadow:var(--_ring),0 2px 6px rgba(10,16,40,.25);backdrop-filter:blur(6px);transition:opacity .2s}.ev-dot ha-icon{--mdc-icon-size:13px;display:flex;width:13px;height:13px}.sliding .ev-dot{opacity:.35}
    .tag{position:absolute;transform:translate(-50%,-100%);margin-top:-7px;font-size:12px;font-weight:700;white-space:nowrap;pointer-events:none}.sliding .tag{display:none}
    .key i.band{background:var(--_muted);opacity:.4}
    .key i{width:9px;height:9px;border-radius:3px;background:var(--c)}.key i.l{width:14px;height:0;border-radius:0;background:none;border-top:2.2px solid var(--_accent)}.key i.l.before{border-top:2.2px dashed var(--_muted)}`;
  }

  /* ---------------- The bead: a finger or a mouse on the curve reads any moment of it ---------------- */
  /** Moves the bead under the pointer. A tap still opens the details; only a slide is a reading */
  _slide(e: PointerEvent, until: number) {
    const plot = e.currentTarget as HTMLElement, mouse = e.pointerType === 'mouse';
    if (!mouse || this._down) {
      if (!this._down || (this._at === null && Math.abs(e.clientX - this._down.x) < 6)) return;
      const card = this.shadowRoot!.querySelector<HTMLElement>('.card')!;
      if (!card._slid) { card._slid = true; card._cancelHold?.(); plot.setPointerCapture?.(e.pointerId); }
    }
    const r = plot.getBoundingClientRect();
    this._read(((e.clientX - r.left) / r.width) * 100, until);
  }
  _read(x: number | null, until = 100) { clearTimeout(this._leave); this._at = x === null ? null : Math.min(until, Math.max(0, x)); this.redraw(); }
  /** The reading stays a moment after the finger is gone, which hid it */
  _end(e: PointerEvent) {
    this._down = null;
    if (this._at === null || (e.pointerType === 'mouse' && e.type === 'pointerup')) return;
    clearTimeout(this._leave);
    this._leave = setTimeout(() => this._read(null), e.pointerType === 'mouse' ? 0 : 1800);
  }
  _keys(e: KeyboardEvent, until: number) {
    const by = { ArrowLeft: -100 / 24, ArrowRight: 100 / 24 }[e.key];
    if (by) { e.preventDefault(); this._read((this._at ?? until) + by, until); } else if (e.key === 'Escape' && this._at !== null) this._read(null);
  }

  /* ---------------- Drawings ---------------- */
  /** The two values where orange and red start: the card's own, or those known for the air. Orange above red: low values are the bad ones */
  steps(st: HassEntity | undefined): [number, number] | undefined {
    const own = [this._config.orange_from, this._config.red_from].map(Number);
    return this._config.orange_from != null && this._config.red_from != null && own.every(Number.isFinite) ? own as [number, number] : stepsOf(st);
  }
  bars(st, d: Data): TemplateResult {
    const values = d.values, hi = Math.max(...values, 0) || 1, lo0 = Math.min(...values, hi);
    const lo = lo0 >= 0 && lo0 < hi * 0.4 ? 0 : lo0 - (hi - lo0) * 0.15;
    const tall = (b: number) => Math.max(3, Math.round(((b - lo) / (hi - lo || 1)) * 100));
    return html`<div><div class="bars" aria-hidden="true">${values.map((b) => html`<div style="height:${tall(b)}%"></div>`)}</div>
      ${d.range ? html`<div class="scale lbl m"><span>${this.start(d.from)}</span><span>${t('max {max}', { max: this.say(st, d.range[1]) })}</span><span>${t('Now')}</span></div>` : ''}</div>`;
  }
  say(st, v: number): string { return stateLabel(this._hass, { ...st, state: String(v) }); }
  start(from: number): string {
    return new Date(from).toLocaleString(locale(), { ...(new Date(from).toDateString() === new Date().toDateString() ? {} : { weekday: 'short' }), hour: '2-digit', minute: '2-digit' });
  }
  /** Where the curve stops: now, which is before the end of the drawing when it shows a whole day */
  until(d: Data): number { return Math.min(100, Math.max(1, ((Date.now() - d.from) / (d.to - d.from)) * 100)); }
  curve(st, d: Data): TemplateResult {
    const until = this.until(d), value = placed(d.values, until, d.now), before = d.before && placed(d.before);
    const known = typeof d.usual === 'object' ? d.usual : undefined, band = known && { low: placed(known.low), mid: placed(known.mid), high: placed(known.high) };
    const out = known ? unusual(d.values.slice(0, Math.max(1, Math.ceil((until / 100) * 24))), known) : [];
    const all = [...value, ...(before || []), ...(band ? [...band.low, ...band.high] : [])].map(([, v]) => v), lo = Math.min(...all), hi = Math.max(...all);
    const y = (v: number) => (hi === lo ? 50 : 100 - TOP - ((v - lo) / (hi - lo)) * (100 - 3 * TOP));
    const draw = (p: Dot[]): Dot[] => p.map(([x, v]) => [x, y(v)]);
    const dots = draw(value), line = path(dots), x = this._at ?? until;
    const steps = d.style === 'levels' ? this.steps(st) : undefined;
    const level = (v: number) => (!steps ? 0 : (steps[0] <= steps[1] ? steps.filter((s) => v >= s) : steps.filter((s) => v <= s)).length);
    const here = heightAt(value, x), near = (d.events || []).find((h) => Math.abs(h.x - x) < 3);
    return html`<div class=${this._at === null ? '' : 'sliding'}>
      <div class="plot" @pointerdown=${(e: PointerEvent) => { this._down = { x: e.clientX, y: e.clientY }; }} @pointermove=${(e: PointerEvent) => this._slide(e, until)}
        @pointerup=${this._end} @pointercancel=${this._end} @pointerleave=${(e: PointerEvent) => { if (e.pointerType === 'mouse') this._end(e); }}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs>
          <linearGradient id="under" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--_accent)" stop-opacity=${before ? 0.2 : 0.36}/><stop offset="1" stop-color="var(--_accent)" stop-opacity=${before ? 0.1 : 0}/></linearGradient>
          ${steps ? this.colours(steps, y, hi === lo ? level(hi) : undefined) : out.length ? this.aside(out.map((o) => o.hour)) : nothing}</defs>
          ${band ? svg`<path d="${path(draw(band.high))} L${path(draw(band.low).reverse()).slice(1)}Z" fill="var(--_muted)" fill-opacity=".22"/>` : nothing}
          ${steps ? steps.filter((s) => s > lo && s < hi).map((s) => svg`<path class="step" d="M0 ${y(s)}H100"/>`) : band ? nothing : svg`<path d="${line} L${until} 100 L0 100Z" fill="url(#under)"/>`}
          ${before ? svg`<path class="line before" d=${path(draw(before))}/>` : nothing}
          <path class="line" d=${line} style=${steps ? 'stroke:url(#levels)' : out.length ? 'stroke:url(#aside)' : nothing}/></svg>
        ${(d.events || []).map((h) => html`<i class="ev-dot" style="left:${h.x}%;top:${heightAt(dots, h.x)}%">${icon(h.icon)}</i>`)}
        ${known && out.length ? this.tag(st, d, known, out, y) : ''}
        ${this._at === null ? '' : html`<i class="at" style="left:${x}%"></i>`}
        <i class="bead" style="left:${x}%;top:${heightAt(dots, x)}%${steps ? `;--c:${LEVELS[level(here)]}` : ''}"></i>
        ${this._at === null ? '' : html`<b class="say" role="status" style="left:clamp(46px,${x}%,calc(100% - 46px))"><span>${clockText(this.time(d, x))}</span>${this.say(st, here)}${
          before ? html`<small>${t('Yesterday')} ${this.say(st, heightAt(before, x))}</small>` : band ? html`<small>${t('Usually {value}', { value: this.say(st, heightAt(band.mid, x)) })}</small>` : near ? html`<small>${near.text}</small>` : ''}</b>`}</div>
      ${d.to > Date.now() + 1000 ? this.day(d) : steps ? this.levels(steps) : this.scale(st, d)}
      ${d.style === 'events' ? html`<div class="key lbl m">${d.events?.length ? d.events.map((h) => html`<span class="ev">${icon(h.icon)}<b>${h.text}</b>${clockText(h.t)}</span>`) : t('Nothing particular happened')}</div>` : ''}</div>`;
  }
  time(d: Data, x: number): number { return d.from + (x / 100) * (d.to - d.from); }
  scale(st, d: Data): TemplateResult {
    const [min, max] = d.range!;
    return html`<div class="scale lbl m"><span>${this.start(d.from)}</span><span>${t('min {min} · max {max}', { min: this.say(st, min), max: this.say(st, max) })}</span><span>${t('Now')}</span></div>`;
  }
  /** Green, orange, red along the height of the drawing, cut sharp where the levels change */
  colours(steps: [number, number], y: (v: number) => number, flat?: number) {
    const low = steps[0] > steps[1], cut = steps.map((s) => Math.min(100, Math.max(0, y(s))));
    const [a, b] = low ? cut : [cut[1], cut[0]], c = low ? LEVELS : [...LEVELS].reverse();
    const stops = flat === undefined ? [[0, c[0]], [a, c[0]], [a, c[1]], [b, c[1]], [b, c[2]], [100, c[2]]] : [[0, LEVELS[flat]]];
    return svg`<linearGradient id="levels" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="100">${stops.map(([o, k]) => svg`<stop offset="${o}%" stop-color=${k}/>`)}</linearGradient>`;
  }
  levels(steps: [number, number]): TemplateResult {
    const from = steps[0] > steps[1] ? '{level}, below {value}' : '{level}, from {value}';
    const nice = (v: number) => v.toLocaleString(locale(), { maximumFractionDigits: Math.abs(v) < 10 ? 2 : 0 });
    return html`<div class="key lbl m">${LEVELS.map((c, i) => html`<span><i style="--c:${c}"></i>${i ? t(from, { level: t(LEVEL_NAMES[i as 1 | 2]), value: nice(steps[i - 1]) }) : t(LEVEL_NAMES[0])}</span>`)}</div>`;
  }
  /** Orange along the hours out of the usual range */
  aside(hours: number[]) {
    const stop = (h: number, c: string) => svg`<stop offset="${(h / 24) * 100}%" stop-color=${c}/>`, ink = (h: number) => (hours.includes(h) ? LEVELS[2] : 'var(--_accent)');
    return svg`<linearGradient id="aside" gradientUnits="userSpaceOnUse" x1="0" x2="100" y1="0" y2="0">${Array.from({ length: 24 }, (_, h) => [stop(h, ink(h)), stop(h + 1, ink(h))])}</linearGradient>`;
  }
  /** The hour furthest from usual, in words: "+80% at 13:00" for what is counted, "+2.1° at 13:00" for the rest */
  tag(st, d: Data, usual: Usual, out: { hour: number; by: number }[], y: (v: number) => number) {
    const { hour, by } = out.reduce((a, b) => (Math.abs(b.by) > Math.abs(a.by) ? b : a)), mid = usual.mid[hour], v = d.values[hour], sign = by > 0 ? '+' : '−';
    const share = Math.round((Math.abs(v - mid) / Math.abs(mid || 1)) * 100), counts = !CURVES.has(st?.attributes.device_class) && mid > 0 && share < 1000;
    const x = ((hour + 0.5) / 24) * 100;
    return html`<b class="tag" style="left:clamp(48px,${x}%,calc(100% - 48px));top:${y(Math.max(v, usual.high[hour]))}%">${t('{change} at {time}', { change: `${sign}${counts ? pct(share) : this.say(st, Math.abs(v - mid))}`, time: hourText(this.time(d, x)) })}</b>`;
  }
  /** Under a whole day: its hours, and which line is which */
  day(d: Data): TemplateResult {
    return html`<div class="scale lbl m">${[0, 25, 50, 75, 100].map((x) => html`<span>${hourText(this.time(d, x))}</span>`)}</div>
      <div class="key lbl m"><span><i class="l"></i>${t('Today')}</span>${d.before ? html`<span><i class="l before"></i>${t('Yesterday')}</span>` : ''}${
        d.style !== 'usual' ? '' : typeof d.usual === 'object' ? html`<span><i class="band"></i>${t('Usual')}</span>` : d.usual ? html`<span>${t('Usual days known: {n} of {all}', { n: d.usual, all: ENOUGH })}</span>` : html`<span>${t('No statistics for this sensor yet')}</span>`}</div>`;
  }
  template() {
    const c = this._config, st = this.st(c.entity), sec = this.st(c.secondary_entity), d = this._data;
    const style = this.drawing(st), curve = d && d.style !== 'bars' && d.values.length > 1;
    return html`<div class="card press ${this._at === null ? '' : 'sliding'}" tabindex="0" role="button" ${this.press(c.entity, c.tap_action, c.hold_action, { action: 'more-info' })}
      @keydown=${curve ? (e: KeyboardEvent) => this._keys(e, this.until(d)) : nothing} @blur=${() => { if (this._at !== null) this._read(null); }}>
      <div class="hd"><div class="ic">${stateIcon(st, c.icon)}</div>
        <div class="t"><div class="lbl m">${c.name || (st && st.attributes.friendly_name) || c.entity}</div><div class="v">${stateLabel(this._hass, st)}</div></div>
        ${sec ? html`<div class="r"><div class="lbl m">${c.secondary_name || sec.attributes.friendly_name}</div><div class="v2">${stateLabel(this._hass, sec)}</div></div>` : ''}</div>
      ${curve ? this.curve(st, d) : d?.style === 'bars' ? this.bars(st, d) : html`<div class=${style === 'bars' ? 'bars' : 'plot'}></div>`}</div>`;
  }
  getCardSize() { return 2; }
}
