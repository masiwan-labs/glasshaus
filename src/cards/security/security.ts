import { html, nothing } from 'lit';
import { GlassBase } from '../../core/base.ts';
import { ACTIONS, ACTION_FIELDS, B, E, F, G, LIST, SPAN, T, X, asCompact, asObjects, opts, sel, type EditorDef } from '../../core/editor.ts';
import { icon, runAction, stateIcon } from '../../core/utils.ts';
import { safeCall } from '../../core/confirm.ts';
import { press, stopEvents } from '../../core/lit.ts';
import { findAlarm, findAccess, isSafe, isLost, accessIcon, accessText, modesOf, needsCode, type AlarmMode } from '../../core/security.ts';
import { since } from '../../details/history.ts';
import { plural, t } from '../../core/i18n.ts';
import type { ActionConfig, CardConfig, Hass, HassEntity } from '../../types.ts';
/* ------------------------------------------------------------------ */
/* Security of the house (glasshaus-security-card)                     */
/* ------------------------------------------------------------------ */
/* The alarm and its modes, then what needs a look: doors, windows, locks and garage that are open. What is closed is
 * summed up in one line. Without a list, everything is found by itself (src/core/security.ts). Nothing is ever unlocked
 * or opened from the card: that goes through the details panel. */

type Row = { entity: string; name?: string; icon?: string; tap_action?: ActionConfig; hold_action?: ActionConfig };
type Mode = 'disarm' | AlarmMode;
const MODES: Record<Mode, [label: string, icon: string, state: string]> = {
  disarm: ['alarm|Off', 'mdi:shield-off-outline', 'disarmed'], home: ['alarm|Home', 'mdi:shield-home-outline', 'armed_home'],
  night: ['alarm|Night', 'mdi:weather-night', 'armed_night'], away: ['alarm|Away', 'mdi:shield-lock-outline', 'armed_away'],
  vacation: ['alarm|Vacation', 'mdi:shield-airplane-outline', 'armed_vacation'],
};
const ALARM_TEXT: Record<string, string> = {
  disarmed: 'Alarm off', armed_home: 'Armed, someone home', armed_night: 'Armed for the night', armed_away: 'Armed, nobody home', armed_vacation: 'Armed for the vacation',
  armed_custom_bypass: 'Alarm on', arming: 'Arming…', pending: 'Enter the code', disarming: 'Disarming…', triggered: 'Alarm triggered!', unavailable: 'Alarm unavailable', unknown: 'Alarm unavailable',
};
/** Without an answer from the alarm after this long, the card shows its real state again */
const GIVE_UP = 8000;

export class GlasshausSecurityCard extends GlassBase {
  /** The mode being asked for, while the card waits for a code or a confirmation */
  declare _pane: Mode | undefined;
  declare _code: string;
  declare _wrong: boolean;
  /** The mode just sent, shown at once */
  declare _sent: Mode | undefined;
  declare _sentTimer: ReturnType<typeof setTimeout> | undefined;
  /** The closed doors and windows are shown too */
  declare _all: boolean;
  constructor() { super(); this._code = ''; }

  /* Configuration offered when the card is added from Home Assistant: everything found */
  static getStubConfig(): CardConfig { return {}; }

  /* Visual editor */
  static get editor(): EditorDef {
    return {
      presets: [
        { id: 'security-full', label: 'With doors and windows', config: { compact: false } },
        { id: 'security-compact', label: 'Alarm only', config: { compact: true } },
      ],
      schema: [T('title'), E('alarm', 'alarm_control_panel'), B('compact'),
        LIST('entities', {
          entity: F('Door, window, lock or garage', { entity: { domain: ['binary_sensor', 'lock', 'cover'] } }, { required: true }),
          name: F('Name', { text: {} }),
          icon: F('Icon', { icon: {} }),
          ...ACTION_FIELDS,
        }, { label_field: 'name', description_field: 'entity' }),
        sel('exclude', { entity: { multiple: true, domain: ['binary_sensor', 'lock', 'cover'] } }),
        sel('modes', { select: { multiple: true, mode: 'list', options: opts((['home', 'night', 'away', 'vacation'] as const).map((m) => [m, MODES[m][0]])) } }),
        X('actions', 'Actions', [G([B('show_all')]), ...ACTIONS], 'mdi:gesture-tap'), SPAN],
      toForm: (c) => ({ ...c, entities: asObjects(c.entities) }),
      fromForm: (v) => ({ ...v, entities: asCompact(v.entities) }),
      note: 'Leave the list empty to show every door, window, lock and garage of your home. The card locks and closes, but never unlocks: tap a lock to open its details.',
      labels: { alarm: 'Alarm (the first one if empty)', entities: 'Doors, windows and locks (all if empty)', compact: 'Alarm only, without the doors and windows', exclude: 'Never show', modes: 'Modes of the alarm to show (all if empty)', show_all: 'Always show what is closed too' },
    };
  }

  validate(c: CardConfig) {
    if (c.entities !== undefined && !Array.isArray(c.entities)) throw new Error(t('"{option}" must be a list', { option: 'entities' }));
    (c.entities || []).forEach((x) => { if (!x || (typeof x !== 'string' && !x.entity)) throw new Error(t('"{option}": "entity" is required for each item', { option: 'entities' })); });
    if (c.modes !== undefined && !Array.isArray(c.modes)) throw new Error(t('"{option}" must be a list', { option: 'modes' }));
    if (c.alarm && !String(c.alarm).startsWith('alarm_control_panel.')) throw new Error(t('"{option}" must be an alarm (alarm_control_panel)', { option: 'alarm' }));
  }
  connectedCallback() { super.connectedCallback(); this._code = ''; }
  disconnectedCallback() { super.disconnectedCallback(); clearTimeout(this._sentTimer); this._sent = undefined; this.close(); }
  /* Without a list, a new sensor appears by itself */
  needsRedraw(o: Hass, n: Hass) { return super.needsRedraw(o, n) || (!this._config.entities?.length && o.entities !== n.entities); }
  watched() { return [this.alarmId(), ...this.rows().map((r) => r.entity)].filter(Boolean) as string[]; }

  alarmId(): string | undefined { return this._config.alarm || findAlarm(this._hass); }
  rows(): Row[] {
    const list = this._config.entities;
    return list?.length ? list.map((x: Row | string) => (typeof x === 'string' ? { entity: x } : x)) : findAccess(this._hass, this._config.exclude).map((entity) => ({ entity }));
  }

  /* ---------------- Alarm ---------------- */
  hassChanged() {
    const state = this._config && this.st(this.alarmId())?.state;
    if (this._sent && state && state !== 'arming' && state === MODES[this._sent][2]) { clearTimeout(this._sentTimer); this._sent = undefined; }
  }
  private close() { this._pane = undefined; this._code = ''; this._wrong = false; }
  /** A mode was tapped: sent at once, or after the code, or once told what is still open */
  async ask(mode: Mode, open: Row[]) {
    const st = this.st(this.alarmId())!;
    if (this._pane === mode) { this.close(); this.redraw(); return; }
    this.close();
    if (st.state === MODES[mode][2]) { this.redraw(); return; }
    if (needsCode(st, mode) || (mode !== 'disarm' && open.length)) {
      this._pane = mode; this.redraw();
      if (needsCode(st, mode) && await this.hasDefaultCode(st.entity_id)) { if (this._pane === mode && !(mode !== 'disarm' && open.length)) this.send(mode); else this.redraw(); }
      return;
    }
    this.send(mode);
  }
  /* A default code chosen in Home Assistant (the alarm's settings): nothing to type */
  declare _defaults: Record<string, boolean>;
  private async hasDefaultCode(entity_id: string): Promise<boolean> {
    this._defaults = this._defaults || {};
    if (this._defaults[entity_id] === undefined) {
      const entry = await this._hass.callWS<any>({ type: 'config/entity_registry/get', entity_id }).catch(() => undefined);
      this._defaults[entity_id] = !!entry?.options?.alarm_control_panel?.default_code;
    }
    return this._defaults[entity_id];
  }
  private typed(st: HassEntity, mode: Mode) { return needsCode(st, mode) && !this._defaults?.[st.entity_id]; }
  async send(mode: Mode) {
    const entity_id = this.alarmId()!; const code = this._code;
    /* Without a code typed, a question first, except while the alarm is ringing: it must stop at once */
    const asked = mode !== 'disarm' || !!code || this.st(entity_id)?.state === 'triggered';
    const call = (): Promise<unknown> => safeCall(this._hass, ['alarm_control_panel', mode === 'disarm' ? 'alarm_disarm' : `alarm_arm_${mode}`, { entity_id, ...(code ? { code } : {}) }], asked);
    this._sent = mode; this._wrong = false;
    clearTimeout(this._sentTimer);
    this._sentTimer = setTimeout(() => { this._sent = undefined; this.redraw(); }, GIVE_UP);
    this.redraw();
    try {
      if (await call() === false) { clearTimeout(this._sentTimer); this._sent = undefined; }
      this.close();
    } catch {
      /* Refused: most often a wrong code */
      clearTimeout(this._sentTimer); this._sent = undefined; this._code = ''; this._wrong = true; this._pane = mode;
    }
    this.redraw();
  }
  private digit(x: string) { this._wrong = false; this._code = x === 'back' ? this._code.slice(0, -1) : (this._code + x).slice(0, 12); this.redraw(); }

  css() {
    return `.card{padding:calc(14px * var(--ghs-pad, 1));transition:border-color .4s}
    .card.alert{border-color:var(--_heatI)}
    .card.alert::before{content:'';position:absolute;inset:0;background:var(--_heat);animation:sec-pulse 1.8s ease-in-out infinite alternate;pointer-events:none}
    @keyframes sec-pulse{from{opacity:.35}to{opacity:1}}
    .hd{display:flex;align-items:center;gap:12px;position:relative}
    .hd .ic{transition:background .4s,color .4s}
    .ic.safe{background:var(--_ok);color:var(--_okI)}.ic.look{background:var(--_warm);color:var(--_text)}.ic.bad{background:var(--_heat);color:var(--_heatI)}
    .t{flex:1;min-width:0}.t .lbl{margin-top:2px;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
    .hd .lbl{white-space:normal}.row .lbl{white-space:nowrap}
    /* The same buttons as the Home heating card */
    .modes{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px;margin-top:12px;position:relative}
    .mode{display:flex;align-items:center;justify-content:center;gap:7px;min-width:0;min-height:44px;padding:8px 10px;border-radius:999px;background:var(--_chip);border:1px solid var(--_line);color:var(--_text);
      font:inherit;font-size:13px;font-weight:600;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background .25s,color .25s,transform .15s}
    .mode span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mode ha-icon{--mdc-icon-size:18px;flex:none}
    .mode.on{background:var(--_on);color:var(--_onT);border-color:transparent}
    .mode.wait{animation:sec-wait 1.1s ease-in-out infinite alternate}@keyframes sec-wait{to{opacity:.55}}
    .mode:active,.act:active,.key:active{transform:scale(.96)}
    button:focus-visible,input:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
    .pane{margin-top:14px;padding:0 2px 6px;position:relative;animation:sec-open .3s cubic-bezier(.2,.8,.2,1)}
    @keyframes sec-open{from{opacity:0;transform:translateY(-6px)}}
    .open{display:flex;align-items:center;gap:8px;font-size:13px;line-height:1.35}.open ha-icon{--mdc-icon-size:18px;flex:none;color:var(--_heatI)}
    .open+.code,.open+.act{margin-top:12px}
    .code{display:flex;align-items:center;justify-content:center;gap:10px;min-height:28px;font-size:13px;color:var(--_muted)}
    .code i{width:11px;height:11px;border-radius:50%;background:var(--_text);animation:gh-pop .25s}
    .wrong{color:var(--_heatI);font-weight:600;animation:sec-no .35s}@keyframes sec-no{25%{transform:translateX(-6px)}50%{transform:translateX(5px)}75%{transform:translateX(-3px)}}
    .keys{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;max-width:270px;margin:10px auto 0}
    .key{display:flex;align-items:center;justify-content:center;height:48px;border-radius:999px;background:var(--_chip);border:1px solid var(--_line);color:var(--_text);font:inherit;font-size:20px;font-weight:600;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .15s}
    .key.go{background:var(--_accent);color:var(--_accentT);border-color:transparent}.key:disabled{opacity:.4;cursor:default}
    input{width:100%;min-height:46px;padding:0 16px;border-radius:999px;border:1px solid var(--_line);background:var(--_chip);color:var(--_text);font:inherit;font-size:16px;margin-top:10px}
    .act{display:inline-flex;align-items:center;justify-content:center;min-height:40px;padding:0 16px;border-radius:999px;background:var(--_btn);border:1px solid var(--_line);color:var(--_btnT);font:inherit;font-size:13px;font-weight:600;
      white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .15s;flex:none}
    .act.wide{width:100%;min-height:44px}.act.main{background:var(--_accent);color:var(--_accentT);border-color:transparent}.act.stop{margin-top:12px;min-height:52px;font-size:15px;position:relative}
    .pane .act.wide{margin-top:12px}
    .list{margin-top:8px;position:relative}
    .row{display:flex;align-items:center;gap:12px;padding:9px 2px}.row+.row,.rest{border-top:1px solid var(--_line)}
    .row.closed .ic{color:var(--_muted)}.row.lost{opacity:.65}
    .rest{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;margin-top:0;padding:8px 2px 0;background:none;border-width:1px 0 0;border-style:solid;border-color:var(--_line);color:var(--_muted);font:inherit;font-size:13px;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}
    .rest.first{border-top-color:transparent;padding-top:2px}
    .rest>ha-icon:first-child{--mdc-icon-size:18px;color:var(--_okI);flex:none}.rest span{flex:1;min-width:0}.rest .chev{--mdc-icon-size:18px;transition:transform .3s}.rest[aria-expanded=true] .chev{transform:rotate(180deg)}
    .lock-all{margin-top:8px}
    .empty{padding:10px 2px 2px}
    :host{container-type:inline-size}
    /* On a phone or in a column, four or five modes don't fit side by side with their icons: each name goes under its icon */
    @container (max-width:460px){.modes{gap:6px}.modes:not(.few) .mode{flex-direction:column;gap:3px;min-height:58px;padding:8px 2px;border-radius:22px;font-size:12px}}
    @container (max-width:600px){.many .mode{flex-direction:column;gap:3px;min-height:58px;padding:8px 2px;border-radius:22px;font-size:12px}}
    @container (max-width:380px){.modes.many{gap:4px;grid-auto-columns:minmax(min-content,auto)}.many .mode{font-size:11px;letter-spacing:-.2px;padding-inline:3px}}
    @container (max-width:340px){.few .mode{flex-direction:column;gap:3px;min-height:58px;padding:8px 2px;border-radius:22px;font-size:12px}}
    /* Half a phone wide: the modes keep their icons only */
    @container (max-width:310px){.many .mode span{display:none}}
    @container (max-width:250px){.mode span{display:none}.row .ic{display:none}}`;
  }

  nameOf(r: Row): string { return r.name || this.st(r.entity)?.attributes.friendly_name || r.entity; }
  private call(domain: string, service: string, entity_id: string | string[]) { this._hass.callService(domain, service, { entity_id }); }

  /* One door, window, lock or garage */
  row(r: Row) {
    const c = this._config; const st = this.st(r.entity); const name = this.nameOf(r);
    const tap = () => runAction(this, this._hass, r.tap_action || c.tap_action || { action: 'more-info' }, r.entity);
    const hold = () => runAction(this, this._hass, r.hold_action || c.hold_action || { action: 'more-info' }, r.entity);
    const lost = isLost(st); const safe = isSafe(st);
    const line = !st ? t('Not found') : [accessText(this._hass, st), !lost && st.last_changed ? since(st.last_changed) : ''].filter(Boolean).join(' · ');
    const d = r.entity.split('.')[0];
    const button = lost || safe ? nothing
      : d === 'lock' && st!.state !== 'locking' ? html`<button class="act" ${stopEvents()} aria-label=${`${name}: ${t('Lock it')}`} @click=${() => this.call('lock', 'lock', r.entity)}>${t('Lock it')}</button>`
        : d === 'cover' && st!.state !== 'closing' ? html`<button class="act" ${stopEvents()} aria-label=${`${name}: ${t('Close')}`} @click=${() => this.call('cover', 'close_cover', r.entity)}>${t('Close')}</button>` : nothing;
    return html`<div class="row press ${lost ? 'lost' : safe ? 'closed' : ''}" tabindex="0" role="button" aria-label=${`${name}, ${line}`} ${press(tap, hold)}>
      <div class="ic ${lost || safe ? '' : st!.state === 'jammed' ? 'bad' : 'look'}${this.anim(r.entity)}">${stateIcon(st, r.icon || accessIcon(st))}</div>
      <div class="t"><div class="name">${name}</div><div class="lbl m">${line}</div></div>${button}</div>`;
  }

  /* What the chosen mode still needs: what is open, the code */
  pane(st: HassEntity, mode: Mode, open: Row[]) {
    const typed = this.typed(st, mode); const text = st.attributes.code_format === 'text';
    const go = () => { if (!typed || this._code) this.send(mode); };
    return html`<div class="pane">
      ${mode !== 'disarm' && open.length ? html`<div class="open">${icon('mdi:alert-circle-outline')}<span>${open.length === 1 ? t('{name} is still open', { name: this.nameOf(open[0]) })
        : t('Still open: {names}', { names: open.map((r) => this.nameOf(r)).join(', ') })}</span></div>` : ''}
      ${typed ? html`<div class="code" aria-live="polite">${this._wrong ? html`<span class="wrong">${t('Refused: check the code')}</span>` : this._code && !text ? [...this._code].map(() => html`<i></i>`) : t(mode === 'disarm' ? 'Code to turn the alarm off' : 'Code to turn the alarm on')}</div>
        ${text ? html`<input type="password" autocomplete="off" aria-label=${t('Alarm code')} .value=${this._code} @input=${(e: Event) => { this._code = (e.target as HTMLInputElement).value; this._wrong = false; this.redraw(); }}
            @keydown=${(e: KeyboardEvent) => { e.stopPropagation(); if (e.key === 'Enter') go(); }}><button class="act wide main" ?disabled=${!this._code} @click=${go}>${t('Confirm')}</button>`
        : html`<div class="keys">${['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((x) => html`<button class="key" @click=${() => this.digit(x)}>${x}</button>`)}
          <button class="key" aria-label=${t('Erase')} ?disabled=${!this._code} @click=${() => this.digit('back')}>${icon('mdi:backspace-outline')}</button><button class="key" @click=${() => this.digit('0')}>0</button>
          <button class="key go" aria-label=${t('Confirm')} ?disabled=${!this._code} @click=${go}>${icon('mdi:check')}</button></div>`}`
        : html`${this._wrong ? html`<div class="code"><span class="wrong">${t('The alarm refused')}</span></div>` : ''}<button class="act wide main" @click=${go}>${t('Turn on anyway')}</button>`}</div>`;
  }

  template() {
    const c = this._config;
    const id = this.alarmId(); const alarm = this.st(id);
    const rows = this.rows();
    const lost = rows.filter((r) => isLost(this.st(r.entity)));
    const open = rows.filter((r) => !isLost(this.st(r.entity)) && !isSafe(this.st(r.entity)));
    const safe = rows.filter((r) => !isLost(this.st(r.entity)) && isSafe(this.st(r.entity)));
    const locks = open.filter((r) => r.entity.startsWith('lock.')); const gaps = open.filter((r) => !r.entity.startsWith('lock.'));
    const triggered = alarm?.state === 'triggered';
    const reachable = !!alarm && !['unavailable', 'unknown'].includes(alarm.state);
    const summary = !rows.length ? '' : [
      gaps.length ? t('{n} open', { n: gaps.length }) : '', locks.length ? t('{n} unlocked', { n: locks.length }) : '',
      lost.length ? plural(lost.length, '{n} sensor silent', '{n} sensors silent') : '',
    ].filter(Boolean).join(' · ') || t('Everything is closed');
    const state = alarm ? t(ALARM_TEXT[alarm.state] || 'Alarm on') : id ? t('Alarm not found') : '';
    const mood = triggered || alarm?.state === 'pending' ? 'bad' : open.length || lost.length ? 'look' : 'safe';
    /* The mode the alarm is in always shows, chosen or not */
    const modes: Mode[] = alarm ? ['disarm', ...modesOf(alarm).filter((m) => !c.modes?.length || c.modes.includes(m) || alarm.state === MODES[m][2])] : [];
    const current = this._sent || modes.find((m) => MODES[m][2] === alarm!.state);
    const waiting = !!this._sent || alarm?.state === 'arming';
    const shown = this._all || c.show_all;
    const title = c.title ?? t('Security');
    return html`<div class="card ${triggered ? 'alert' : ''}">
      <div class="hd"><div class="ic ${mood}">${icon(triggered ? 'mdi:shield-alert' : alarm && /^armed/.test(alarm.state) ? 'mdi:shield-lock' : open.length ? 'mdi:shield-half-full' : 'mdi:shield-check')}</div>
        <div class="t">${title ? html`<div class="name">${title}</div>` : ''}<div class="lbl m" aria-live="polite">${[state, summary].filter(Boolean).join(' · ')}</div></div></div>
      ${triggered ? html`<button class="act wide main stop" @click=${() => this.ask('disarm', [])}>${t('Turn the alarm off')}</button>`
        : modes.length > 1 ? html`<div class="modes ${modes.length > 4 ? 'many' : modes.length < 4 ? 'few' : ''}" role="group" aria-label=${t('Alarm')}>${modes.map((m) => html`<button class="mode ${m === (this._pane || current) ? 'on' : ''} ${waiting && m === current ? 'wait' : ''}" data-mode=${m}
          aria-pressed=${String(m === current)} ?disabled=${!reachable} @click=${() => this.ask(m, gaps)}>${icon(MODES[m][1])}<span>${t(MODES[m][0])}</span></button>`)}</div>` : ''}
      ${this._pane && alarm ? this.pane(alarm, this._pane, gaps) : ''}
      ${c.compact ? '' : html`${rows.length ? html`<div class="list">${[...open, ...lost].map((r) => this.row(r))}
        ${locks.length > 1 ? html`<button class="act wide lock-all" @click=${() => this.call('lock', 'lock', locks.map((r) => r.entity))}>${t('Lock everything')}</button>` : ''}
        ${safe.length && !c.show_all ? html`<button class="rest ${open.length + lost.length ? '' : 'first'}" aria-expanded=${String(!!shown)} @click=${() => { this._all = !this._all; this.redraw(); }}>${icon('mdi:check-circle-outline')}
          <span>${this.closedText(safe)}</span><ha-icon class="chev" icon="mdi:chevron-down"></ha-icon></button>` : ''}
        ${shown ? safe.map((r) => this.row(r)) : ''}</div>`
        : alarm ? '' : html`<div class="lbl m empty">${t('No alarm, lock, door or window sensor found. Add one to Home Assistant, or pick it in the card\'s editor.')}</div>`}`}</div>`;
  }
  /* "6 closed · 3 locked" */
  closedText(safe: Row[]) {
    const locks = safe.filter((r) => r.entity.startsWith('lock.')).length; const closed = safe.length - locks;
    return [closed ? plural(closed, '{n} door or window closed', '{n} doors and windows closed') : '', locks ? plural(locks, '{n} lock locked', '{n} locks locked') : ''].filter(Boolean).join(' · ');
  }
  getCardSize() { return this._config.compact ? 3 : 5; }
}
