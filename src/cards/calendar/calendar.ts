import { html, nothing } from 'lit';
import { GlassBase } from '../../core/base.ts';
import { B, F, G, LIST, N, SELECT, SPAN, T, X, asCompact, asObjects, opts, sel, visible, type EditorDef } from '../../core/editor.ts';
import { defaultIcon, domainOf, icon } from '../../core/utils.ts';
import { press } from '../../core/lit.ts';
import { locale, plural, t } from '../../core/i18n.ts';
import { DAY, addDays, dayText, daysBetween, eventsOn, firstWeekday, monthText, readEvents, sameDay, startOfDay, startOfWeek, weekdayShort, type CalEvent } from './events.ts';
import { addItem, canAdd, canUpdate, followList, tick, type TodoItem } from './todo.ts';
import type { CardConfig, Hass } from '../../types.ts';
/* ------------------------------------------------------------------ */
/* Calendar and tasks (glasshaus-calendar-card)                        */
/* ------------------------------------------------------------------ */
/* What's coming up (a list, a week or a month), bin day, and Home Assistant's to-do lists: a tap ticks an item, the last
 * line adds one. Without "calendars" or "lists", every calendar and every list of Home Assistant is shown. */

interface Cal { entity: string; name?: string; color?: string; bins?: boolean }
interface List { entity: string; name?: string }
/* One calm colour per calendar: a bar next to its events, a dot in the grids */
const COLORS = ['var(--_accent)', '#e9a15b', '#57b894', '#a98be0', '#e07f86', '#8c9db8', '#c9b458'];
const VIEW_OPTS = opts([['list', 'Next events'], ['week', 'Week'], ['month', 'Month']]);
const CONTENT_OPTS = opts([['all', 'Calendar and tasks'], ['calendar', 'Calendar only'], ['tasks', 'Tasks only']]);
const clock = (d: Date) => d.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });

export class GlasshausCalendarCard extends GlassBase {
  declare _tick: ReturnType<typeof setInterval>;
  /** Loaded events, the range they cover and when they were read */
  declare _events: CalEvent[] | null;
  declare _loadedFor: string;
  declare _loadedAt: number;
  /** Selected day (week and month) and shift of the shown week or month */
  declare _day: Date | null;
  declare _shift: number;
  /** Open event (its key) */
  declare _open: string | null;
  /** Items of each list; ticks waiting for Home Assistant's answer: uid → done */
  declare _items: Record<string, TodoItem[]>;
  declare _ticked: Map<string, boolean>;
  declare _subs: Map<string, Promise<(() => void) | void>>;
  declare _all: Set<string>;
  declare _done: Set<string>;
  constructor() {
    super();
    this._events = null; this._loadedFor = ''; this._loadedAt = 0; this._day = null; this._shift = 0; this._open = null;
    this._items = {}; this._ticked = new Map(); this._subs = new Map(); this._all = new Set(); this._done = new Set();
  }
  static getStubConfig(): CardConfig { return {}; }

  static get editor(): EditorDef {
    return {
      presets: [
        { id: 'calendar-list', label: 'Next events', config: { view: 'list', content: 'all' } },
        { id: 'calendar-week', label: 'Week', config: { view: 'week', content: 'all' } },
        { id: 'calendar-month', label: 'Month', config: { view: 'month', content: 'all' } },
        { id: 'calendar-tasks', label: 'Tasks only', config: { content: 'tasks' } },
      ],
      schema: [T('title'), G([sel('content', SELECT(CONTENT_OPTS)), sel('view', SELECT(VIEW_OPTS))]),
        LIST('calendars', {
          entity: F('Calendar', { entity: { domain: 'calendar' } }, { required: true }),
          name: F('Name', { text: {} }),
          color: F('Colour (CSS)', { text: {} }),
          bins: F('Bin collection calendar', { boolean: {} }),
        }, { label_field: 'name', description_field: 'entity' }),
        LIST('lists', { entity: F('To-do list', { entity: { domain: 'todo' } }, { required: true }), name: F('Name', { text: {} }) }, { label_field: 'name', description_field: 'entity' }),
        X('details', 'Details', [G([N('days', 1, 60), N('max_events', 1, 30), N('max_items', 1, 50)]), G([B('bin_day'), B('add_items'), B('show_done')])], 'mdi:tune-variant'), SPAN],
      toForm: (c) => ({ ...c, calendars: asObjects(c.calendars), lists: asObjects(c.lists) }),
      fromForm: (v) => ({ ...v, calendars: asCompact(v.calendars), lists: asCompact(v.lists) }),
      note: 'Leave the lists empty to show every calendar and every to-do list of Home Assistant.',
      labels: { content: 'Content', view: 'Layout', calendars: 'Calendars (all if empty)', lists: 'To-do lists (all if empty)', days: 'Days ahead', max_events: 'Events shown', max_items: 'Items shown per list',
        bin_day: 'Announce bin day', add_items: 'Add items from the card', show_done: 'Show ticked items' },
    };
  }

  validate(c: CardConfig) {
    ['calendars', 'lists'].forEach((option) => {
      if (c[option] === undefined) return;
      if (!Array.isArray(c[option])) throw new Error(t('"{option}" must be a list', { option }));
      c[option].forEach((x) => { if (!(typeof x === 'string' ? x : x?.entity)) throw new Error(t('"{option}": "entity" is required for each item', { option })); });
    });
    if (c.view !== undefined && !['list', 'week', 'month'].includes(c.view)) throw new Error(t('"view" must be list, week or month'));
  }
  setConfig(config: CardConfig) { super.setConfig(config); this._loadedFor = ''; if (this._hass) { this.load(); this.follow(); } }
  connectedCallback() {
    super.connectedCallback();
    clearInterval(this._tick); this._tick = setInterval(() => { this.load(); this.redraw(); }, 60e3);
    if (this._hass && this._config) this.follow();
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    clearInterval(this._tick);
    this._subs.forEach((p) => p.then((stop) => stop && stop()));
    this._subs.clear();
  }
  hassChanged(old: Hass | undefined, hass: Hass) {
    if (!this._config) return;
    /* An event was added, or starts or ends: read again */
    if (old && this.calendars().some((c) => old.states[c.entity] !== hass.states[c.entity])) this._loadedAt = 0;
    if (old && old.connection !== hass.connection) { this._subs.forEach((p) => p.then((stop) => { try { if (stop) stop(); } catch { /* old connection */ } })); this._subs.clear(); }
    this.load();
    if (this.isConnected) this.follow();
  }

  /* ---------------- What to show ---------------- */
  private every(domain: string): { entity: string }[] {
    return Object.keys(this._hass.states).filter((id) => domainOf(id) === domain && visible(this._hass, id)).sort().map((entity) => ({ entity }));
  }
  calendars(): Cal[] {
    const c = this._config;
    if (c.content === 'tasks') return [];
    return c.calendars?.length ? c.calendars.map((x) => (typeof x === 'string' ? { entity: x } : x)) : this.every('calendar');
  }
  lists(): List[] {
    const c = this._config;
    if (c.content === 'calendar') return [];
    return c.lists?.length ? c.lists.map((x) => (typeof x === 'string' ? { entity: x } : x)) : this.every('todo');
  }
  watched() { return [...this.calendars(), ...this.lists()].map((x) => x.entity); }

  /** The days shown: [first, day after the last] */
  range(now = new Date()): [Date, Date] {
    const c = this._config; const first = firstWeekday(this._hass);
    if (c.view === 'week') { const from = addDays(startOfWeek(now, first), 7 * this._shift); return [from, addDays(from, 7)]; }
    if (c.view === 'month') {
      const month = new Date(now.getFullYear(), now.getMonth() + this._shift, 1);
      const from = startOfWeek(month, first);
      const last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
      return [from, addDays(from, Math.ceil((daysBetween(from, last) + 1) / 7) * 7)];
    }
    return [startOfDay(now), addDays(startOfDay(now), Math.max(1, c.days ?? 7))];
  }

  /* Reads the events of the shown days, again every 5 minutes */
  async load() {
    const hass = this._hass; const cals = this.calendars();
    if (!hass?.callApi || !cals.length) { if (this._events === null && !cals.length) this._events = []; return; }
    const [from, to] = this.range();
    const key = `${from.toISOString()}|${to.toISOString()}|${cals.map((c) => c.entity).join()}`;
    if (key === this._loadedFor && Date.now() - this._loadedAt < 5 * 60e3) return;
    this._loadedFor = key; this._loadedAt = Date.now();
    /* Bin day is announced the day before: tomorrow is always read, even on the last day of the week */
    const until = this._shift ? to : new Date(Math.max(to.getTime(), addDays(startOfDay(new Date()), 2).getTime()));
    const query = `start=${encodeURIComponent(from.toISOString())}&end=${encodeURIComponent(until.toISOString())}`;
    const all = await Promise.all(cals.map((c, i) => (hass.states[c.entity]
      ? hass.callApi!<any[]>('GET', `calendars/${c.entity}?${query}`).then((raw) => readEvents(raw, i, !!c.bins), () => [] as CalEvent[]) : [])));
    if (key !== this._loadedFor) return; // the person moved on meanwhile
    this._events = all.flat();
    this.redraw();
  }
  /* Follows each list */
  follow() {
    if (!this._hass?.connection) return;
    const wanted = new Set(this.lists().map((l) => l.entity));
    this._subs.forEach((p, id) => { if (!wanted.has(id)) { p.then((stop) => stop && stop()); this._subs.delete(id); } });
    wanted.forEach((id) => {
      if (this._subs.has(id) || !this._hass.states[id]) return;
      this._subs.set(id, followList(this._hass, id, (items) => {
        this._items = { ...this._items, [id]: items };
        items.forEach((x) => { const k = `${id}|${x.uid || x.summary}`; if (this._ticked.has(k) && this._ticked.get(k) === (x.status === 'completed')) setTimeout(() => { this._ticked.delete(k); this.redraw(); }, 1100); });
        this.redraw();
      }).catch(() => {}));
    });
  }

  /* ---------------- Look ---------------- */
  css() {
    return `.card{padding:16px}
    .hd{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;min-height:28px}
    .hd .name{font-size:16px}.hd .lbl{white-space:nowrap}
    .mv{display:flex;align-items:center;gap:4px}
    .nb{width:32px;height:32px;border-radius:50%;border:0;padding:0;background:none;color:var(--_muted);cursor:pointer;display:flex;align-items:center;justify-content:center}
    .nb:hover{background:var(--_chip);color:var(--_text)}.nb ha-icon{--mdc-icon-size:20px}
    .nb:focus-visible,.ck:focus-visible,.cell:focus-visible,.more:focus-visible{outline:2px solid var(--_accent);outline-offset:1px}
    .bin{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:16px;background:var(--_ok);margin-bottom:12px;font-size:13px;font-weight:600}
    .bin ha-icon{--mdc-icon-size:19px;color:var(--_okI);flex:none}.bin span{min-width:0}
    .day{display:grid;grid-template-columns:44px minmax(0,1fr);gap:12px;padding:8px 0}
    .day+.day{border-top:1px solid var(--_line)}
    .date{text-align:center;padding-top:3px}.date b{display:block;font-size:20px;font-weight:700;line-height:1.1;font-variant-numeric:tabular-nums}
    .date span{font-size:11.5px;color:var(--_muted);font-weight:600}
    .date.now b,.date.now span{color:var(--_accent)}
    .evs{display:flex;flex-direction:column;gap:2px;min-width:0}
    .ev{display:grid;grid-template-columns:3px minmax(0,1fr);gap:10px;padding:6px 6px 6px 0;border-radius:12px;text-align:left}
    .ev i{border-radius:2px;background:var(--c)}
    .ev .s{font-size:14px;font-weight:600;line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .ev.open .s{white-space:normal}
    .ev .w{font-size:12px;color:var(--_muted);margin-top:1px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-variant-numeric:tabular-nums}
    .ev.open .w{white-space:normal}
    .ev .x{font-size:12.5px;color:var(--_muted);margin-top:6px;white-space:pre-line;overflow-wrap:anywhere;animation:cal-in .25s ease-out}
    .ev .x ha-icon{--mdc-icon-size:14px;margin-right:4px;vertical-align:-2px}
    .ev .s ha-icon{--mdc-icon-size:15px;color:var(--_okI);margin-right:5px;vertical-align:-2px}
    @keyframes cal-in{from{opacity:0;transform:translateY(-3px)}}
    .grid{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;margin-bottom:8px}
    .grid .h{font-size:11px;font-weight:600;color:var(--_muted);text-align:center;padding:2px 0 6px}
    .cell{position:relative;border:0;background:none;color:var(--_text);font:inherit;font-size:14px;font-weight:600;font-variant-numeric:tabular-nums;padding:6px 0 11px;border-radius:14px;cursor:pointer;transition:background .2s}
    .cell:hover{background:var(--_chip)}
    .cell.out{color:var(--_muted);opacity:.55}
    .cell.now{color:var(--_accent);font-weight:800}
    .cell.sel{background:var(--_accent);color:var(--_accentT);opacity:1}
    .cell .dots{position:absolute;left:0;right:0;bottom:5px;display:flex;justify-content:center;gap:3px;height:4px}
    .cell .dots i{width:4px;height:4px;border-radius:50%;background:var(--c)}.cell.sel .dots i{background:currentColor}
    .picked{border-top:1px solid var(--_line);padding-top:10px}.picked h4{margin:0 0 4px;font-size:12.5px;font-weight:600;color:var(--_muted)}
    .none{font-size:13px;color:var(--_muted);padding:6px 0}
    .list{padding-top:14px}.list:first-child{padding-top:0}
    .sep{border-top:1px solid var(--_line);margin-top:12px}
    .lh{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;font-size:14px;font-weight:700}
    .lh .n{font-size:12px;font-weight:600;color:var(--_muted)}
    .lh div{display:flex;align-items:center;gap:8px;min-width:0}.lh ha-icon{--mdc-icon-size:18px;color:var(--_muted)}
    .it{display:flex;align-items:center;gap:12px;min-height:40px;font-size:14px;font-weight:500}
    .it .s{flex:1;min-width:0;overflow-wrap:anywhere;transition:opacity .35s}
    .it .s span{background:linear-gradient(currentColor,currentColor) no-repeat 0 55%/0 1.5px;transition:background-size .35s ease}
    .it.ok .s{opacity:.5}.it.ok .s span{background-size:100% 1.5px}
    .it.going{animation:cal-out .45s .65s ease-in both}
    @keyframes cal-out{to{opacity:0;transform:translateX(12px);min-height:0;height:0}}
    .ck{width:24px;height:24px;flex:none;border-radius:50%;border:1.8px solid var(--_muted);background:none;padding:0;color:transparent;cursor:pointer;display:flex;align-items:center;justify-content:center;position:relative;transition:background .25s,border-color .25s}
    .ck::after{content:'';position:absolute;inset:-9px}
    .ck ha-icon{--mdc-icon-size:15px}.ok .ck{background:var(--_okI);border-color:var(--_okI);color:var(--_accentT)}
    .ok .ck ha-icon{animation:gh-pop .4s cubic-bezier(.2,.8,.2,1)}
    .ck:disabled{cursor:default;opacity:.6}
    .due{font-size:11.5px;font-weight:600;color:var(--_muted);padding:3px 9px;border-radius:999px;background:var(--_chip);box-shadow:var(--_ring);flex:none;white-space:nowrap}
    .due.now{color:var(--_text)}.due.late{color:var(--_heatI)}
    .add{display:flex;align-items:center;gap:12px;min-height:42px}.add ha-icon{--mdc-icon-size:20px;color:var(--_muted);width:24px;flex:none;display:flex;justify-content:center}
    .add input{flex:1;min-width:0;border:0;background:none;color:var(--_text);font:inherit;font-size:16px;font-weight:500;outline:none;padding:8px 0;border-bottom:1px solid transparent}
    @media (min-width:700px){.add input{font-size:14px}}
    .add input::placeholder{color:var(--_muted);opacity:1}.add input:focus{border-bottom-color:var(--_accent)}
    .more{border:0;background:none;color:var(--_muted);font:inherit;font-size:12.5px;font-weight:600;padding:8px 0;cursor:pointer;margin-right:16px;border-radius:8px}.more:hover{color:var(--_text)}`;
  }

  private color(i: number): string { return this.calendars()[i]?.color || COLORS[i % COLORS.length]; }

  /* "until tomorrow", "until Sunday", "until Fri 26 Jun" */
  private until(d: Date, now: Date): string {
    const near = Math.abs(daysBetween(now, d)) < 7;
    return t(near ? 'until {day}' : 'date|until {day}', { day: near ? dayText(d, now).toLocaleLowerCase(locale()) : dayText(d, now) });
  }
  /* When an event takes place, seen from a day: "10:00 – 11:30", "All day", "until 14:00", "until Fri 26 Jun" */
  when(e: CalEvent, day: Date, now: Date): string {
    const last = new Date(e.end.getTime() - 1);
    const later = !sameDay(e.start, last) && e.end > addDays(startOfDay(day), 1);
    if (e.allDay) return later ? this.until(last, now) : t('All day');
    if (e.start < startOfDay(day)) return later ? t('All day') : t('until {time}', { time: clock(e.end) });
    if (later) return `${clock(e.start)} · ${this.until(last, now)}`;
    return e.end > e.start ? `${clock(e.start)} – ${clock(e.end)}` : clock(e.start);
  }
  event(e: CalEvent, day: Date, now: Date) {
    const open = this._open === e.key;
    const cal = this.calendars()[e.calendar];
    const calName = cal?.name || this.st(cal?.entity)?.attributes.friendly_name || '';
    const toggle = () => { this._open = open ? null : e.key; this.redraw(); };
    return html`<div class="ev press${open ? ' open' : ''}" style="--c:${this.color(e.calendar)}" role="button" tabindex="0" aria-expanded=${String(open)} ${press(toggle, null)}>
      <i></i><div><div class="s">${e.bin ? icon('mdi:trash-can-outline') : ''}${e.summary}</div>
        <div class="w">${this.when(e, day, now)}${!open && e.location ? ` · ${e.location.split(/[,\n]/)[0]}` : ''}</div>
        ${open ? html`<div class="x">${e.location ? html`<div>${icon('mdi:map-marker-outline')}${e.location}</div>` : ''}${e.description ? html`<div>${e.description}</div>` : ''}<div>${icon('mdi:calendar-blank-outline')}${calName}</div></div>` : ''}</div></div>`;
  }

  /* "Bins out tonight" the day before, "Bin day" on the day */
  binDay(now: Date) {
    if (this._config.bin_day === false) return '';
    const soon = [0, 1].map((n) => eventsOn(this._events || [], addDays(now, n)).filter((e) => e.bin && (n === 1 || e.allDay || e.end > now)));
    const n = soon[0].length ? 0 : soon[1].length ? 1 : -1;
    if (n < 0) return '';
    const what = [...new Set(soon[n].map((e) => e.summary))].join(', ');
    return html`<div class="bin">${icon('mdi:trash-can-outline')}<span>${n ? t('Bins out tonight: {what}', { what }) : t('Bin day today: {what}', { what })}</span></div>`;
  }
  agenda(now: Date) {
    const c = this._config; const [from, to] = this.range(now);
    const left = (this._events || []).filter((e) => e.end > now || (e.end.getTime() === e.start.getTime() && e.start >= from));
    const days: { day: Date; list: CalEvent[] }[] = [];
    let room = c.max_events ?? 6;
    /* Each event once, on the first day shown where it takes place */
    for (let d = from; d < to && room > 0; d = addDays(d, 1)) {
      const list = eventsOn(left, d).filter((e) => sameDay(e.start, d) || (sameDay(d, from) && e.start < d)).slice(0, room);
      if (list.length) { days.push({ day: d, list }); room -= list.length; }
    }
    if (!days.length) return html`<div class="none">${this._events === null ? t('Loading…') : plural(daysBetween(from, to), 'Nothing planned today.', 'Nothing planned in the next {n} days.')}</div>`;
    return days.map(({ day, list }) => html`<div class="day"><div class="date${sameDay(day, now) ? ' now' : ''}"><b>${day.getDate()}</b><span>${sameDay(day, now) ? t('Today') : weekdayShort(day)}</span></div>
      <div class="evs">${list.map((e) => this.event(e, day, now))}</div></div>`);
  }
  /* Week and month: a grid of days with a dot per calendar, then the events of the chosen day */
  days(now: Date) {
    const [from, to] = this.range(now); const month = this._config.view === 'month';
    const shown = new Date(now.getFullYear(), now.getMonth() + this._shift, 1).getMonth();
    const all = Array.from({ length: daysBetween(from, to) }, (_, i) => addDays(from, i));
    const today = now >= from && now < to;
    const picked = this._day && this._day >= from && this._day < to ? this._day : today ? startOfDay(now) : month ? all.find((d) => d.getMonth() === shown)! : from;
    const events = this._events || [];
    const list = eventsOn(events, picked);
    return html`<div class="grid">${all.slice(0, 7).map((d) => html`<div class="h">${weekdayShort(d).slice(0, 3)}</div>`)}
      ${all.map((d) => {
        const on = eventsOn(events, d);
        const dots = [...new Set(on.map((e) => e.calendar))].slice(0, 3);
        const cls = `cell${month && d.getMonth() !== shown ? ' out' : ''}${sameDay(d, now) ? ' now' : ''}${sameDay(d, picked) ? ' sel' : ''}`;
        return html`<button class=${cls} aria-pressed=${String(sameDay(d, picked))} aria-label=${`${dayText(d, now)} ${d.getDate()}, ${plural(on.length, '{n} event', '{n} events')}`}
          @click=${() => { this._day = d; this._open = null; this.redraw(); }}>${d.getDate()}<span class="dots">${dots.map((i) => html`<i style="--c:${this.color(i)}"></i>`)}</span></button>`;
      })}</div>
      <div class="picked"><h4>${dayText(picked, now)}</h4><div class="evs">${list.length ? list.map((e) => this.event(e, picked, now)) : html`<div class="none">${this._events === null ? t('Loading…') : t('Nothing planned.')}</div>`}</div></div>`;
  }
  move(n: number) { this._shift = n === 0 ? 0 : this._shift + n; this._day = null; this._open = null; this._loadedFor = ''; this.load(); this.redraw(); }

  /* ---------------- Lists ---------------- */
  tickItem(id: string, item: TodoItem) {
    const k = `${id}|${item.uid || item.summary}`;
    const done = !(this._ticked.get(k) ?? item.status === 'completed');
    this._ticked.set(k, done);
    this.redraw();
    tick(this._hass, id, item, done).catch(() => { this._ticked.delete(k); this.redraw(); });
  }
  submit(id: string, form: HTMLElement) {
    const input = form.querySelector('input')!;
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    addItem(this._hass, id, text).catch(() => { input.value = text; });
  }
  due(item: TodoItem, now: Date) {
    if (!item.due) return '';
    const timed = item.due.length > 10; const at = timed ? new Date(item.due) : new Date(`${item.due}T00:00`);
    if (!Number.isFinite(at.getTime())) return '';
    const n = daysBetween(now, at); const late = timed ? at < now : n < 0;
    return html`<span class="due${late ? ' late' : n === 0 ? ' now' : ''}">${dayText(at, now)}${timed && n >= 0 && n < 2 ? ` ${clock(at)}` : ''}</span>`;
  }
  todo(l: List, now: Date) {
    const c = this._config; const st = this.st(l.entity); const id = l.entity;
    const name = l.name || st?.attributes.friendly_name || id;
    if (!st) return html`<div class="list"><div class="lh"><div>${name}</div></div><div class="none">${t('Entity not found')}</div></div>`;
    const all = this._items[id] || [];
    const isDone = (x: TodoItem) => this._ticked.get(`${id}|${x.uid || x.summary}`) ?? x.status === 'completed';
    const open = all.filter((x) => x.status !== 'completed' || this._ticked.has(`${id}|${x.uid || x.summary}`));
    const done = all.filter((x) => !open.includes(x));
    const showDone = c.show_done || this._done.has(id);
    const max = this._all.has(id) ? Infinity : c.max_items ?? 6;
    const line = (x: TodoItem, leaving: boolean) => html`<div class="it${isDone(x) ? ' ok' : ''}${leaving ? ' going' : ''}">
      <button class="ck" role="checkbox" aria-checked=${String(isDone(x))} aria-label=${x.summary} ?disabled=${!canUpdate(st)} @click=${() => this.tickItem(id, x)}>${icon('mdi:check')}</button>
      <div class="s"><span>${x.summary}</span></div>${isDone(x) ? '' : this.due(x, now)}</div>`;
    const left = open.filter((x) => !isDone(x)).length;
    const add = c.add_items !== false && canAdd(st);
    return html`<div class="list"><div class="lh"><div>${icon(st.attributes.icon || (/shop|cour|grocer/i.test(`${id} ${name}`) ? 'mdi:cart-outline' : domainOf(id) === 'todo' ? 'mdi:format-list-checks' : defaultIcon(st)))}<span class="name">${name}</span></div><span class="n">${left || ''}</span></div>
      ${!left && !open.length ? html`<div class="none">${t('All done.')}</div>` : open.slice(0, max).map((x) => line(x, isDone(x) && !showDone))}
      ${showDone ? done.slice(0, 30).map((x) => line(x, false)) : ''}
      ${add ? html`<form class="add" @submit=${(e: Event) => { e.preventDefault(); this.submit(id, e.currentTarget as HTMLElement); }}>${icon('mdi:plus')}<input type="text" enterkeyhint="done" autocomplete="off" maxlength="200" placeholder=${t('Add an item')} aria-label=${`${name}: ${t('Add an item')}`}></form>` : ''}
      ${open.length > max ? html`<button class="more" @click=${() => { this._all.add(id); this.redraw(); }}>${t('+ {n} more', { n: open.length - max })}</button>` : ''}
      ${done.length && !c.show_done ? html`<button class="more" @click=${() => { if (!this._done.delete(id)) this._done.add(id); this.redraw(); }}>${showDone ? t('Hide ticked items') : plural(done.length, '{n} ticked item', '{n} ticked items')}</button>` : ''}</div>`;
  }

  template() {
    const c = this._config; const now = new Date();
    const cals = this.calendars(); const lists = this.lists(); const view = c.view || 'list';
    if (!cals.length && !lists.length) return html`<div class="card"><div class="none">${t('No calendar or to-do list in Home Assistant yet.')}</div></div>`;
    const grid = view !== 'list';
    const [from, to] = this.range(now);
    const label = view === 'month' ? monthText(new Date(now.getFullYear(), now.getMonth() + this._shift, 1))
      : view === 'week' ? `${from.toLocaleDateString(locale(), { day: 'numeric', month: 'short' })} – ${new Date(to.getTime() - DAY / 2).toLocaleDateString(locale(), { day: 'numeric', month: 'short' })}` : '';
    const title = c.title ?? (cals.length ? t('Calendar') : '');
    const btn = (n: number, ic: string, text: string) => html`<button class="nb" aria-label=${text} title=${text} @click=${() => this.move(n)}>${icon(ic)}</button>`;
    const head = cals.length ? html`<div class="hd"><div class="name">${grid ? label : title}</div>
      ${grid ? html`<div class="mv">${this._shift ? btn(0, 'mdi:calendar-today-outline', t('Back to today')) : ''}${btn(-1, 'mdi:chevron-left', t('Previous'))}${btn(1, 'mdi:chevron-right', t('Next'))}</div>`
        : html`<div class="lbl m">${now.toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' })}</div>`}</div>`
      : title ? html`<div class="hd"><div class="name">${title}</div></div>` : nothing;
    return html`<div class="card">${head}
      ${cals.length ? html`${this.binDay(now)}${grid ? this.days(now) : this.agenda(now)}` : ''}
      ${lists.map((l, i) => html`${i || cals.length ? html`<div class="sep"></div>` : ''}${this.todo(l, now)}`)}</div>`;
  }
  getCardSize() { return (this._config.content === 'tasks' ? 0 : this._config.view === 'month' ? 7 : 5) + (this._config.content === 'calendar' ? 0 : 4); }
}
