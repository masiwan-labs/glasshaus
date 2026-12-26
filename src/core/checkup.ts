import type { Hass, HassDevice, HassEntity } from '../types.ts';
import { plain } from './appliances.ts';
import { defaultIcon, domainOf } from './utils.ts';
/* ------------------------------------------------------------------ */
/* The house check-up: what needs a hand, device by device              */
/* ------------------------------------------------------------------ */
/* Batteries to change, devices that no longer answer, devices without a room. Used whole by the panel's "Check-up" tab
   (src/panel/checkup.ts); the Alerts card tells the first two, from the same rules, so the counts are the same. */
export interface CheckDevice {
  /** Device id; the entity's when it has no device */
  id: string;
  name: string; room: string; icon: string;
  /** The entity that says best what the device is, or its battery for batteries */
  entity: string;
  /** No device page in Home Assistant */
  loose?: boolean;
}
export interface CheckBattery extends CheckDevice { /** null: its sensor only says "low" */ level: number | null }
export interface Checkup {
  total: number;
  batteries: CheckBattery[]; low: CheckBattery[];
  silent: (CheckDevice & { since: string })[];
  homeless: (CheckDevice & { /** The area whose name is in the device's */ guess?: string })[];
}
export interface CheckOptions { battery_threshold?: number; /** Entities left out */ exclude?: string[]; battery_exclude?: string[]; /** Devices left out of the silent and homeless ones */ ignored?: string[] }

export const LOW_BATTERY = 20;
/** A restart or a passing cut is not a device to look at */
export const SILENT_MINUTES = 60;

/* What says best what a device is, first */
const MAIN = ['light', 'cover', 'lock', 'climate', 'vacuum', 'lawn_mower', 'media_player', 'fan', 'humidifier', 'water_heater', 'valve', 'alarm_control_panel', 'siren', 'camera',
  'switch', 'event', 'binary_sensor', 'sensor', 'button', 'select', 'number'];
const NEVER = 999;
const lost = (st: HassEntity) => st.state === 'unavailable';
const cellOf = (st: HassEntity): boolean => st.attributes.device_class === 'battery'
  && (domainOf(st.entity_id) === 'binary_sensor' ? st.state === 'on' : domainOf(st.entity_id) === 'sensor' && st.attributes.unit_of_measurement === '%' && st.state !== '' && Number.isFinite(Number(st.state)));
/* Phones, robots, cars and home batteries charge by themselves: not a battery to change. A rechargeable camera does wait for a hand, unless it is charging */
const charges = (h: Hass, list: HassEntity[]) => list.some((st) => h.entities?.[st.entity_id]?.platform === 'mobile_app'
  || ['vacuum', 'lawn_mower', 'device_tracker'].includes(domainOf(st.entity_id)) || ['power', 'energy', 'energy_storage'].includes(st.attributes.device_class)
  || (st.attributes.device_class === 'battery_charging' && st.state === 'on'));
/* Not things that stand in a room */
const NO_ROOM = new Set(['mobile_app', 'hassio', 'hacs', 'backup']);

export const checkup = (h: Hass, o: CheckOptions = {}): Checkup => {
  const threshold = o.battery_threshold ?? LOW_BATTERY, ignored = new Set(o.ignored), out = new Set(o.exclude), notCells = new Set([...out, ...(o.battery_exclude || [])]);
  const reg = (st: HassEntity) => h.entities?.[st.entity_id];
  const rank = (st: HassEntity) => { const i = MAIN.indexOf(domainOf(st.entity_id)); return i < 0 ? NEVER : i + (reg(st)?.entity_category || reg(st)?.hidden || st.attributes.device_class === 'battery' ? 100 : 0); };
  const byDevice = new Map<string, HassEntity[]>(), alone: HassEntity[] = [];
  Object.values(h.states).forEach((st) => {
    const id = reg(st)?.device_id;
    if (!id || !h.devices?.[id]) { if (cellOf(st)) alone.push(st); return; }
    const list = byDevice.get(id);
    if (list) list.push(st); else byDevice.set(id, [st]);
  });
  const found: Checkup = { total: 0, batteries: [], low: [], silent: [], homeless: [] };
  const areas = Object.values(h.areas || {});
  const battery = (x: CheckDevice, cells: HassEntity[]) => {
    const levels = cells.map((st) => ({ st, level: domainOf(st.entity_id) === 'sensor' ? Number(st.state) : null }));
    /* A level says more than "low"; of two (a pair of remotes…), the weakest */
    const known = levels.filter((c) => c.level !== null).sort((a, b) => a.level! - b.level!);
    const c = known[0] || levels[0];
    if (c) found.batteries.push({ ...x, entity: c.st.entity_id, level: c.level });
  };
  byDevice.forEach((list, id) => {
    const d: HassDevice = h.devices![id];
    if (d.entry_type === 'service') return;
    const main = list.reduce((a, b) => (rank(b) < rank(a) ? b : a));
    const cells = charges(h, list) ? [] : list.filter((st) => cellOf(st) && !notCells.has(st.entity_id));
    const seen = rank(main) < 100;
    if (!seen && !cells.length) return;
    found.total += 1;
    const area = d.area_id || list.map((st) => reg(st)?.area_id).find(Boolean);
    const name = d.name_by_user || d.name || main.attributes.friendly_name || id;
    const x: CheckDevice = { id, name, room: (area && h.areas?.[area]?.name) || '', icon: defaultIcon(main), entity: main.entity_id };
    battery(x, cells);
    if (!seen || ignored.has(id)) return;
    /* A TV or a speaker that is switched off doesn't answer either: that is not a fault */
    if (domainOf(main.entity_id) !== 'media_player' && list.every(lost) && !list.some((st) => out.has(st.entity_id))) {
      const since = list.map((st) => st.last_changed).reduce((a, b) => (Date.parse(b) > Date.parse(a) ? b : a));
      if (Date.now() - Date.parse(since) >= SILENT_MINUTES * 60e3) found.silent.push({ ...x, since });
    }
    if (!area && !list.some((st) => NO_ROOM.has(reg(st)?.platform || ''))) {
      const words = ` ${plain(name)} `;
      const guess = areas.filter((a) => plain(a.name) && words.includes(` ${plain(a.name)} `)).sort((a, b) => b.name.length - a.name.length)[0];
      found.homeless.push({ ...x, guess: guess?.area_id });
    }
  });
  alone.filter((st) => !notCells.has(st.entity_id) && !charges(h, [st])).forEach((st) => {
    const area = reg(st)?.area_id;
    found.total += 1;
    battery({ id: st.entity_id, name: st.attributes.friendly_name || st.entity_id, room: (area && h.areas?.[area]?.name) || '', icon: 'mdi:battery', entity: st.entity_id, loose: true }, [st]);
  });
  found.batteries.sort((a, b) => (a.level ?? 0) - (b.level ?? 0) || a.name.localeCompare(b.name));
  found.low = found.batteries.filter((b) => b.level === null || b.level < threshold);
  found.silent.sort((a, b) => Date.parse(a.since) - Date.parse(b.since));
  /* One tap is enough for those whose room is guessed: first */
  found.homeless.sort((a, b) => Number(!a.guess) - Number(!b.guess) || a.name.localeCompare(b.name));
  return found;
};
