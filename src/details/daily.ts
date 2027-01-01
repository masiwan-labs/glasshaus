import { html } from 'lit';
import { clockText, durationText, icon, isUnavailable, num, stateText } from '../core/utils.ts';
import { pct, plural, t } from '../core/i18n.ts';
import { countdown, secondsOf } from '../core/ongoing.ts';
import { addDays, dayText, eventsOn, readEvents, sameDay, startOfDay, type CalEvent } from '../cards/calendar/events.ts';
import { addItem, canAdd, canUpdate, followList, tick, type TodoItem } from '../cards/calendar/todo.ts';
import { phoneBattery, zoneOf } from '../cards/people/places.ts';
import { since } from './history.ts';
import { ribbon, sinceWhen, stretches, total, type Draw } from './parts.ts';
import type { GlassPopup } from './popup.ts';
/* ------------------------------------------------------------------ */
/* Every day: timer, list, calendar, person                            */
/* ------------------------------------------------------------------ */
export const timerWindow: Draw = (p, st) => {
  const a = st.attributes, active = st.state === 'active', paused = st.state === 'paused', end = Date.parse(a.finishes_at);
  const full = secondsOf(a.duration), left = active ? Math.max(0, (end - Date.now()) / 1000) : paused ? secondsOf(a.remaining) : full, whole = Math.max(full, left, 1);
  const call = (service: string, data = {}) => () => p.call('timer', service, data);
  return {
    sub: active ? t('Ends at {time}', { time: clockText(end) }) : paused ? t('Paused') : t('Ready'),
    body: html`<div class="ring"><svg viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="110" r="98" fill="none" stroke="var(--_track)" stroke-width="12"/>
        <circle class="left" cx="110" cy="110" r="98" fill="none" stroke="var(--_accent)" stroke-width="12" stroke-linecap="round" pathLength="100" stroke-dasharray="${(left / whole) * 100} 101" transform="rotate(-90 110 110)" opacity=${left > 0 ? 1 : 0}/></svg>
        <div><div class="huge" role="timer">${countdown(left)}</div>${active || paused ? html`<span class="m sm">${t('of {time}', { time: countdown(whole) })}</span>` : ''}</div></div>
      <div class="line">${active || paused ? html`<button class="pb" data-svc="cancel" @click=${call('cancel')}>${t('Cancel')}</button>
        <button class="pb" data-svc="more" @click=${call('start', { duration: Math.ceil(left) + 60 })}>${t('+1 min')}</button>` : ''}
        <button class="pb pri" data-svc=${active ? 'pause' : 'start'} @click=${call(active ? 'pause' : 'start')}>${active ? t('Pause') : paused ? t('Resume') : t('Start')}</button></div>`,
  };
};

export const loadList = (p: GlassPopup, id: string) => {
  if (p._hass.connection) p.keep(followList(p._hass, id, (items) => p.show(id, () => { p._ui.items = items; p._ui.ticked = {}; })));
};
export const listWindow: Draw = (p, st) => {
  const items: TodoItem[] | undefined = p._ui.items, ticked: Record<string, boolean> = p._ui.ticked || {}, key = (x: TodoItem) => x.uid || x.summary;
  const done = (x: TodoItem) => ticked[key(x)] ?? x.status === 'completed', open = (items || []).filter((x) => !done(x)).length, can = canUpdate(st);
  /* Ticked in the window: the item stays in its place, so that a mistake is put right at once */
  const shown = items && [...items.filter((x) => x.status !== 'completed'), ...items.filter((x) => x.status === 'completed').slice(0, 10)];
  const turn = (x: TodoItem) => () => {
    const k = key(x), to = !done(x);
    p._ui.ticked = { ...ticked, [k]: to }; p._refresh();
    tick(p._hass, st.entity_id, x, to).catch(() => { delete p._ui.ticked?.[k]; p._refresh(); });
  };
  const add = (e: Event) => {
    e.preventDefault();
    const input = (e.currentTarget as HTMLElement).querySelector('input')!, text = input.value.trim();
    if (!text) return;
    input.value = '';
    addItem(p._hass, st.entity_id, text).catch(() => { input.value = text; });
  };
  return {
    sub: !items ? t('Loading…') : open ? plural(open, '{n} thing left', '{n} things left') : t('Nothing left'),
    body: html`<div class="items">${(shown || []).map((x) => html`<button class="li ${done(x) ? 'done' : ''}" data-item=${x.summary} role="checkbox" aria-checked=${String(done(x))} ?disabled=${!can} @click=${turn(x)}><span class="ck">${icon('mdi:check')}</span><span class="n">${x.summary}</span>${x.due && !done(x) ? html`<span class="m sm">${dayText(new Date(x.due.length > 10 ? x.due : `${x.due}T00:00`), new Date())}</span>` : ''}</button>`)}
      ${shown && !shown.length ? html`<div class="empty m">${t('The list is empty.')}</div>` : ''}</div>
      ${canAdd(st) ? html`<form class="add" @submit=${add}><input type="text" enterkeyhint="done" placeholder=${t('Add an item')} aria-label=${t('Add an item')} @keydown=${(e: Event) => e.stopPropagation()}><button aria-label=${t('Add an item')}>${icon('mdi:plus')}</button></form>` : ''}`,
  };
};

const AHEAD = 14;
export const loadEvents = async (p: GlassPopup, id: string) => {
  const from = startOfDay(new Date()), q = `start=${encodeURIComponent(from.toISOString())}&end=${encodeURIComponent(addDays(from, AHEAD).toISOString())}`;
  const raw = await p._hass.callApi?.<any[]>('GET', `calendars/${id}?${q}`);
  p.show(id, () => { p._ui.events = readEvents(raw || [], 0, false); });
};
export const calendarWindow: Draw = (p) => {
  const now = new Date(), events: CalEvent[] | undefined = p._ui.events && p._ui.events.filter((e: CalEvent) => e.end > now), today = startOfDay(now), seen = new Set<string>();
  const days = Array.from({ length: AHEAD }, (_, i) => addDays(today, i)).map((day) => ({ day, list: eventsOn(events || [], day).filter((e) => !seen.has(e.key) && seen.add(e.key)) })).filter((x) => x.list.length);
  const place = (e: CalEvent) => [e.allDay ? (e.end.getTime() - e.start.getTime() > 90e6 ? t('date|until {day}', { day: dayText(addDays(e.end, -1), now) }) : '') : sameDay(e.start, e.end) && e.end > e.start ? t('until {time}', { time: clockText(e.end) }) : '', e.location || ''].filter(Boolean).join(' · ');
  return {
    sub: !events ? t('Loading…') : events.length ? plural(events.length, '{n} event in the next two weeks', '{n} events in the next two weeks') : t('Nothing planned in the next two weeks'),
    body: html`${days.slice(0, 8).map(({ day, list }) => html`<h4 class="m">${dayText(day, now)}</h4>${list.map((e) => html`<div class="ev ${e.allDay ? 'all' : ''} ${e.start <= now ? 'on' : ''}"><b>${e.allDay ? t('All day') : clockText(e.start)}</b><div><b>${e.summary}</b>${place(e) ? html`<div class="m sm">${place(e)}</div>` : ''}</div></div>`)}`)}
      ${events && !events.length ? html`<div class="emblem">${icon('mdi:calendar-check')}</div>` : ''}`,
    foot: '',
  };
};

/** The places of the day, each with its colour */
const ZONES = ['var(--_accent)', 'var(--_on)', '#a982ff', '#ff7a8a', '#4fc3c7'];
export const personWindow: Draw = (p, st) => {
  const hass = p._hass, at = zoneOf(hass, st.state), name: string = st.attributes.friendly_name || st.entity_id, pic = st.attributes.entity_picture_local || st.attributes.entity_picture;
  const day = p._hist ? stretches(p._hist, startOfDay(new Date()).getTime(), Date.now()).filter((x) => !['unknown', 'unavailable'].includes(x.s)) : [];
  const zones = [...new Set(day.map((x) => x.s).filter((s) => s !== 'home' && s !== 'not_home'))];
  const color = (s: string) => (s === 'home' ? 'var(--_okI)' : s === 'not_home' ? 'var(--_muted)' : ZONES[zones.indexOf(s) % ZONES.length]);
  const places = ['home', ...zones, 'not_home'].map((s) => ({ s, minutes: total(day.filter((x) => x.s === s)) })).filter((x) => x.minutes >= 1);
  const battery = phoneBattery(hass, st), level = battery && hass.states[battery];
  return {
    sub: [at.text, sinceWhen(st.last_changed)].join(' '),
    body: html`<div class="who ${at.kind}"><div class="face" style=${pic ? `background-image:url('${pic}')` : ''}>${pic ? '' : name.charAt(0).toUpperCase()}</div><span class="badge">${icon(at.icon)}</span></div>
      ${day.length ? html`<h4>${t('Their day')}</h4>${ribbon(day.map((x) => ({ ...x, color: color(x.s), faint: x.s === 'not_home' })))}` : ''}
      <div class="places">${places.map((x) => html`<div class="li"><i class="dt" style="background:${color(x.s)};opacity:${x.s === 'not_home' ? 0.45 : 1}"></i><span class="n">${zoneOf(hass, x.s).text}</span><span class="m">${durationText(x.minutes)}</span></div>`)}
      ${level && !isUnavailable(level) ? html`<div class="li">${icon('mdi:cellphone')}<span class="n">${t('Phone battery')}</span><span class="m">${Number.isFinite(Number(level.state)) ? pct(num(level.state, 0)) : stateText(level.state) || level.state}</span></div>` : ''}</div>`,
    foot: t('Seen {when}', { when: since(st.last_updated || st.last_changed) }),
  };
};

export const DAILY_CSS = `
    .ring{position:relative;width:224px;margin:4px auto 20px}.ring svg{display:block}.ring .left{transition:stroke-dasharray .3s linear}.ring>div{position:absolute;inset:0;display:grid;place-content:center;text-align:center;gap:4px}.ring .huge{font-size:56px;letter-spacing:-2px;font-variant-numeric:tabular-nums}
    .ck{width:26px;height:26px;border-radius:50%;border:2px solid var(--_muted);display:grid;place-items:center;flex:none;transition:background .2s}.ck ha-icon{--mdc-icon-size:16px;opacity:0;color:var(--_accentT)}.done .ck{background:var(--_accent);border-color:transparent}.done .ck ha-icon{opacity:1}.done .n{opacity:.55;text-decoration:line-through}
    .items .li{cursor:pointer}.items .li:disabled{cursor:default}.empty{padding:16px 0;text-align:center}
    .add{display:flex;align-items:center;min-height:50px;border-radius:25px;margin-top:10px;padding-left:18px;background:var(--_chip);box-shadow:inset 0 0 0 1px var(--_line)}.add:focus-within{box-shadow:inset 0 0 0 2px var(--_accent)}.add input{flex:1;min-width:0;height:50px;border:0;outline:0;background:none;color:inherit;font:inherit;font-size:16px;font-weight:600}.add input::placeholder{color:var(--_muted);opacity:1}.add button{width:50px;height:50px;border:0;background:none;color:inherit;cursor:pointer;display:grid;place-items:center}
    h4.m{margin-top:16px}.ev{--c:var(--_accent);display:grid;grid-template-columns:76px 1fr;gap:8px;align-items:center;min-height:52px;padding:10px 14px;border-radius:18px;margin-bottom:8px;font-size:14px;background:color-mix(in srgb,var(--c) 18%,transparent)}.ev.all{--c:var(--_heatG)}.ev.on{box-shadow:inset 0 0 0 1.5px var(--c)}.ev div{min-width:0;overflow-wrap:anywhere}
    .who{--c:var(--_muted);position:relative;width:124px;margin:10px auto 24px}.who.home{--c:var(--_okI)}.who.zone{--c:var(--_accent)}.face{width:124px;height:124px;border-radius:50%;display:grid;place-items:center;font-size:54px;font-weight:700;color:#fff;background:linear-gradient(150deg,#7fb6f2,#5a6fd0) center/cover;box-shadow:0 0 0 5px color-mix(in srgb,var(--c) 25%,transparent),0 0 0 7px var(--c)}
    .badge{position:absolute;right:-4px;bottom:-4px;width:42px;height:42px;border-radius:50%;background:color-mix(in srgb,var(--c) 60%,#123);color:#fff;display:grid;place-items:center;box-shadow:0 2px 8px rgba(0,0,0,.25)}.who.away .badge,.who.unknown .badge{background:#6b7486}.badge ha-icon{--mdc-icon-size:22px}.places{margin-top:12px}`;
