import { html, nothing, svg, type TemplateResult } from 'lit';
import { HVAC_MODES, presetText } from './climate-words.ts';
import { hvacActionText, icon, isUnavailable, num, stateLabel, stateText } from '../core/utils.ts';
import { hourText, pct, plural, t } from '../core/i18n.ts';
import { reading } from '../core/lit.ts';
import { averages, heightAt, path, placed, type Dot, type Reading } from '../cards/graph/curve.ts';
import { startOfDay } from '../cards/calendar/events.ts';
import { since } from './history.ts';
import { axis, lasting, ranges, ribbon, stretches, total, whenText, type Draw, type Stretch } from './parts.ts';
import type { HassEntity } from '../types.ts';
import type { GlassPopup } from './popup.ts';
/* ------------------------------------------------------------------ */
/* What is measured: sensors, motion, thermostat                       */
/* ------------------------------------------------------------------ */
const HOUR = 3600e3, SLOTS = 48;
/** A curve to read with the glass bead: dots from 0 to 100, in a drawing 100 high */
const readable = (p: GlassPopup, dots: Dot[], height: number, text: string, label: string, inside: unknown, over: unknown = ''): TemplateResult => {
  const x = p._ui.x ?? 100, set = (v: number) => { p._ui.x = Math.max(0, Math.min(100, v)); p._refresh(); };
  return html`<div class="curve plot" style="height:${height}px" data-k="time" role="slider" tabindex="0" aria-label=${label} aria-valuemin="0" aria-valuemax="100" aria-valuenow=${Math.round(x)} aria-valuetext=${text} ${reading({ at: (f) => set(f * 100), step: (by) => set(x + by * (100 / 24)) })}>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${inside}</svg>${over}<i class="bead" style="left:${x}%;top:${heightAt(dots, x)}%"></i></div>`;
};
const numbers = (p: GlassPopup): Reading[] => (p._hist || []).filter((x) => x.s !== '').map((x) => ({ t: x.t, v: Number(x.s) })).filter((x) => Number.isFinite(x.v));
const wait = (p: GlassPopup, height: number) => html`<div class="center m sm" style="height:${height}px;display:grid;place-items:center">${p._hist ? t('No history yet') : t('Loading…')}</div>`;

export const sensorWindow: Draw = (p, st) => {
  const s = st.state, numeric = s !== '' && Number.isFinite(Number(s));
  if (!numeric) return { sub: undefined, body: html`<div class="say words">${stateLabel(p._hass, st)}</div>` };
  const say = (v: number) => stateLabel(p._hass, { ...st, state: String(v) }), end = p._ui.to || Date.now(), from = end - p._range * HOUR, pts = numbers(p), x = p._ui.x ?? 100;
  const values = pts.length > 1 ? placed(averages(pts, from, end, SLOTS), 100, Number(s)) : null, live = x >= 99.5;
  /* A day ago: read once, from the 24 hours asked first */
  const was = p._ui.before as number | undefined, gap = was === undefined ? 0 : Number(s) - was;
  const same = was !== undefined && say(Number(s)) === say(was), unit = st.attributes.unit_of_measurement || '', diff = num(Math.abs(gap), Math.abs(gap) >= 100 ? 0 : 1) + (unit === '%' ? ` ${t('points')}` : /^°/.test(unit) ? '°' : ` ${unit}`);
  const when = live ? t('weather|Now') : whenText(from + (x / 100) * (end - from), p._range > 24);
  let graph = wait(p, 150);
  if (values) {
    const all = values.map(([, v]) => v), lo = Math.min(...all), hi = Math.max(...all), y = (v: number) => (hi === lo ? 45 : 78 - ((v - lo) / (hi - lo)) * 62);
    const dots = values.map(([a, v]): Dot => [a, y(v)]), line = path(dots);
    const mark = (v: number, low: boolean) => { const at = values.find(([, w]) => w === v)![0]; return html`<span class="tag" style="left:clamp(0px,calc(${at}% - 60px),calc(100% - 120px));top:${low ? `calc(${y(v)}% + 8px)` : `calc(${y(v)}% - 27px)`};text-align:${at < 16 ? 'left' : at > 84 ? 'right' : 'center'}">${say(v)}</span>`; };
    graph = html`${readable(p, dots, 160, `${when}, ${say(heightAt(values, x))}`, t('History'), svg`<defs><linearGradient id="under" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--_accent)" stop-opacity=".4"/><stop offset="1" stop-color="var(--_accent)" stop-opacity="0"/></linearGradient></defs>${svg`<path d="${line}L100 100L0 100Z" fill="url(#under)"/><path d=${line} fill="none" stroke="var(--_accent)" stroke-width="3" vector-effect="non-scaling-stroke"/>`}`,
      hi === lo ? '' : html`${mark(hi, false)}${mark(lo, true)}`)}${axis(p._range)}`;
  }
  return {
    body: html`<div class="line read"><div class="huge">${values && !live ? say(heightAt(values, x)) : stateLabel(p._hass, st)}</div><div><b>${when}</b>${was !== undefined ? html`<div class="m sm">${same ? t('Same as yesterday') : gap > 0 ? t('{gap} more than yesterday', { gap: diff }) : t('{gap} less than yesterday', { gap: diff })}</div>` : ''}</div></div>${graph}<div class="line mid2">${ranges(p)}</div>`,
  };
};

/* Motion: when someone last passed, and the passages of each hour */
export const motionWindow: Draw = (p, st) => {
  const end = Date.now(), from = end - 24 * HOUR, hits = (p._hist || []).filter((x, i, l) => x.s === 'on' && x.t >= from && l[i - 1]?.s !== 'on');
  const bars = Array.from({ length: 24 }, (_, i) => hits.filter((x) => x.t >= from + i * HOUR && x.t < from + (i + 1) * HOUR).length), most = Math.max(3, ...bars), top = bars.indexOf(Math.max(...bars));
  return {
    body: html`<div class="say words">${st.state === 'on' ? t('Someone is there') : st.state === 'off' ? t('Last seen {when}', { when: since(st.last_changed) }) : stateLabel(p._hass, st)}</div>
      ${p._hist ? html`<div class="columns" aria-hidden="true">${bars.map((n) => html`<i style="height:${n ? 12 + (n / most) * 88 : 4}%;opacity:${n ? 0.5 + (n / most) * 0.5 : 0.25}"></i>`)}</div>${axis(24)}
        <div class="m sm total">${hits.length ? `${plural(hits.length, '{n} passage in 24 h', '{n} passages in 24 h')}${hits.length > 2 && bars[top] > 1 ? `, ${t('mostly around {hour}', { hour: hourText(from + (top + 0.5) * HOUR) })}` : ''}` : t('No one in 24 h')}</div>` : wait(p, 140)}`,
  };
};
/* A door, a window, a leak…: when it was open (or active) today */
export const contactWindow: Draw = (p, st) => {
  const runs = stretches(p._hist || [], startOfDay(new Date()).getTime(), Date.now()).filter((x) => x.s === 'on'), on = stateLabel(p._hass, { ...st, state: 'on' });
  return {
    sub: isUnavailable(st) ? undefined : t('for {time}', { time: lasting(st) }),
    body: html`<div class="say words">${stateLabel(p._hass, st)}</div>${p._hist ? html`<div class="line sb"><h4>${t('day|Today')}</h4><span class="m sm">${runs.length ? `${on} · ${plural(runs.length, 'once', '{n} times')}, ${Math.max(1, Math.round(total(runs)))} min` : ''}</span></div>
      ${ribbon(runs.map((x) => ({ ...x, color: 'var(--_heatG)' })))}` : wait(p, 90)}`,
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
  const words = hvacActionText(a.hvac_action) || stateText(st.state) || st.state;
  return {
    sub: [words, now != null ? t('currently {temp}°', { temp: num(now, 1) }) : '', a.current_humidity != null ? pct(num(a.current_humidity, 0)) : ''].filter(Boolean).join(' · '), cls: cool ? 'cools' : '',
    body: html`<div class="pillow ${busy ? 'busy' : ''}">${target != null ? html`<button class="rb" data-step="-${step}" aria-label=${t('Lower')} @click=${move(-step)}>${icon('mdi:minus')}</button>` : ''}<div class="aim ${target == null ? 'text' : ''}">${asked}</div>
        ${target != null ? html`<button class="rb" data-step=${step} aria-label=${t('Raise')} @click=${move(step)}>${icon('mdi:plus')}</button>` : ''}</div>
      ${heatCurve(p, st, cool)}
      ${a.hvac_modes?.length ? html`<div class="seg first" role="group" aria-label=${t('Mode')}>${a.hvac_modes.map((m: string) => html`<button class=${m === st.state ? 'on' : ''} data-hvac=${m} aria-pressed=${String(m === st.state)} @click=${() => p.call('climate', 'set_hvac_mode', { hvac_mode: m })}>${icon((HVAC_MODES[m] || [])[1] || 'mdi:thermostat')}${HVAC_MODES[m] ? t(HVAC_MODES[m][0]) : m}</button>`)}</div>` : ''}
      ${a.preset_modes?.length ? html`<div class="seg" role="group" aria-label=${t('Preset')}>${a.preset_modes.map((m: string) => html`<button class=${m === a.preset_mode ? 'on' : ''} data-preset=${m} aria-pressed=${String(m === a.preset_mode)} @click=${() => p.call('climate', 'set_preset_mode', { preset_mode: m })}>${presetText(m)}</button>`)}</div>` : ''}`,
  };
};

const heatCurve = (p: GlassPopup, st: HassEntity, cool: boolean): TemplateResult => {
  const all: Heat[] | undefined = p._ui.heat, head = html`<div class="line sb head2"><h4>${t('Temperature')}</h4>${ranges(p)}</div>`;
  const end = p._ui.to || Date.now(), from = end - p._range * HOUR, is = (all || []).filter((x) => x.is !== undefined).map((x) => ({ t: x.t, v: x.is! }));
  if (is.length < 2) return html`${head}<div class="center m sm" style="height:148px;display:grid;place-items:center">${all ? t('No history yet') : t('Loading…')}</div>`;
  const live = st.attributes.current_temperature, temps = placed(averages(is, from, end, SLOTS), 100, live != null ? Number(live) : is[is.length - 1].v), at = (time: number) => ((time - from) / (end - from)) * 100;
  const asks = (all || []).map((x, i, l) => ({ a: Math.max(0, at(x.t)), b: Math.min(100, l[i + 1] ? at(l[i + 1].t) : 100), v: x.asked })).filter((x) => x.b > x.a);
  const every = [...temps.map(([, v]) => v), ...asks.flatMap((x) => (x.v === undefined ? [] : [x.v]))], lo = Math.min(...every), hi = Math.max(...every), y = (v: number) => (hi === lo ? 50 : 92 - ((v - lo) / (hi - lo)) * 84);
  const dots = temps.map(([x, v]): Dot => [x, y(v)]), line = path(dots), hot = spans(all || [], from, end), x = p._ui.x ?? 100;
  /* One line for the setpoint, in steps; it stops where the thermostat was off */
  let pen = false;
  const dashed = asks.map((s) => { if (s.v === undefined) { pen = false; return ''; } const d = `${pen ? 'L' : 'M'}${s.a.toFixed(2)} ${y(s.v).toFixed(2)}H${s.b.toFixed(2)}`; pen = true; return d; }).join('');
  const here = asks.find((s) => x >= s.a && x <= s.b)?.v ?? undefined, deg = (v: number) => `${num(v, 1)}°`, time = x >= 99.5 ? t('weather|Now') : whenText(from + (x / 100) * (end - from), p._range > 24);
  const text = here !== undefined ? t('{temp} measured, {asked} asked', { temp: deg(heightAt(temps, x)), asked: deg(here) }) : t('{temp} measured', { temp: deg(heightAt(temps, x)) });
  const color = cool ? 'var(--_coolG)' : 'var(--_heatG)';
  return html`${head}<div class="sm m told"><b>${time}</b> ${text}</div>
    ${readable(p, dots, 130, `${time}, ${text}`, t('Temperature'), svg`<defs><linearGradient id="warm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color=${color} stop-opacity=".75"/><stop offset="1" stop-color=${color} stop-opacity=".08"/></linearGradient>${svg`<clipPath id="busy">${hot.map((h) => svg`<rect x=${at(h.from)} y="0" width=${Math.max(0.4, at(h.to) - at(h.from))} height="100"/>`)}</clipPath>`}</defs>
      ${hot.length ? svg`<path d="${line}L100 100L0 100Z" fill="url(#warm)" clip-path="url(#busy)"/>` : nothing}${svg`<path d=${dashed} fill="none" stroke="var(--_muted)" stroke-width="1.5" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/><path d=${line} fill="none" stroke="var(--_text)" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>`}`)}${axis(p._range)}
    <div class="legend"><span><i></i>${t('Measured')}</span>${dashed ? html`<span><i class="da"></i>${t('Asked')}</span>` : ''}${hot.length ? html`<span><i class="ho" style="background:${color}"></i>${hvacActionText(cool ? 'cooling' : 'heating')}</span>` : ''}</div>`;
};

export const READINGS_CSS = `
    .read{align-items:end;flex-wrap:wrap;gap:4px 14px;margin-bottom:30px}.read>:last-child{padding-bottom:8px;font-size:14px}.read .huge{font-size:min(68px,17vw);letter-spacing:-3px;white-space:nowrap}.words{margin:4px 0 20px;font-size:30px}.mid2{justify-content:center;margin-top:12px}
    .tag{position:absolute;width:120px;font-size:13px;font-weight:700;white-space:nowrap;pointer-events:none}
    .columns{display:flex;align-items:end;gap:4px;height:120px}.columns i{flex:1;border-radius:5px;background:var(--_accent)}.total{margin-top:12px}
    .pillow{--c:var(--_line);display:flex;align-items:center;justify-content:space-between;width:min(100%,250px);height:72px;margin:2px auto 0;padding:0 10px;border-radius:36px;background:var(--_chip);box-shadow:inset 0 0 0 1.5px var(--c)}
    .pillow.busy{--c:color-mix(in srgb,var(--_heatG) 75%,transparent);background:radial-gradient(90% 120% at 50% 120%,color-mix(in srgb,var(--_heatG) 42%,transparent),transparent),var(--_chip);box-shadow:inset 0 0 0 1.5px var(--c),0 0 26px -12px var(--_heatG)}
    .cools .pillow.busy{--c:color-mix(in srgb,var(--_coolG) 75%,transparent);background:radial-gradient(90% 120% at 50% 120%,color-mix(in srgb,var(--_coolG) 42%,transparent),transparent),var(--_chip);box-shadow:inset 0 0 0 1.5px var(--c),0 0 26px -12px var(--_coolG)}
    .pillow .rb{width:52px;height:52px}.pillow .rb ha-icon{--mdc-icon-size:24px}.aim{flex:1;text-align:center;font-size:42px;font-weight:700;letter-spacing:-1.5px;white-space:nowrap}.aim.text{font-size:24px;letter-spacing:-.3px}
    .line.head2{margin-top:14px;align-items:center}.head2 h4{margin:0}.told{min-height:18px;margin:4px 0 10px}.told b{color:var(--_text)}
    .legend{display:flex;flex-wrap:wrap;gap:6px 16px;margin:10px 0 16px;font-size:13px;color:var(--_muted)}.legend span{display:flex;align-items:center;gap:6px}.legend i{width:16px;border-top:2.5px solid var(--_text)}.legend .da{border-top:2px dashed var(--_muted)}.legend .ho{height:12px;border:0;border-radius:4px}`;
