import { html, nothing, type TemplateResult } from 'lit';
import { GlassBase } from '../core/base.ts';
import { checkup, LOW_BATTERY, type CheckBattery, type CheckDevice, type Checkup } from '../core/checkup.ts';
import { fire, icon, navigate } from '../core/utils.ts';
import { press } from '../core/lit.ts';
import { pct, plural, t } from '../core/i18n.ts';
import { houseSettings } from '../core/settings.ts';
import { since } from '../details/history.ts';
/* ------------------------------------------------------------------ */
/* The panel's "Check-up" tab                                           */
/* ------------------------------------------------------------------ */
/* The same rules as the Alerts card (core/checkup.ts), with every device named, rooms to give and devices to ignore.
   `ignore` is set by the panel, which saves the house's settings. */
const R = 34, C = 2 * Math.PI * R;
/** Rows shown before "Show the others": a new house can have dozens of devices without a room */
const FEW = 8;
type List = 'low' | 'silent' | 'homeless';

export class GlasshausCheckup extends GlassBase {
  declare _c: Checkup;
  /** Saves the devices to ignore */
  declare ignore: (ids: string[]) => Promise<void>;
  /** Rooms given on this page, for Undo */
  _placed = new Map<string, { device: CheckDevice; area: string }>();
  _long = new Set<List>();
  _asking = ''; _all = false; _ignoredOpen = false; _error = '';
  needsRedraw(o, n) { return o.states !== n.states || o.devices !== n.devices || o.areas !== n.areas; }
  get _admin() { return !!this._hass.user?.is_admin; }
  css() {
    return `.tx{flex:1;min-width:0}.tt{font-size:14px;font-weight:700;line-height:1.3}
    .all{display:grid;gap:16px}
    .hero{display:flex;align-items:center;gap:20px;padding:20px 22px}
    .ring{position:relative;flex:none;width:84px;height:84px}.ring>svg{display:block;width:100%;height:100%;transform:rotate(-90deg)}
    .ring circle{fill:none;stroke-width:7;stroke-linecap:round;transition:stroke-dasharray .8s cubic-bezier(.2,.8,.2,1)}
    .ring .bg{stroke:var(--_track)}.ring .arc{stroke:var(--_onI)}.ring.good .arc{stroke:var(--_okI)}
    .ring b{position:absolute;inset:0;display:grid;place-items:center;font-size:26px;font-weight:700;--mdc-icon-size:34px}.ring.good b{color:var(--_okI)}
    .hero h3{margin:0 0 4px;font-size:20px;line-height:1.2;font-weight:700}.hero p{margin:0;font-size:13.5px;line-height:1.45;color:var(--_muted)}
    .box{padding:18px 20px 8px}.hd{display:flex;align-items:center;gap:10px;margin-bottom:8px;font-size:16px;font-weight:700;--mdc-icon-size:20px}
    .hd span{flex:1}.nb{min-width:26px;padding:3px 8px;border-radius:999px;background:var(--_chip);box-shadow:var(--_ring);font-size:13px;text-align:center}
    .why{margin:-4px 0 10px;font-size:13px;line-height:1.45;color:var(--_muted)}
    .row{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:11px 0;border-top:1px solid var(--_line)}
    .row .press,.row .who{display:flex;align-items:center;gap:12px;flex:1 1 180px;min-width:0;border-radius:14px}
    .row .ic{width:40px;height:40px}.row .ic ha-icon{--mdc-icon-size:20px}
    .row .tt{overflow-wrap:anywhere}.row .lbl{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.row .lbl{font-size:12.5px}
    .cell{display:flex;align-items:center;gap:10px;flex:none;font-size:14px;font-weight:700;font-variant-numeric:tabular-nums}
    .cell .n{min-width:42px;text-align:right}
    .bat{position:relative;width:46px;height:20px;padding:2px;border:1.5px solid var(--_muted);border-radius:7px;margin-right:4px}
    .bat::after{content:'';position:absolute;right:-5px;top:5px;width:3px;height:7px;border-radius:0 2px 2px 0;background:var(--_muted)}
    .bat i{display:block;height:100%;min-width:3px;border-radius:3.5px;background:var(--_okI)}.weak .bat i{background:var(--_onI)}.dead .bat i{background:var(--_heatI)}.dead .n{color:var(--_heatI)}
    .bt{display:inline-flex;align-items:center;gap:6px;min-height:38px;padding:7px 14px;border:1px solid var(--_line);border-radius:999px;background:var(--_chip);color:var(--_text);font:inherit;font-size:13px;font-weight:700;cursor:pointer;--mdc-icon-size:17px}
    .bt.main{background:var(--_accent);color:var(--_accentT);border-color:transparent}.bt.quiet{background:none;border-color:transparent;color:var(--_muted);padding-inline:10px}
    .bt:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
    .acts{display:flex;gap:6px;flex:none;margin-left:auto}
    .rooms{display:flex;flex-wrap:wrap;gap:6px;flex:1 1 100%;padding:2px 0 4px 52px}
    .done .ic{color:var(--_okI);background:var(--_ok)}
    .foot{border-top:1px solid var(--_line);padding:6px 0 4px}.foot .bt{margin-left:-11px}
    .fine{display:flex;align-items:center;gap:10px;padding:12px 0 14px;border-top:1px solid var(--_line);font-size:14px;color:var(--_muted);--mdc-icon-size:20px}.fine ha-icon{color:var(--_okI)}
    .wrong{margin:0;padding:0 4px;font-size:13.5px;color:var(--error-color,#db4437)}.ignored{padding-block:4px}.ignored .row:first-child,.ignored .foot:first-child{border-top:0}
    @media (max-width:480px){.box{padding:16px 16px 6px}.rooms{padding-left:0}.hero{padding:18px;gap:16px}}`;
  }
  protected willUpdate(changed) {
    super.willUpdate(changed);
    const c = checkup(this._hass, { ignored: houseSettings().ignored });
    this._c = { ...c, homeless: c.homeless.filter((x) => !this._placed.has(x.id)) };
  }
  template() {
    /* A room to give is tidying, not a fault: a new house has dozens, and nothing is wrong with it */
    const c = this._c, n = c.low.length + c.silent.length, rooms = c.homeless.length;
    const fine = c.total - new Set([...c.low, ...c.silent].map((x) => x.id)).size;
    const part = c.total ? fine / c.total : 1;
    const others = c.batteries.slice(c.low.length);
    const ignored = houseSettings().ignored.filter((id) => this._hass.devices?.[id]);
    return html`<div class="all">
      <div class="card hero"><div class="ring${n ? '' : ' good'}"><svg viewBox="0 0 84 84" aria-hidden="true"><circle class="bg" cx="42" cy="42" r=${R}></circle><circle class="arc" cx="42" cy="42" r=${R} stroke-dasharray=${`${part * C} ${C}`} style=${part ? '' : 'display:none'}></circle></svg><b>${n || icon('mdi:check')}</b></div>
        <div class="tx"><h3>${n ? plural(n, '{n} thing to look at', '{n} things to look at') : t('All is well at home')}</h3>
        <p>${n ? t('{ok} of your {n} devices are doing well.', { ok: fine, n: c.total }) : t('Your devices answer and their batteries are good.')}${rooms ? ` ${plural(rooms, '{n} has no room yet.', '{n} have no room yet.')}` : ''}</p></div></div>
      ${this._error ? html`<p class="wrong" role="alert">${this._error}</p>` : ''}
      ${this.box('low', 'mdi:battery-alert-variant-outline', t('Batteries to change'), c.low, '', (b) => this.battery(b), t('No battery below {n}', { n: pct(LOW_BATTERY) }), [],
        others.length ? html`${this._all ? others.map((b) => this.battery(b)) : ''}${this.foot(this._all ? t('Show less')
          : c.low.length ? plural(others.length, 'See the other battery', 'See the {n} other batteries') : plural(others.length, 'See the battery', 'See the {n} batteries'), () => { this._all = !this._all; })}` : nothing)}
      ${this.box('silent', 'mdi:lan-disconnect', t('No longer answering'), c.silent, t('For an hour at least: unplugged, out of range or out of battery.'), (x) => this.silent(x), t('Every device answers'), [], nothing)}
      ${this.box('homeless', 'mdi:home-map-marker', t('Without a room'), c.homeless, t('Once in a room, they take their place in the automatic dashboard by themselves.'), (x) => this.homeless(x), t('Every device has its room'),
        [...this._placed.values()].map((p) => this.placed(p)), nothing)}
      ${ignored.length ? html`<section class="card box ignored">${this._ignoredOpen ? ignored.map((id) => { const d = this._hass.devices![id]; return html`<div class="row"><div class="tx"><div class="tt">${d.name_by_user || d.name || id}</div></div>
          ${this._admin ? html`<button class="bt" @click=${() => this.setIgnored(id, false)}>${t('Watch again')}</button>` : ''}</div>`; }) : ''}
        ${this.foot(plural(ignored.length, '{n} device ignored', '{n} devices ignored'), () => { this._ignoredOpen = !this._ignoredOpen; }, this._ignoredOpen)}</section>` : ''}
    </div>`;
  }
  box<T extends CheckDevice>(key: List, ic: string, title: string, list: T[], why: string, row: (x: T) => TemplateResult, good: string, first: TemplateResult[], end: TemplateResult | typeof nothing) {
    const n = list.length, long = this._long.has(key);
    return html`<section class="card box" data-list=${key}><div class="hd">${icon(ic)}<span role="heading" aria-level="2">${title}</span>${n ? html`<div class="nb">${n}</div>` : ''}</div>
      ${n && why ? html`<p class="why">${why}</p>` : ''}${first}${(long ? list : list.slice(0, FEW)).map(row)}
      ${n > FEW ? this.foot(long ? t('Show less') : plural(n - FEW, '+ {n} other', '+ {n} others'), () => { if (long) this._long.delete(key); else this._long.add(key); }, long) : ''}
      ${n ? '' : html`<div class="fine">${icon('mdi:check-circle-outline')}${good}</div>`}${end}</section>`;
  }
  foot(text: string, toggle: () => void, open = false) {
    return html`<div class="foot"><button class="bt quiet" aria-expanded=${String(open)} @click=${() => { toggle(); this.redraw(); }}>${text}</button></div>`;
  }
  who(x: CheckDevice, sub: string) {
    const open = () => (x.loose || !this._admin ? fire(this, 'hass-more-info', { entityId: x.entity }) : navigate(`/config/devices/device/${x.id}`));
    return html`<div class="press" role="button" tabindex="0" ${press(open)}><div class="ic">${icon(x.icon)}</div><div class="tx"><div class="tt">${x.name}</div>${sub ? html`<div class="lbl m">${sub}</div>` : ''}</div></div>`;
  }
  battery(b: CheckBattery) {
    const l = b.level ?? 5;
    return html`<div class="row">${this.who(b, b.room)}<div class="cell${l < 10 ? ' dead' : l < LOW_BATTERY ? ' weak' : ''}"><div class="bat" aria-hidden="true"><i style="width:${Math.min(100, Math.max(0, l))}%"></i></div><span class="n">${b.level === null ? t('battery|Low') : pct(Math.round(b.level))}</span></div></div>`;
  }
  silent(x: Checkup['silent'][number]) {
    return html`<div class="row">${this.who(x, [x.room, since(x.since)].filter(Boolean).join(' · '))}
      ${this._admin ? html`<div class="acts"><button class="bt" @click=${() => this.setIgnored(x.id, true)}>${t('Ignore')}</button></div>` : ''}</div>`;
  }
  homeless(x: Checkup['homeless'][number]) {
    const areas = this._hass.areas || {}, open = this._asking === x.id;
    if (!this._admin) return html`<div class="row">${this.who(x, '')}</div>`;
    return html`<div class="row">${this.who(x, x.guess ? t('Probably: {room}', { room: areas[x.guess].name }) : '')}
      <div class="acts">${x.guess ? html`<button class="bt main" @click=${() => this.place(x, x.guess!)}>${icon('mdi:check')}${areas[x.guess].name}</button>` : ''}
      <button class="bt" aria-expanded=${String(open)} @click=${() => { this._asking = open ? '' : x.id; this.redraw(); }}>${x.guess ? t('Another') : t('Choose a room')}</button></div>
      ${open ? html`<div class="rooms">${Object.values(areas).sort((a, b) => a.name.localeCompare(b.name)).map((a) => html`<button class="bt" @click=${() => this.place(x, a.area_id)}>${a.name}</button>`)}
        <button class="bt quiet" @click=${() => this.setIgnored(x.id, true)}>${t('Leave without a room')}</button></div>` : ''}</div>`;
  }
  placed(p: { device: CheckDevice; area: string }) {
    return html`<div class="row done"><div class="who"><div class="ic">${icon('mdi:check')}</div><div class="tx"><div class="tt">${p.device.name}</div><div class="lbl m">${t('Now in: {room}', { room: this._hass.areas?.[p.area]?.name || '' })}</div></div></div>
      <button class="bt" @click=${() => this.unplace(p.device)}>${t('Undo')}</button></div>`;
  }
  /** Shown at once; taken back if Home Assistant refuses */
  async place(device: CheckDevice, area: string) {
    this._asking = '';
    this._placed.set(device.id, { device, area });
    if (!await this.attempt(() => this.move(device.id, area))) this._placed.delete(device.id);
    this.redraw();
  }
  async unplace(device: CheckDevice) {
    if (await this.attempt(() => this.move(device.id, null))) this._placed.delete(device.id);
    this.redraw();
  }
  move(device_id: string, area_id: string | null) { return this._hass.callWS({ type: 'config/device_registry/update', device_id, area_id }); }
  async setIgnored(id: string, on: boolean) {
    this._asking = '';
    await this.attempt(() => this.ignore([...houseSettings().ignored.filter((x) => x !== id), ...(on ? [id] : [])]));
    this.redraw();
  }
  private async attempt(run: () => Promise<unknown>): Promise<boolean> {
    this._error = '';
    this.redraw();
    try { await run(); return true; } catch (e) { this._error = t('Could not save: {error}', { error: (e as Error)?.message || String(e) }); return false; }
  }
}
if (!customElements.get('glasshaus-checkup')) customElements.define('glasshaus-checkup', GlasshausCheckup);
