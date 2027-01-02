import type { Hass, HassEntity } from '../../types.ts';
import { cyclesIn, findAppliances, fromConfig, KIND_ICON, phaseOf, type Appliance } from '../../core/appliances.ts';
import { withoutRoom } from '../../core/device-names.ts';
import { domainOf } from '../../core/domain.ts';
import { t } from '../../core/i18n.ts';
import { heightAt, type Dot } from './curve.ts';
/* ------------------------------------------------------------------ */
/* What happened in the house when the curve moved. No screen here.     */
/* ------------------------------------------------------------------ */
/* Around a sensor: the windows, doors and thermostats of its room for the air and the temperature, the appliances for the
   electricity. Each thing that started is then compared with the curve: only those followed by a real change are kept.
   It is a coincidence in time, so the card says what happened and when, never "because of". */

/** Something that started, and which way the curve should go if it matters: 1 up, -1 down, 0 either */
export interface Happening { t: number; text: string; icon: string; way: 1 | 0 | -1 }
/** A device to look at, and how to read its past states */
interface Source { id: string; read: (past: Past[], now: number) => Happening[] }
interface Past { t: number; s: string; a?: Record<string, any> }

const areaOf = (hass: Hass, id: string) => { const e = hass.entities?.[id]; return e?.area_id || (e?.device_id ? hass.devices?.[e.device_id]?.area_id : undefined) || undefined; };
const OPENINGS: Record<string, [string, string]> = { window: ['Window open', 'mdi:window-open-variant'], door: ['Door open', 'mdi:door-open'], opening: ['Window open', 'mdi:window-open-variant'], garage_door: ['Door open', 'mdi:garage-open-variant'] };
const ROOM_CLASSES = new Set(['temperature', 'humidity', 'carbon_dioxide', 'co2', 'pm25', 'pm10', 'volatile_organic_compounds', 'volatile_organic_compounds_parts', 'nitrogen_dioxide', 'radon']);

/** Each time a yes / no state becomes yes. The first state is where the history starts, not something that happened */
const starts = (past: Past[], yes: (p: Past) => boolean): number[] => past.filter((p, i) => i > 0 && yes(p) && !yes(past[i - 1])).map((p) => p.t);

const appliance = (hass: Hass, a: Appliance): Source | undefined => {
  const id = a.state || a.power;
  if (!id) return undefined;
  const kilo = hass.states[id]?.attributes.unit_of_measurement === 'kW' ? 1000 : 1;
  const on = (p: Past) => (a.state ? p.s === 'on' || phaseOf(p.s) === 'running' : Number(p.s) * kilo > a.threshold);
  return { id, read: (past, now) => cyclesIn(past.map((p) => [p.t, on(p)]), a.offMinutes * 60e3, now).filter((x) => x.start > (past[0]?.t ?? 0))
    .map((x) => ({ t: x.start, text: a.name, icon: a.icon || KIND_ICON[a.kind], way: 1 })) };
};
const device = (hass: Hass, id: string, room: string, temperature: boolean): Source | undefined => {
  const st = hass.states[id], d = domainOf(id);
  if (!st) return undefined;
  const name = withoutRoom(String(st.attributes.friendly_name || id), room);
  if (d === 'climate') {
    const doing = (p: Past) => p.a?.hvac_action;
    return { id, read: (past) => [
      ...starts(past, (p) => doing(p) === 'heating').map((at): Happening => ({ t: at, text: t('Heat'), icon: 'mdi:radiator', way: temperature ? 1 : 0 })),
      ...starts(past, (p) => doing(p) === 'cooling').map((at): Happening => ({ t: at, text: t('Cool'), icon: 'mdi:snowflake', way: temperature ? -1 : 0 }))] };
  }
  const opening = d === 'binary_sensor' ? OPENINGS[st.attributes.device_class] : undefined;
  const text = opening ? t(opening[0]) : name, icon = st.attributes.icon || opening?.[1] || 'mdi:flash-outline';
  return { id, read: (past) => starts(past, (p) => ['on', 'open', 'opening', 'playing', 'cleaning'].includes(p.s)).map((at) => ({ t: at, text, icon, way: 0 })) };
};

/** The devices that can explain this sensor: those written in the card, otherwise found */
export const sourcesFor = (hass: Hass, st: HassEntity, chosen?: string[]): Source[] => {
  const cls = st.attributes.device_class, area = areaOf(hass, st.entity_id), room = (area && hass.areas?.[area]?.name) || '';
  const one = (id: string) => (domainOf(id) === 'sensor' ? appliance(hass, fromConfig(hass, id)) : device(hass, id, room, cls === 'temperature'));
  const found = chosen?.length ? chosen.map(one)
    : cls === 'power' || cls === 'energy' ? findAppliances(hass).filter((a) => ![a.state, a.power].includes(st.entity_id)).map((a) => appliance(hass, a))
      : area && ROOM_CLASSES.has(cls) ? Object.keys(hass.states).filter((id) => areaOf(hass, id) === area && !hass.entities?.[id]?.hidden
        && ((domainOf(id) === 'binary_sensor' && OPENINGS[hass.states[id].attributes.device_class]) || (domainOf(id) === 'climate' && cls === 'temperature'))).map(one) : [];
  return (found.filter(Boolean) as Source[]).slice(0, 12);
};

/** What started during the period, in order of time */
export const happenings = async (hass: Hass, sources: Source[], from: number, to: number): Promise<Happening[]> => {
  const ask = (ids: string[], attributes: boolean) => (ids.length ? hass.callWS({ type: 'history/history_during_period', start_time: new Date(from).toISOString(), end_time: new Date(to).toISOString(),
    entity_ids: ids, minimal_response: !attributes, no_attributes: !attributes }) : Promise.resolve({}));
  const climate = (s: Source) => domainOf(s.id) === 'climate';
  const [a, b] = await Promise.all([ask(sources.filter(climate).map((s) => s.id), true), ask(sources.filter((s) => !climate(s)).map((s) => s.id), false)]);
  const past = (id: string): Past[] => ((a as any)?.[id] || (b as any)?.[id] || []).map((p: any) => ({ t: (p.lu ?? p.lc) * 1000, s: p.s ?? p.state, a: p.a ?? p.attributes }))
    /* A device that stops answering for a while did nothing */
    .filter((p: Past) => p.s !== 'unavailable' && p.s !== 'unknown');
  return sources.flatMap((s) => s.read(past(s.id), to)).sort((x, y) => x.t - y.t);
};

/** Those followed by a real change of the curve: at most `most`, far enough from each other to be told apart. x: 0 to 100 on the drawing */
export const telling = (all: Happening[], curve: Dot[], from: number, to: number, most = 4): (Happening & { x: number })[] => {
  const values = curve.map(([, v]) => v), range = Math.max(...values) - Math.min(...values), wide = Math.min(3 * 3600e3, (to - from) / 12), end = curve[curve.length - 1][0];
  if (!range) return [];
  const scored = all.map((h) => {
    const x = ((h.t - from) / (to - from)) * 100, here = heightAt(curve, x);
    let change = 0;
    for (let i = 1; i <= 8; i++) {
      const at = x + (wide / (to - from)) * 100 * (i / 8);
      if (at > end) break;
      const by = heightAt(curve, at) - here;
      change = Math.max(change, h.way ? by * h.way : Math.abs(by));
    }
    return { ...h, x, change: change / range };
  }).filter((h) => h.x >= 0 && h.x <= end && h.change >= 0.15).sort((a, b) => b.change - a.change);
  const kept: typeof scored = [];
  for (const h of scored) if (kept.length < most && kept.every((k) => Math.abs(k.x - h.x) >= 8)) kept.push(h);
  return kept.sort((a, b) => a.x - b.x).map(({ change, ...h }) => h);
};
