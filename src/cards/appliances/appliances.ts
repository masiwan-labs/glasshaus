import { html } from 'lit';
import { GlassBase } from '../../core/base.ts';
import { ACTIONS, ACTION_FIELDS, B, F, G, LIST, SELECT, SPAN, T, X, asCompact, asObjects, opts, type EditorDef } from '../../core/editor.ts';
import { clockText, durationText, icon, runAction } from '../../core/utils.ts';
import { press, stopEvents } from '../../core/lit.ts';
import { entitiesOf, findAppliances, fromConfig, isBusy, mainEntity, statusOf, type Appliance, type ApplianceStatus } from '../../core/appliances.ts';
import { followReminders, isWaiting, onReminders, remindersAvailable, setReminder } from '../../core/reminders.ts';
import { since } from '../../details/history.ts';
import { t } from '../../core/i18n.ts';
import { DRAWING_CSS, drawing } from './drawing.ts';
import type { ActionConfig, CardConfig, Hass } from '../../types.ts';
/* ------------------------------------------------------------------ */
/* Appliances (glasshaus-appliances-card)                              */
/* ------------------------------------------------------------------ */
/* Washing machine, dryer, dishwasher: a drawing of each, the time left with its bar, the program, and "Notify me when
 * it's done". Without a list, the appliances of the house are found by themselves (src/core/appliances.ts): connected
 * ones, or machines on a simple smart plug. */

type Row = Appliance & { tap_action?: ActionConfig; hold_action?: ActionConfig };
const KIND_OPTS = opts([['washer', 'Washing machine'], ['dryer', 'Dryer'], ['dishwasher', 'Dishwasher'], ['oven', 'Oven'], ['other', 'Other appliance']]);

/** "42 min left", "Finished 5 min ago", "Off": what an appliance is doing, in a few words */
export const statusText = (s: ApplianceStatus, now = Date.now()): string => {
  if (s.phase === 'attention') return t('Needs attention');
  if (s.phase === 'paused') return s.remaining ? `${t('Paused')} · ${t('{time} left', { time: durationText(s.remaining) })}` : t('Paused');
  if (s.phase === 'waiting') return s.remaining ? t('Starts in {time}', { time: durationText(s.remaining) }) : t('Delayed start');
  if (s.phase === 'running') {
    if (s.remaining) return t(s.estimated ? 'about {time} left' : '{time} left', { time: durationText(s.remaining) });
    const passed = s.startedAt ? (now - s.startedAt) / 60e3 : 0;
    return passed >= 2 ? t('Running for {time}', { time: durationText(passed) }) : t('Running');
  }
  if (s.phase === 'done') {
    const ago = s.endedAt && now - s.endedAt < 24 * 3600e3 ? since(new Date(s.endedAt).toISOString()) : '';
    return ago ? `${t('appliance|Done')} · ${ago}` : t('appliance|Done');
  }
  return s.phase === 'idle' ? t('appliance|Off') : t('Unavailable');
};

/** The same in one or two words, for the one-line layout: "42 min", "Done" */
const shortText = (s: ApplianceStatus): string => {
  if (s.phase === 'running' && s.remaining) return `${s.estimated ? '~ ' : ''}${durationText(s.remaining)}`;
  if (s.phase === 'paused') return t('Paused');
  if (s.phase === 'done') return t('appliance|Done');
  return statusText(s);
};

export class GlasshausAppliancesCard extends GlassBase {
  declare _tick: ReturnType<typeof setInterval>;
  declare _unremind: (() => void) | undefined;
  /* Configuration offered when the card is added from Home Assistant: every appliance found */
  static getStubConfig(): CardConfig { return {}; }
  static columnCount = 6;
  /* One line needs the whole width of its section */
  getGridOptions() { return { columns: this._config?.one_line ? 12 : 6 }; }

  /* Visual editor */
  static get editor(): EditorDef {
    return {
      presets: [
        { id: 'appliances-list', label: 'List', config: { compact: false, one_line: false } },
        { id: 'appliances-compact', label: 'Side by side', config: { compact: true, one_line: false } },
        { id: 'appliances-line', label: 'One line', config: { compact: false, one_line: true } },
      ],
      schema: [T('title'), G([B('compact'), B('one_line')]), B('hide_idle'), B('notify'),
        LIST('appliances', {
          entity: F('State of the appliance, or power of its smart plug', { entity: { domain: ['sensor', 'binary_sensor'] } }, { required: true }),
          name: F('Name', { text: {} }),
          kind: F('Appliance', SELECT(KIND_OPTS)),
          image: F('Your own picture (URL)', { text: {} }),
          remaining: F('Time left or end time (found automatically)', { entity: { domain: 'sensor' } }),
          program: F('Program (found automatically)', { entity: { domain: ['sensor', 'select'] } }),
          progress: F('Progress in % (found automatically)', { entity: { domain: 'sensor' } }),
          threshold: F('Smart plug: running above', { number: { min: 1, max: 500, mode: 'box', unit_of_measurement: 'W' } }),
          off_minutes: F('Smart plug: finished after this long below', { number: { min: 0, max: 60, mode: 'box', unit_of_measurement: 'min' } }),
          ...ACTION_FIELDS,
        }, { label_field: 'name', description_field: 'entity' }),
        X('actions', 'Actions', ACTIONS, 'mdi:gesture-tap'), SPAN],
      toForm: (c) => ({ ...c, appliances: asObjects(c.appliances) }),
      fromForm: (v) => ({ ...v, appliances: asCompact(v.appliances) }),
      note: 'Leave the list empty to show the appliances found in your home. For a machine on a smart plug, pick the power sensor of the plug: the time left is then estimated from its past cycles.',
      labels: { appliances: 'Appliances (found automatically if empty)', compact: 'Side by side', hide_idle: 'Hide the ones that are off', notify: '"Notify me when it\'s done" button' },
    };
  }

  validate(c: CardConfig) {
    if (c.appliances !== undefined && !Array.isArray(c.appliances)) throw new Error(t('"{option}" must be a list', { option: 'appliances' }));
    (c.appliances || []).forEach((a, i) => { if (!(typeof a === 'string' ? a : a?.entity)) throw new Error(t('Appliance {n}: "entity" is required', { n: i + 1 })); });
  }
  connectedCallback() {
    super.connectedCallback();
    clearInterval(this._tick); this._tick = setInterval(() => this.redraw(), 20e3);
    this._unremind = onReminders(() => this.redraw());
  }
  disconnectedCallback() { super.disconnectedCallback(); clearInterval(this._tick); this._unremind?.(); }
  hassChanged(old: Hass | undefined, hass: Hass) { if (!old || old.connection !== hass.connection) followReminders(hass); }
  /* Without a list, a new appliance appears by itself */
  needsRedraw(o: Hass, n: Hass) { return super.needsRedraw(o, n) || (!this._config.appliances?.length && o.entities !== n.entities); }

  rows(): Row[] {
    const list = this._config.appliances;
    if (!list?.length) return findAppliances(this._hass);
    return list.map((x) => ({ ...fromConfig(this._hass, x), ...(typeof x === 'object' ? { tap_action: x.tap_action, hold_action: x.hold_action } : {}) }));
  }
  watched() { return this.rows().flatMap(entitiesOf); }

  css() {
    return `${DRAWING_CSS}
    .card{padding:14px}
    .hd{display:flex;align-items:baseline;justify-content:space-between;gap:10px;padding:0 2px 6px}.hd .lbl{white-space:nowrap}
    .row{display:flex;align-items:center;gap:14px;padding:10px 2px;border-radius:18px}
    .row+.row{border-top:1px solid var(--_line);border-radius:0}
    .row:last-child{padding-bottom:2px}
    .pic{position:relative;width:48px;height:52px;flex:none;color:var(--_text)}
    .pic img{width:100%;height:100%;object-fit:contain;display:block;transition:filter .6s,opacity .6s}
    .idle .pic img,.unknown .pic img{filter:grayscale(.8);opacity:.6}
    .pic .ok{position:absolute;right:-7px;bottom:-3px;width:20px;height:20px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--_okI);color:var(--_accentT);box-shadow:0 2px 6px var(--_shadow)}
    .pic .ok ha-icon{--mdc-icon-size:13px}
    .pic .ok.pop{animation:gh-pop .5s cubic-bezier(.2,.8,.2,1)}
    .t{flex:1;min-width:0}
    .l{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-top:2px}
    .st{font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
    .idle .st,.unknown .st{color:var(--_muted);font-weight:500}.done .st{color:var(--_okI)}.attention .st{color:var(--_heatI)}
    .end{font-size:12px;color:var(--_muted);font-variant-numeric:tabular-nums;flex:none}
    .prog{font-size:12px;color:var(--_muted);font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .bar{height:5px;border-radius:3px;background:var(--_track);overflow:hidden;margin-top:10px}
    .bar i{display:block;height:100%;border-radius:3px;background:var(--_accent);transition:width 1s ease}
    .paused .bar i{opacity:.45}
    .bell{position:relative;width:40px;height:40px}.bell ha-icon{--mdc-icon-size:19px}
    .bell.on{background:var(--_accent);color:var(--_accentT);box-shadow:none}
    .bell.on ha-icon{animation:ap-ring .7s ease-out}
    @keyframes ap-ring{20%{transform:rotate(14deg)}45%{transform:rotate(-11deg)}70%{transform:rotate(6deg)}}
    .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:10px}
    .p{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;padding:16px 10px 14px;border-radius:20px;background:var(--_chip);box-shadow:var(--_ring);min-width:0}
    .p .pic{width:58px;height:62px;margin-bottom:10px}
    .p .t{width:100%;flex:none}.p .name{font-size:14px}
    .p .l{justify-content:center}.p .st{white-space:normal;text-wrap:balance}.p .end{display:none}
    .p .bell{position:absolute;top:8px;right:8px;width:34px;height:34px}.p .bell ha-icon{--mdc-icon-size:17px}
    .bell::before{content:'';position:absolute;inset:-5px;border-radius:50%}
    .empty{padding:8px 2px 6px}
    .card.one{padding:9px 14px;min-height:60px;display:grid;grid-template-columns:repeat(auto-fit,minmax(92px,1fr));align-items:center;gap:8px 12px}
    .q{display:flex;align-items:center;gap:9px;min-width:0}.q .pic{width:32px;height:35px}.q .t>*{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .q .pic .ok{width:15px;height:15px;right:-5px;bottom:-2px}.q .pic .ok ha-icon{--mdc-icon-size:10px}.q .bar{height:3px;margin-top:4px}
    .one .empty{display:flex;align-items:center;gap:10px;padding:0;grid-column:1/-1}.one .empty ha-icon{--mdc-icon-size:20px}`;
  }

  /* One appliance: its picture, what it does, the bar under the time left, the bell */
  row(a: Row, s: ApplianceStatus) {
    const c = this._config;
    const id = mainEntity(a);
    const text = statusText(s);
    const bar = s.progress !== undefined && isBusy(s);
    const canRemind = c.notify !== false && remindersAvailable() && (isBusy(s) || s.phase === 'waiting');
    const waits = canRemind && isWaiting(a);
    const tap = () => runAction(this, this._hass, a.tap_action || c.tap_action || { action: 'more-info' }, id);
    const hold = () => runAction(this, this._hass, a.hold_action || c.hold_action || { action: 'more-info' }, id);
    const justDone = s.phase === 'done' && !!s.endedAt && Date.now() - s.endedAt < 60e3;
    const pic = html`<div class="pic">${a.image ? html`<img src=${a.image} alt="" loading="lazy">` : drawing(a.kind, s.phase === 'running')}
      ${s.phase === 'done' ? html`<span class="ok${justDone ? ' pop' : ''}">${icon('mdi:check')}</span>` : ''}</div>`;
    const bell = canRemind ? html`<button class="rb bell${waits ? ' on' : ''}" aria-pressed=${String(waits)} title=${t('Notify me when it\'s done')} aria-label=${`${a.name}: ${t('Notify me when it\'s done')}`}
      ${stopEvents()} @click=${() => setReminder(this._hass, a, !waits)}>${icon(waits ? 'mdi:bell-ring' : 'mdi:bell-outline')}</button>` : '';
    if (c.one_line) {
      return html`<div class="q press ${s.phase}" tabindex="0" role="button" aria-label=${`${a.name}, ${text}`} ${press(tap, hold)}>${pic}
        <div class="t"><div class="lbl m">${a.name}</div><div class="st">${shortText(s)}</div>
          ${bar ? html`<div class="bar"><i style="width:${Math.max(3, s.progress! * 100)}%"></i></div>` : ''}</div></div>`;
    }
    return html`<div class="${c.compact ? 'p' : 'row'} press ${s.phase}" tabindex="0" role="button" aria-label=${`${a.name}, ${text}`} ${press(tap, hold)}>
      ${pic}<div class="t"><div class="name">${a.name}</div>
        <div class="l"><span class="st">${text}</span>${s.endsAt && s.phase === 'running' && s.remaining! > 1 ? html`<span class="end">${t('ends at {time}', { time: clockText(s.endsAt) })}</span>` : ''}</div>
        ${s.program ? html`<div class="prog">${s.program}</div>` : ''}
        ${bar ? html`<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow=${Math.round(s.progress! * 100)}><i style="width:${Math.max(3, s.progress! * 100)}%"></i></div>` : ''}</div>
      ${bell}</div>`;
  }

  template() {
    const c = this._config;
    const changed = () => this.redraw();
    const all = this.rows().map((a) => ({ a, s: statusOf(this._hass, a, changed) }));
    const shown = c.hide_idle ? all.filter(({ s }) => s.phase !== 'idle' && s.phase !== 'unknown') : all;
    if (c.one_line) {
      /* Only the machines that matter now: running, waiting to start, or just finished */
      const now = all.filter(({ s }) => s.phase !== 'idle' && s.phase !== 'unknown');
      return html`<div class="card one">${now.length ? now.map(({ a, s }) => this.row(a, s)) : html`<div class="lbl m empty">${icon('mdi:washing-machine')}${all.length ? t('All the machines are off.') : t('No appliance found. Pick the state of a machine, or the power of its smart plug, in the card\'s editor.')}</div>`}</div>`;
    }
    const running = all.filter(({ s }) => isBusy(s)).length;
    const title = c.title ?? t('Appliances');
    const summary = running ? t('{n} running', { n: running }) : all.length ? t('Nothing running') : '';
    return html`<div class="card">${title ? html`<div class="hd"><div class="name">${title}</div><div class="lbl m">${summary}</div></div>` : ''}
      ${shown.length ? html`<div class=${c.compact ? 'grid' : 'list'}>${shown.map(({ a, s }) => this.row(a, s))}</div>`
        : html`<div class="lbl m empty">${all.length ? t('All the machines are off.') : t('No appliance found. Pick the state of a machine, or the power of its smart plug, in the card\'s editor.')}</div>`}</div>`;
  }
  getCardSize() { return this._config.one_line ? 1 : this._config.compact ? 4 : 1 + 2 * Math.max(1, this._hass ? this.rows().length : 2); }
}
