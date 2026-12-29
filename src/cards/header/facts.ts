import { NO_FACTS, type Facts } from '../../core/summary.ts';
import { visible } from '../../core/editor.ts';
import { domainOf } from '../../core/utils.ts';
import type { Hass } from '../../types.ts';
import { addDays, readEvents, startOfDay } from '../calendar/events.ts';
import { followList } from '../calendar/todo.ts';
/* ------------------------------------------------------------------ */
/* What the summary of the day needs besides the states                */
/* ------------------------------------------------------------------ */
/* The forecast and the to-do lists send their changes by themselves; the calendars are read again every quarter of an hour. */
const EVERY = 15 * 60e3;

export class FactsReader {
  facts: Facts = { ...NO_FACTS };
  private lists = new Map<string, Facts['todos']>();
  private stops: Promise<unknown>[] = [];
  private following = '';
  private read = '';
  private readAt = 0;
  private changed: () => void;
  constructor(changed: () => void) { this.changed = changed; }

  /** Called with every new hass, and every minute: only does what has changed */
  follow(hass: Hass, calendars?: string[]): void {
    if (!hass.connection) return;
    const ids = Object.keys(hass.states).filter((id) => ['weather', 'calendar', 'todo'].includes(domainOf(id)) && visible(hass, id));
    const weather = ids.find((id) => domainOf(id) === 'weather'), lists = ids.filter((id) => domainOf(id) === 'todo');
    const key = [weather, ...lists].join();
    if (key !== this.following) {
      this.stop();
      this.following = key;
      this.facts = { ...this.facts, weather };
      if (weather) (['hourly', 'daily'] as const).forEach((type) => this.keep(hass.connection!.subscribeMessage<{ forecast?: Facts['hourly'] | null }>((m) => this.set({ [type]: m.forecast || [] }), { type: 'weather/subscribe_forecast', forecast_type: type, entity_id: weather })));
      lists.forEach((id) => this.keep(followList(hass, id, (items) => {
        this.lists.set(id, items.filter((x) => x.status === 'needs_action' && x.due).map((x) => ({ summary: x.summary, due: x.due!, entity: id })));
        this.set({ todos: [...this.lists.values()].flat() });
      })));
    }
    this.events(hass, calendars?.length ? calendars.filter((id) => hass.states[id]) : ids.filter((id) => domainOf(id) === 'calendar'));
  }
  stop(): void {
    this.stops.forEach((p) => p.then((off) => { if (typeof off === 'function') off(); }));
    this.stops = []; this.following = ''; this.lists.clear();
    this.facts = { ...this.facts, hourly: [], daily: [], todos: [] };
  }
  /* A weather without hourly forecast, a list that can't be read: the rest goes on */
  private keep(p: Promise<unknown>) { this.stops.push(p.catch(() => null)); }
  private set(part: Partial<Facts>) { this.facts = { ...this.facts, ...part }; this.changed(); }
  private async events(hass: Hass, ids: string[]) {
    const from = startOfDay(new Date()), key = `${+from}|${ids.map((id) => `${id} ${hass.states[id].last_updated}`).join()}`;
    if (!hass.callApi || (key === this.read && Date.now() - this.readAt < EVERY)) return;
    this.read = key; this.readAt = Date.now();
    const query = `start=${encodeURIComponent(from.toISOString())}&end=${encodeURIComponent(addDays(from, 2).toISOString())}`;
    const all = await Promise.all(ids.map((entity, i) => hass.callApi!<any[]>('GET', `calendars/${entity}?${query}`).then((raw) => readEvents(raw, i, false).map((e) => ({ ...e, entity })), () => [])));
    if (key === this.read) this.set({ events: all.flat() });
  }
}
