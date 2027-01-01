import { html, nothing, svg, type TemplateResult } from 'lit';
import { HVAC_MODES, presetText } from './climate-words.ts';
import { hvacActionText, icon, isUnavailable, num, stateLabel, stateText } from '../core/utils.ts';
import { hourText, pct, plural, t } from '../core/i18n.ts';
import { reading } from '../core/lit.ts';
import { averages, heightAt, placed, type Dot, type Reading } from '../cards/graph/curve.ts';
import { startOfDay } from '../cards/calendar/events.ts';
import { since } from './history.ts';
import { axis, choice, lasting, ranges, ribbon, roomOf, stretches, total, trace, whenText, type Draw, type Stretch } from './parts.ts';
import type { GlassPopup } from './popup.ts';
/* ------------------------------------------------------------------ */
/* What is measured: sensors, motion, thermostat                       */
/* ------------------------------------------------------------------ */
const HOUR = 3600e3, SLOTS = 48;
interface Chart { values: Dot[]; /** other values to fit in the drawing */ also?: number[]; from: number; to: number; say: (v: number) => string; label: string; text: string; more?: (y: (v: number) => number) => unknown }
/** The one curve of the windows: its line on its light, its highest and lowest values, the glass bead, the hours, and 6 h, 24 h or 7 d */
const chart = (p: GlassPopup, c: Chart): TemplateResult => {
  const x = p._ui.x ?? 100, set = (v: number) => { p._ui.x = Math.max(0, Math.min(100, v)); p._refresh(); };
  const own = c.values.map(([, v]) => v), lo = Math.min(...own, ...(c.also || [])), hi = Math.max(...own, ...(c.also || [])), y = (v: number) => (hi === lo ? 45 : 76 - ((v - lo) / (hi - lo)) * 60);
  const dots = c.values.map(([at, v]): Dot => [at, y(v)]), low = Math.min(...own), high = Math.max(...own);
  const mark = (v: number, under: boolean) => { const at = c.values.find(([, w]) => w === v)![0]; 
    /* Beside another line, the lowest value keeps to one side of it: the line often starts up again right there */
    const side = under && c.also?.length ? (at < 35 ? 1 : -1) : 0, left = side ? `calc(${at}% ${side > 0 ? '+ 6px' : '- 126px'})` : `clamp(0px,calc(${at}% - 60px),calc(100% - 120px))`;
    return html`<span class="tag" style="left:${left};top:calc(${y(v)}% ${under ? '+ 7px' : '- 27px'});text-align:${side > 0 || (!side && at < 16) ? 'left' : side < 0 || at > 84 ? 'right' : 'center'}">${c.say(v)}</span>`; };
  return html`<div class="curve plot" data-k="time" role="slider" tabindex="0" aria-label=${c.label} aria-valuemin="0" aria-valuemax="100" aria-valuenow=${Math.round(x)} aria-valuetext=${c.text} ${reading({ at: (f) => set(f * 100), step: (by) => set(x + by * (100 / 24)) })}>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${trace(dots)}${c.more?.(y) ?? nothing}</svg>${low === high ? '' : html`${mark(high, false)}${mark(low, true)}`}<i class="bead" style="left:${x}%;top:${heightAt(dots, x)}%"></i></div>${axis(p._range)}`;
};
/** What the bead reads: the moment, in words */
const moment = (p: GlassPopup, from: number, to: number): string => { const x = p._ui.x ?? 100; return x >= 99.5 ? t('weather|Now') : whenText(from + (x / 100) * (to - from), p._range > 24); };
const numbers = (p: GlassPopup): Reading[] => (p._hist || []).filter((x) => x.s !== '').map((x) => ({ t: x.t, v: Number(x.s) })).filter((x) => Number.isFinite(x.v));
const wait = (done: boolean) => html`<div class="plot wait2 m sm">${done ? t('No history yet') : t('Loading…')}</div>`;

export const sensorWindow: Draw = (p, st) => {
  const s = st.state, sub = roomOf(p._hass, st.entity_id);
  if (s === '' || !Number.isFinite(Number(s))) return { sub, body: html`<div class="say words">${stateLabel(p._hass, st)}</div>` };
  const say = (v: number) => stateLabel(p._hass, { ...st, state: String(v) }), to = p._ui.to || Date.now(), from = to - p._range * HOUR, pts = numbers(p), x = p._ui.x ?? 100, live = x >= 99.5;
  const values = pts.length > 1 ? placed(averages(pts, from, to, SLOTS), 100, Number(s)) : null, shown = values && !live ? say(heightAt(values, x)) : stateLabel(p._hass, st), when = moment(p, from, to);
  /* A day ago: read once, from the 24 hours asked first */
  const was = p._ui.before as number | undefined, gap = was === undefined ? 0 : Number(s) - was, unit = st.attributes.unit_of_measurement || '';
  const diff = num(Math.abs(gap), Math.abs(gap) >= 100 ? 0 : 1) + (unit === '%' ? ` ${t('points')}` : /^°/.test(unit) ? '°' : ` ${unit}`);
  const than = was === undefined || !live ? '' : say(Number(s)) === say(was) ? t('Same as yesterday') : gap > 0 ? t('{gap} more than yesterday', { gap: diff }) : t('{gap} less than yesterday', { gap: diff });
  return {
    sub,
    body: html`<div class="read"><div class="huge">${shown}</div></div><div class="when"><b>${when}</b>${than ? ` · ${than}` : ''}</div>
      ${values ? chart(p, { values, from, to, say, label: t('History'), text: `${when}, ${shown}` }) : wait(!!p._hist)}${ranges(p)}`,
  };
};

/* Motion: when someone last passed, and the passages of each hour */
export const motionWindow: Draw = (p, st) => {
  const end = Date.now(), from = end - 24 * HOUR, hits = (p._hist || []).filter((x, i, l) => x.s === 'on' && x.t >= from && l[i - 1]?.s !== 'on');
  const bars = Array.from({ length: 24 }, (_, i) => hits.filter((x) => x.t >= from + i * HOUR && x.t < from + (i + 1) * HOUR).length), most = Math.max(3, ...bars), top = bars.indexOf(Math.max(...bars));
  return {
    sub: roomOf(p._hass, st.entity_id),
    body: html`<div class="say words">${st.state === 'on' ? t('Someone is there') : st.state === 'off' ? t('Last seen {when}', { when: since(st.last_changed) }) : stateLabel(p._hass, st)}</div>
      <div class="when">${!p._hist ? t('Loading…') : hits.length ? `${plural(hits.length, '{n} passage in 24 h', '{n} passages in 24 h')}${hits.length > 2 && bars[top] > 1 ? `, ${t('mostly around {hour}', { hour: hourText(from + (top + 0.5) * HOUR) })}` : ''}` : t('No one in 24 h')}</div>
      <div class="columns" aria-hidden="true">${bars.map((n) => html`<i style="height:${n ? 12 + (n / most) * 88 : 4}%;opacity:${n ? 0.5 + (n / most) * 0.5 : 0.25}"></i>`)}</div>${axis(24)}`,
  };
};
/* A door, a window, a leak…: when it was open (or active) today */
export const contactWindow: Draw = (p, st) => {
  const runs = stretches(p._hist || [], startOfDay(new Date()).getTime(), Date.now()).filter((x) => x.s === 'on'), on = stateLabel(p._hass, { ...st, state: 'on' });
  return {
    sub: roomOf(p._hass, st.entity_id),
    body: html`<div class="say words">${stateLabel(p._hass, st)}</div>${isUnavailable(st) ? '' : html`<div class="when">${t('for {time}', { time: lasting(st) })}</div>`}
      <div class="duo sb"><h4>${t('day|Today')}</h4><span class="m sm">${runs.length ? `${on} · ${plural(runs.length, 'once', '{n} times')}, ${Math.max(1, Math.round(total(runs)))} min` : ''}</span></div>${ribbon(runs.map((x) => ({ ...x, color: 'var(--_heatG)' })))}`,
  };
};

/* ---------------- Thermostat ---------------- */
/** What the thermostat measured, was asked and did, from Home Assistant's history of its attributes */
interface Heat { t: number; is?: number; asked?: number; busy: boolean }
export const loadHeat = async (p: GlassPopup, id: string) => {
  const to = Date.now(), from = to - p._range * HOUR;
  const res = await p._hass.callWS({ type: 'history/history_during_period', start_time: new Date(from).toISOString(), end_time: new Date(to).toISOString(), entity_ids: [id], minimal_response: false, no_attributes: false });
  let a: Record<string, any> = {};
  const all: Heat[] = (res?.[id] || []).map((x: any) => {
    a = x.a || x.attributes || a;
    const n = (v: unknown) => (v == null || !Number.isFinite(Number(v)) ? undefined : Number(v));
    return { t: x.lu ? x.lu * 1000 : Date.parse(x.last_updated || x.last_changed), is: n(a.current_temperature), asked: (x.s ?? x.state) === 'off' ? undefined : n(a.temperature), busy: ['heating', 'cooling', 'preheating'].includes(a.hvac_action) };
  });
  p.show(id, () => { p._ui.heat = all; p._ui.to = to; p._ui.x = undefined; });
};
const spans = (all: Heat[], from: number, to: number): Stretch[] => stretches(all.map((x) => ({ t: x.t, s: x.busy ? 'on' : 'off' })), from, to).filter((x) => x.s === 'on');

export const thermostatWindow: Draw = (p, st) => {
  const a = st.attributes, step = a.target_temp_step || 0.5, target = a.temperature, now = a.current_temperature, cool = a.hvac_action === 'cooling' || st.state === 'cool', busy = ['heating', 'cooling', 'preheating'].includes(a.hvac_action);
  const move = (by: number) => () => {
    const v = Math.round((Number(p.st!.attributes.temperature) + by) * 10) / 10;
    if (v >= (a.min_temp ?? -99) && v <= (a.max_temp ?? 199)) p.call('climate', 'set_temperature', { temperature: v });
  };
  const range = a.target_temp_low != null && a.target_temp_high != null;
  const asked = target != null ? `${num(target, 1)}°` : range ? `${num(a.target_temp_low, 1)}° – ${num(a.target_temp_high, 1)}°` : stateText(st.state) || '—';
  const words = hvacActionText(a.hvac_action) || stateText(st.state) || st.state, deg = (v: number) => `${num(v, 1)}°`;
  const all: Heat[] | undefined = p._ui.heat, to = p._ui.to || Date.now(), from = to - p._range * HOUR, x = p._ui.x ?? 100, live = x >= 99.5, at = (time: number) => ((time - from) / (to - from)) * 100;
  const is = (all || []).filter((h) => h.is !== undefined).map((h) => ({ t: h.t, v: h.is! })), values = is.length > 1 ? placed(averages(is, from, to, SLOTS), 100, now != null ? Number(now) : is[is.length - 1].v) : null;
  const asks = (all || []).map((h, i, l) => ({ a: Math.max(0, at(h.t)), b: Math.min(100, l[i + 1] ? at(l[i + 1].t) : 100), v: h.asked })).filter((h) => h.b > h.a), hot = spans(all || [], from, to);
  const measured = values && !live ? deg(heightAt(values, x)) : now != null ? deg(Number(now)) : '', then = live ? target : asks.find((h) => x >= h.a && x <= h.b)?.v, when = moment(p, from, to);
  const told = then != null ? t('{temp} asked', { temp: deg(Number(then)) }) : '';
  /* The temperature asked: one dashed line in steps, which stops where the thermostat was off */
  const dashed = (y: (v: number) => number) => {
    let pen = false;
    return asks.map((h) => { if (h.v === undefined) { pen = false; return ''; } const d = `${pen ? 'L' : 'M'}${h.a.toFixed(2)} ${y(h.v).toFixed(2)}H${h.b.toFixed(2)}`; pen = true; return d; }).join('');
  };
  const pillow = html`<div class="pillow ${busy ? 'busy' : ''}">${target != null ? html`<button class="rb" data-step="-${step}" aria-label=${t('Lower')} @click=${move(-step)}>${icon('mdi:minus')}</button>` : ''}<div class="aim ${target == null ? 'text' : ''}">${asked}</div>
        ${target != null ? html`<button class="rb" data-step=${step} aria-label=${t('Raise')} @click=${move(step)}>${icon('mdi:plus')}</button>` : ''}</div>`;
  return {
    sub: [words, a.current_humidity != null ? t('humidity {value}', { value: pct(num(a.current_humidity, 0)) }) : ''].filter(Boolean).join(' · '), cls: cool ? 'cools' : '',
    body: html`<div class="read">${measured ? html`<div class="huge">${measured}</div>` : ''}${pillow}</div><div class="when"><b>${when}</b>${told ? ` · ${told}` : ''}</div>
      ${values ? html`${chart(p, { values, also: asks.flatMap((h) => (h.v === undefined ? [] : [h.v])), from, to, say: deg, label: t('Temperature'), text: `${when}, ${measured}${told ? `, ${told}` : ''}`,
    more: (y) => svg`<path class="line before" d=${dashed(y)}/>${hot.map((h) => svg`<rect class="hot" x=${at(h.from)} y="95" width=${Math.max(0.6, at(h.to) - at(h.from))} height="5"/>`)}` })}
        <div class="legend">${asks.some((h) => h.v !== undefined) ? html`<span><i class="da"></i>${t('Asked')}</span>` : ''}${hot.length ? html`<span><i class="ho"></i>${hvacActionText(cool ? 'cooling' : 'heating')}</span>` : ''}</div>` : wait(!!all)}${ranges(p)}
      ${a.hvac_modes?.length ? choice(t('Mode'), a.hvac_modes.map((m: string) => ({ key: m, text: HVAC_MODES[m] ? t(HVAC_MODES[m][0]) : m, icon: (HVAC_MODES[m] || [])[1] || 'mdi:thermostat', on: m === st.state })), 'hvac', (m) => p.call('climate', 'set_hvac_mode', { hvac_mode: m })) : ''}
      ${a.preset_modes?.length ? choice(t('Preset'), a.preset_modes.map((m: string) => ({ key: m, text: presetText(m), on: m === a.preset_mode })), 'preset', (m) => p.call('climate', 'set_preset_mode', { preset_mode: m })) : ''}`,
  };
};

export const READINGS_CSS = `
    .read{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px}.read .huge{font-size:min(64px,15vw);letter-spacing:-3px;white-space:nowrap}.words{font-size:30px}
    .plot{margin-top:34px}.wait2{height:150px;display:grid;place-items:center}.tag{position:absolute;width:120px;font-size:13px;font-weight:700;white-space:nowrap;pointer-events:none}
    .columns{display:flex;align-items:end;gap:4px;height:120px;margin-top:24px}.columns i{flex:1;border-radius:5px;background:var(--_accent)}
    .pillow{--c:var(--_line);display:flex;align-items:center;justify-content:space-between;width:164px;height:58px;padding:0 6px;border-radius:30px;background:var(--_chip);box-shadow:inset 0 0 0 1.5px var(--c)}
    .pillow.busy{--c:color-mix(in srgb,var(--_heatG) 75%,transparent);background:radial-gradient(90% 120% at 50% 120%,color-mix(in srgb,var(--_heatG) 42%,transparent),transparent),var(--_chip);box-shadow:inset 0 0 0 1.5px var(--c),0 0 26px -12px var(--_heatG)}
    .cools .pillow.busy{--c:color-mix(in srgb,var(--_coolG) 75%,transparent);background:radial-gradient(90% 120% at 50% 120%,color-mix(in srgb,var(--_coolG) 42%,transparent),transparent),var(--_chip);box-shadow:inset 0 0 0 1.5px var(--c),0 0 26px -12px var(--_coolG)}
    .pillow .rb{width:46px;height:46px}.pillow .rb ha-icon{--mdc-icon-size:22px}.aim{flex:1;text-align:center;font-size:22px;font-weight:700;letter-spacing:-.5px;white-space:nowrap}.aim.text{font-size:18px}
    .hot{fill:var(--_heatG)}.cools .hot{fill:var(--_coolG)}
    .legend{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 16px;margin-top:10px;font-size:13px;color:var(--_muted)}.legend span{display:flex;align-items:center;gap:6px}.legend .da{width:16px;border-top:2.2px dashed var(--_muted)}.legend .ho{width:16px;height:6px;border-radius:3px;background:var(--_heatG)}.cools .legend .ho{background:var(--_coolG)}`;
