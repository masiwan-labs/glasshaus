import type { ActionConfig, Hass, HassEntity } from '../types.ts';
import { adviceIcon, airAlert, houseAir, isOutside } from './air.ts';
import { ageOf, ALERT_BIN, isDoorbell, OPENING } from './alerts.ts';
import { findAppliances, KIND_ICON, mainEntity, phaseOf, plain, statusOf, type Appliance } from './appliances.ts';
import { checkup } from './checkup.ts';
import { areaOf, visible } from './editor.ts';
import { findThermostats, isHeating, isOn, isReachable, modeOf, defaultTemperatures } from './heating.ts';
import { language, pct, plural, t } from './i18n.ts';
import { houseSettings } from './settings.ts';
import { clockText, domainOf } from './utils.ts';
import { vacuumParts, wearsOf } from './vacuum.ts';
/* ------------------------------------------------------------------ */
/* The summary of the day                                              */
/* ------------------------------------------------------------------ */
/* What matters now, in a few words, under the greeting of the Header card. No artificial intelligence: each rule below looks at
   the house and offers a sentence when it has something to say; the sentences are then sorted (danger, to do now, today, good to know).
   Tested by scripts/test-summary.ts. */

export type Tone = 'danger' | 'now' | 'day' | 'info' | 'calm';
export interface Sentence { /** What it is about (an entity most often): told once */ id: string; rule: string; tone: Tone; icon: string; text: string; action?: ActionConfig;
  /** The same text in pieces: true = a detail (when, how long ago), shown in grey */ parts: [string, boolean][];
  /** The entities it talks about, and why they matter now: an Alerts card that shows them gives the reason itself */ about?: string[]; reason?: string }

/** The subjects that can be chosen (summary_topics); dangers are always told */
export const TOPICS = ['weather', 'security', 'comfort', 'appliances', 'calendar', 'transport', 'upkeep'] as const;
export type Topic = (typeof TOPICS)[number];

export interface Forecast { datetime: string; condition?: string; temperature?: number; templow?: number; wind_speed?: number }
export interface SummaryEvent { summary: string; start: Date; end: Date; allDay: boolean; bin: boolean; entity?: string }
/** What the states don't say: read by src/cards/header/facts.ts */
export interface Facts { weather?: string; hourly: Forecast[]; daily: Forecast[]; events: SummaryEvent[]; todos: { summary: string; due: string; entity: string }[] }
export const NO_FACTS: Facts = { hourly: [], daily: [], events: [], todos: [] };
export interface SummaryOptions {
  topics?: Topic[];
  /** Is this alert already on the page, in an Alerts card? */
  told?: (id: string) => boolean;
  /** Called when the past of an appliance has been read */
  changed?: () => void;
  now?: Date;
}

const RANK: Record<Tone, number> = { danger: 0, now: 1, day: 2, info: 3, calm: 4 };
const HOUR = 3600e3;
const WET = /rain|pour|hail/, SNOW = /snow/;
const AWAY_WIND = 50; // km/h, for an awning
const cap = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1);
const uncap = (s: string) => (/^.\p{Lu}/u.test(s) ? s : s.charAt(0).toLocaleLowerCase() + s.slice(1)); // "TV stand" keeps its capitals
const nameOf = (st: HassEntity): string => String(st.attributes.friendly_name || st.entity_id);
const degrees = (n: number): string => `${String(Math.round(n)).replace('-', '−')}°`;
/** "15 h", "16 h 30" in French, "15:00" elsewhere */
const at = (d: Date): string => (language() === 'fr' ? `${d.getHours()} h${d.getMinutes() ? ` ${String(d.getMinutes()).padStart(2, '0')}` : ''}` : clockText(d));

/* French says "la fenêtre", "le velux", and agrees the rest with it: known words only, any other name is written as it is, in a sentence without agreement */
const FEMININE = /^(fenetre|porte|baie|lucarne|trappe|barriere|serrure)\b/, MASCULINE = /^(velux|portail|garage|portillon|refrigerateur|frigo|congelateur|verrou)\b/;
const called = (name: string): { name: string; gender: '' | 'f' | 'm' } => {
  if (language() !== 'fr') return { name, gender: '' };
  const p = plain(name);
  if (FEMININE.test(p)) return { name: `la ${uncap(name)}`, gender: 'f' };
  return MASCULINE.test(p) ? { name: `le ${uncap(name)}`, gender: 'm' } : { name, gender: '' };
};
const openText = (st: HassEntity): string => {
  const { name, gender } = called(nameOf(st));
  return gender === 'f' ? t('f|{name} is open', { name }) : gender === 'm' ? t('m|{name} is open', { name }) : t('summary|{name} is open', { name });
};
const unlockedText = (st: HassEntity): string => {
  const { name, gender } = called(nameOf(st));
  return gender === 'f' ? t('f|{name} is not locked', { name }) : gender === 'm' ? t('m|{name} is not locked', { name }) : t('{name} is not locked', { name });
};
const machineName = (a: Appliance): string => (a.kind === 'washer' ? t('the washing machine') : a.kind === 'dryer' ? t('the dryer') : a.kind === 'dishwasher' ? t('the dishwasher') : a.name);
const agoText = (minutes: number): string => (minutes < 50 ? `${Math.max(1, minutes < 5 ? Math.round(minutes) : Math.round(minutes / 5) * 5)} min` : minutes < 90 ? t('ago|an hour') : `${Math.round(minutes / 60)} h`);

const celsius = (v: unknown, unit: unknown): number => { const n = v == null || v === '' ? NaN : Number(v); return String(unit).includes('F') ? ((n - 32) * 5) / 9 : n; };
const kmh = (v: unknown, unit: unknown): number => { const n = v == null ? NaN : Number(v); return unit === 'm/s' ? n * 3.6 : unit === 'mph' ? n * 1.609 : unit === 'kn' ? n * 1.852 : n; };
const watts = (st: HassEntity): number => Number(st.state) * (st.attributes.unit_of_measurement === 'kW' ? 1000 : 1);
const median = (list: number[]): number => { const s = list.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

const FREEZER = /\b(freezer|congelateur|gefrier\w*|tiefkuhl\w*|congelador)\b/, FRIDGE = /\b(fridge|refrigerator|refrigerateur|frigo|kuhlschrank|nevera|frigorifico)\b/;
const SETPOINT = /\b(target|set|setpoint|setting|consigne|soll|zieltemperatur|objetivo)\b/;
const OVEN = /\b(oven|backofen|horno)\b/, OVEN_FR = /\bfour\b/;
const SHUTTER = /\b(shutters?|volets?|rollladen|rolladen|jalousie\w*|persianas?)\b/;
const GRID = /\b(grid|reseau|linky|netz|red electrica)\b/, EXPORT = /\b(export\w*|injection|einspeisung|vertido)\b/, SOLAR = /\b(solar\w*|solaire|pv|photovolta\w*)\b/;

/* In the texts, ‹…› marks the detail: "The washing machine finished ‹20 min ago›" */
export const pieces = (marked: string): [string, boolean][] => marked.split(/(‹[^›]*›)/).filter(Boolean).map((s) => (/^‹.*›$/.test(s) ? [s.slice(1, -1), true] : [s, false]));
const flat = (marked: string): string => marked.replace(/[‹›]/g, '');

const calm = (): Sentence => ({ id: 'calm', rule: 'calm', tone: 'calm', icon: 'mdi:check-circle-outline', text: t('All is quiet at home'), parts: pieces(t('All is quiet at home')) });

/** What the rest of the page says */
export interface Around { /** Does an Alerts card show it, with its reason? */ explained: (id: string, by?: string) => boolean; /** Is there an alert in the house? */ alert: () => boolean; /** Is this machine in the live pill? */ pill: (id: string) => boolean }
/** Why the entities of the summary matter now: the first reason wins, as in the sentences */
export const reasonsIn = (list: Sentence[]): Map<string, string> => {
  const out = new Map<string, string>();
  list.forEach((s) => s.about?.forEach((id) => { if (s.reason && !out.has(id)) out.set(id, s.reason); }));
  return out;
};
/** The summary without what the page already says elsewhere; never "all is quiet" beside an alert */
export const beside = (list: Sentence[], a: Around): Sentence[] => {
  const elsewhere = (s: Sentence) => (!!s.about?.length && s.about.every((id) => a.explained(id, s.action?.entity))) || (['appliance-end', 'appliance-trouble'].includes(s.rule) && a.pill(s.id));
  const left = list.filter((s) => s.tone !== 'calm' && !elsewhere(s));
  return left.length || list.some((s) => !['calm', 'appliance-end'].includes(s.rule)) || a.alert() ? left : [calm()];
};

export const summary = (hass: Hass, facts: Facts = NO_FACTS, o: SummaryOptions = {}): Sentence[] => {
  const now = o.now || new Date(), H = now.getHours(), told = o.told || (() => false);
  const topic = (x: Topic) => !o.topics?.length || o.topics.includes(x);
  const out: Sentence[] = [];
  const say = (rule: string, tone: Tone, icon: string, text: string, id = rule, action?: ActionConfig, why?: { about: string[]; reason: string }) => { if (!out.some((s) => s.id === id)) out.push({ id, rule, tone, icon, text: flat(cap(text)), parts: pieces(cap(text)), action, ...why }); };
  const more = (entity: string): ActionConfig => ({ action: 'more-info', entity });

  /* ---------------- The house ---------------- */
  const every = Object.values(hass.states).filter((st) => visible(hass, st.entity_id)), all = every.filter(isReachable);
  const words = (st: HassEntity) => plain(`${st.entity_id.split('.')[1]} ${nameOf(st)}`);
  const of = (domain: string, classes?: string[]) => all.filter((st) => domainOf(st.entity_id) === domain && (!classes || classes.includes(st.attributes.device_class)));
  const isOpening = (st: HassEntity) => domainOf(st.entity_id) === 'binary_sensor' && OPENING.has(st.attributes.device_class) && !isDoorbell(st.entity_id, st.attributes);
  const isGate = (st: HassEntity) => domainOf(st.entity_id) === 'cover' && ['garage', 'gate'].includes(st.attributes.device_class);
  const open = all.filter((st) => isOpening(st) && st.attributes.device_class !== 'garage_door' && st.state === 'on');
  const because = (reason: string, list = open) => ({ about: list.map((st) => st.entity_id), reason });
  const windows = open.every((st) => st.attributes.device_class === 'window');
  const left = open.length > 1 ? (windows ? t('{n} windows are open', { n: open.length }) : t('{n} doors and windows are open', { n: open.length })) : open.length ? openText(open[0]) : '';
  const gates = all.filter((st) => isGate(st) && ['open', 'opening', 'closing'].includes(st.state)).concat(all.filter((st) => isOpening(st) && st.attributes.device_class === 'garage_door' && st.state === 'on'));
  const locks = of('lock'), unlocked = locks.filter((st) => ['unlocked', 'open'].includes(st.state));
  const alarm = of('alarm_control_panel')[0];
  const people = every.filter((st) => domainOf(st.entity_id) === 'person');
  const away = people.length > 0 && people.every((st) => isReachable(st) && st.state !== 'home');
  const thermostats = findThermostats(hass).map((id) => hass.states[id]).filter(isOn);
  const appliances = topic('appliances') ? findAppliances(hass).map((a) => ({ a, id: mainEntity(a), s: statusOf(hass, a, o.changed, +now) })) : [];

  /* ---------------- The weather ---------------- */
  const w = facts.weather ? hass.states[facts.weather] : undefined, weather = isReachable(w) ? w : undefined;
  const unit = weather?.attributes.temperature_unit || hass.config?.unit_system?.temperature;
  const c = (v: unknown) => celsius(v, unit);
  const outside = c(weather?.attributes.temperature);
  const inside = median([...of('climate').map((st) => celsius(st.attributes.current_temperature, hass.config?.unit_system?.temperature)),
    ...of('sensor', ['temperature']).filter((st) => areaOf(hass, st.entity_id) && !isOutside(hass, st.entity_id)).map((st) => celsius(st.state, st.attributes.unit_of_measurement))].filter((v) => v > 5 && v < 45));
  const ahead = (re: RegExp, hours: number) => facts.hourly.find((f) => re.test(f.condition || '') && +new Date(f.datetime) > +now && +new Date(f.datetime) - +now < hours * HOUR);
  const tomorrowDate = new Date(now); tomorrowDate.setDate(now.getDate() + 1);
  const today = facts.daily.find((f) => sameDay(new Date(f.datetime), now)), tomorrow = facts.daily.find((f) => sameDay(new Date(f.datetime), tomorrowDate));
  const when = (f: Forecast) => at(new Date(f.datetime));
  const seeWeather = weather && more(weather.entity_id);
  const rain = weather && ahead(WET, 9), snow = weather && ahead(SNOW, 9);
  const raining = !!weather && WET.test(weather.state), snowing = !!weather && SNOW.test(weather.state);

  /* ---------------- 1. Danger ---------------- */
  of('binary_sensor').filter((st) => st.state === 'on' && ALERT_BIN[st.attributes.device_class]?.[0] === 'critical' && !told(st.entity_id)).forEach((st) => {
    const [, title, icon] = ALERT_BIN[st.attributes.device_class];
    say('detector', 'danger', icon, `${t(title)}${t(': ')}${nameOf(st)}`, st.entity_id, more(st.entity_id));
  });
  if (alarm?.state === 'triggered') say('alarm', 'danger', 'mdi:alarm-light', t('The alarm is going off'), alarm.entity_id, more(alarm.entity_id));
  locks.filter((st) => st.state === 'jammed' && !told(st.entity_id)).forEach((st) => say('jammed', 'danger', 'mdi:lock-alert', t('{name} is jammed', { name: nameOf(st) }), st.entity_id, more(st.entity_id)));
  of('sensor', ['temperature']).forEach((st) => {
    const p = words(st), limit = SETPOINT.test(p) ? NaN : FREEZER.test(p) ? -10 : FRIDGE.test(p) ? 9 : NaN, v = celsius(st.state, st.attributes.unit_of_measurement);
    if (v > limit) say('fridge', 'danger', 'mdi:fridge-alert-outline', t('{name} is at {value}', { name: called(nameOf(st)).name, value: degrees(Number(st.state)) }), st.entity_id, more(st.entity_id));
  });

  /* ---------------- 2. To do now ---------------- */
  if (topic('weather') && weather) {
    const storm = /lightning/.test(weather.state) ? undefined : ahead(/lightning/, 6);
    const wind = Math.max(kmh(weather.attributes.wind_speed, weather.attributes.wind_speed_unit) || 0, ...facts.hourly.filter((f) => Math.abs(+new Date(f.datetime) - +now) < 3 * HOUR).map((f) => kmh(f.wind_speed, weather.attributes.wind_speed_unit) || 0));
    const awning = of('cover', ['awning']).find((st) => st.state === 'open');
    if (awning && (storm || /lightning/.test(weather.state) || wind >= AWAY_WIND)) {
      say('awning', 'now', 'mdi:weather-lightning-rainy', storm ? t('Storm from {time}, and the awning is out', { time: when(storm) }) : wind >= AWAY_WIND ? t('Strong wind, and the awning is out') : t('There is a storm, and the awning is out'), awning.entity_id, more(awning.entity_id));
    }
    if (open.length && (raining || snowing || rain || snow)) {
      const text = raining ? t('It is raining, and {what}', { what: left }) : snowing ? t('It is snowing, and {what}', { what: left })
        : rain ? t('Rain from {time}, and {what}', { time: when(rain), what: left }) : t('Snow from {time}, and {what}', { time: when(snow!), what: left });
      say('rain-window', 'now', raining || rain ? 'mdi:weather-rainy' : 'mdi:weather-snowy', text, open[0].entity_id, more(open[0].entity_id),
        because(raining ? t('It is raining') : snowing ? t('It is snowing') : rain ? t('Rain from {time}', { time: when(rain) }) : t('Snow from {time}', { time: when(snow!) })));
    }
  }
  if (away && topic('security')) {
    const nobody = (what: string) => t('Nobody is home, and {what}', { what });
    if (open.length) say('away-window', 'now', 'mdi:window-open-variant', nobody(left), open[0].entity_id, more(open[0].entity_id), because(t('Nobody is home')));
    const oven = all.find((st) => ['sensor', 'switch', 'binary_sensor'].includes(domainOf(st.entity_id)) && !st.attributes.unit_of_measurement && !['door', 'problem', 'opening', 'connectivity', 'lock'].includes(st.attributes.device_class)
      && (OVEN.test(words(st)) || (language() === 'fr' && OVEN_FR.test(words(st)))) && (domainOf(st.entity_id) === 'sensor' ? phaseOf(st.state) === 'running' : st.state === 'on' && !/\b(light|lampe|lumiere|luz|licht|lock)\b/.test(words(st))));
    if (oven) say('away-oven', 'now', 'mdi:stove', nobody(t('the oven is on')), oven.entity_id, more(oven.entity_id));
    if (unlocked.length) say('away-lock', 'now', 'mdi:lock-open-variant-outline', nobody(unlockedText(unlocked[0])), unlocked[0].entity_id, more(unlocked[0].entity_id), because(t('Nobody is home'), unlocked));
    if (alarm?.state === 'disarmed') say('away-alarm', 'now', 'mdi:shield-off-outline', nobody(t('the alarm is off')), alarm.entity_id, more(alarm.entity_id));
    const lights = of('light').filter((st) => st.state === 'on' && !Array.isArray(st.attributes.entity_id));
    if (lights.length) say('away-lights', 'now', 'mdi:lightbulb-on-outline', nobody(plural(lights.length, '{n} light is on', '{n} lights are on')), lights[0].entity_id, more(lights[0].entity_id));
  }
  if (topic('comfort')) {
    const warm = thermostats.find((st) => isHeating(st) && modeOf(st, {}, defaultTemperatures(hass)) === 'comfort');
    if (away && warm) say('away-heating', 'now', 'mdi:radiator', t('Nobody is home, and {what}', { what: t('the heating is set to Comfort') }), warm.entity_id, more(warm.entity_id));
    /* Heating with the window open: in the cold, a thermostat that rests for a moment counts too */
    const wasted = open.map((x) => [x, thermostats.find((st) => st.state !== 'cool' && st.attributes.hvac_action !== 'cooling' && (isHeating(st) || outside < 16) && !!areaOf(hass, st.entity_id) && areaOf(hass, st.entity_id) === areaOf(hass, x.entity_id))] as const).find(([, st]) => st);
    if (wasted) say('heating-window', 'now', 'mdi:radiator', t('The heating is on, and {what}', { what: openText(wasted[0]) }), wasted[0].entity_id, more(wasted[1]!.entity_id), because(t('The heating is on'), [wasted[0]]));
  }
  if (topic('security')) {
    const gate = gates.find((st) => ageOf(st) >= 10 && !told(st.entity_id));
    if (gate) say('garage', 'now', 'mdi:garage-open', gate.attributes.device_class === 'gate' ? t('The gate is still open') : t('The garage door is still open'), gate.entity_id, more(gate.entity_id));
    if (H >= 21 || H < 5) {
      const lock = unlocked.find((st) => !told(st.entity_id));
      if (lock) say('night-lock', 'now', 'mdi:lock-open-variant-outline', unlockedText(lock), lock.entity_id, more(lock.entity_id));
      if (open.length && outside < 15 && !open.every((st) => told(st.entity_id))) say('night-window', 'now', 'mdi:window-open-variant', left, open[0].entity_id, more(open[0].entity_id));
    }
  }
  if (topic('comfort')) {
    houseAir(hass).rooms.forEach((r) => {
      const advice = airAlert(r), id = advice?.because?.entity;
      if (!advice || !id || !['open', 'brief', 'leave'].includes(advice.kind) || told(id)) return;
      say('air', advice.kind === 'leave' ? 'danger' : 'now', adviceIcon(advice.kind), advice.kind === 'leave' ? t('Carbon monoxide, open the windows and get out') : t('{room}: the air is stale, open the window', { room: r.room.name }), id, more(id));
    });
    if (open.length && outside >= 28 && outside > inside + 1) say('hot-outside', 'now', 'mdi:sun-thermometer-outline', t('It is hotter outside, and {what}', { what: left }), open[0].entity_id, more(open[0].entity_id), because(t('It is hotter outside')));
    if (!open.length && H >= 18 && inside >= 25 && outside <= inside - 2) say('cool-outside', 'now', 'mdi:window-open-variant', t('{value} outside: you can open the windows', { value: degrees(Number(weather!.attributes.temperature)) }), 'cool-outside', seeWeather);
    const shutters = of('cover').filter((st) => st.state === 'open' && (['shutter', 'blind', 'shade'].includes(st.attributes.device_class) || (!st.attributes.device_class && SHUTTER.test(words(st)))));
    if (H >= 7 && H < 15 && c(today?.temperature) >= 30 && shutters.length) say('heatwave', 'now', 'mdi:sun-thermometer-outline', t('{value} this afternoon: remember to close the shutters', { value: degrees(today!.temperature!) }), shutters[0].entity_id, more(shutters[0].entity_id));
  }
  const calendar = topic('calendar');
  const timed = facts.events.filter((e) => !e.bin && !e.allDay && e.start > now).sort((a, b) => +a.start - +b.start);
  const see = (e: { entity?: string }) => (e.entity ? more(e.entity) : undefined);
  const key = (e: SummaryEvent) => `event|${e.summary}|${+e.start}`;
  if (calendar) {
    if (timed[0] && +timed[0].start - +now <= HOUR) say('event-soon', 'now', 'mdi:calendar-clock-outline', t('{event} ‹in {n} min›', { event: timed[0].summary, n: Math.max(1, Math.round((+timed[0].start - +now) / 60e3)) }), key(timed[0]), see(timed[0]));
    const bin = H >= 17 && facts.events.find((e) => e.bin && sameDay(e.start, tomorrowDate));
    if (bin) say('bins', 'now', 'mdi:trash-can-outline', t('Bins to take out tonight'), 'bins', see(bin));
  }
  appliances.filter((m) => m.s.phase === 'attention').forEach((m) => say('appliance-trouble', 'now', 'mdi:alert-circle-outline', t('{name} needs you', { name: machineName(m.a) }), m.id, more(m.id)));
  const vacuums = topic('appliances') ? of('vacuum') : [];
  vacuums.filter((st) => st.state === 'error').forEach((st) => say('robot-stuck', 'now', 'mdi:robot-vacuum-alert', t('The robot vacuum is stuck'), st.entity_id, more(st.entity_id)));

  /* ---------------- 3. Today ---------------- */
  appliances.filter((m) => m.s.phase === 'done' && m.s.endedAt && +now - m.s.endedAt < 3 * HOUR)
    .forEach((m) => say('appliance-done', 'day', KIND_ICON[m.a.kind], t('{name} finished ‹{ago} ago›', { name: machineName(m.a), ago: agoText((+now - m.s.endedAt!) / 60e3) }), m.id, more(m.id)));
  if (topic('transport')) of('binary_sensor').filter((st) => st.entity_id.startsWith('binary_sensor.idfm_') && st.state === 'on' && !told(st.entity_id)).forEach((st) => say('traffic', 'day', 'mdi:train-variant', t('{name}: traffic disrupted', { name: nameOf(st) }), st.entity_id, more(st.entity_id)));
  if (topic('weather') && !raining && !snowing) {
    if (rain) say('rain', 'day', 'mdi:weather-rainy', t('Rain from {time}', { time: when(rain) }), 'rain', seeWeather);
    if (snow) say('snow', 'day', 'mdi:weather-snowy', t('Snow from {time}', { time: when(snow) }), 'snow', seeWeather);
  }
  if (calendar) {
    if (timed[0] && sameDay(timed[0].start, now)) say('event', 'day', 'mdi:calendar-blank-outline', t('{event} ‹at {time}›', { event: timed[0].summary, time: at(timed[0].start) }), key(timed[0]), see(timed[0]));
    const whole = facts.events.find((e) => !e.bin && e.allDay && e.start <= now && e.end > now);
    if (whole) say('all-day', 'day', /anniv|birthday|geburtstag|cumple/i.test(whole.summary) ? 'mdi:cake-variant-outline' : 'mdi:calendar-star', t('{event}‹, today›', { event: whole.summary }), key(whole), see(whole));
    const due = facts.todos.filter((x) => { const d = /^\d{4}-\d\d-\d\d$/.test(x.due) ? new Date(`${x.due}T00:00`) : new Date(x.due); return d < now || sameDay(d, now); });
    if (due.length) say('tasks', 'day', 'mdi:checkbox-marked-circle-outline', due.length > 1 ? t('{n} things to do today', { n: due.length }) : t('To do today: {task}', { task: uncap(due[0].summary) }), 'tasks', more(due[0].entity));
  }
  if (H >= 20) {
    if (topic('weather') && tomorrow) {
      if (c(tomorrow.templow) <= 0) say('frost', 'day', 'mdi:snowflake', t('Tomorrow, frost in the morning: {value}', { value: degrees(tomorrow.templow!) }), 'frost', seeWeather);
      const gap = c(tomorrow.temperature) - c(today?.temperature), shown = Math.round(Math.abs(Number(tomorrow.temperature) - Number(today?.temperature)));
      if (Math.abs(gap) >= 7) say('change', 'day', gap < 0 ? 'mdi:thermometer-minus' : 'mdi:thermometer-plus', gap < 0 ? t('Tomorrow, {n}° colder than today', { n: shown }) : t('Tomorrow, {n}° warmer than today', { n: shown }), 'change', seeWeather);
    }
    const early = calendar && timed.find((e) => sameDay(e.start, tomorrowDate));
    if (early) say('event-tomorrow', 'day', 'mdi:calendar-arrow-right', t('Tomorrow, {event} ‹at {time}›', { event: early.summary, time: at(early.start) }), key(early), see(early));
  }
  /* "Doors and windows closed" (not the shutters) only when it is certain: every sensor answers, and nothing is open, not even for a minute */
  const ways = every.filter((st) => isOpening(st) || isGate(st) || domainOf(st.entity_id) === 'lock');
  if (topic('security') && H >= 21 && ways.length && ways.every((st) => ['off', 'closed', 'locked'].includes(st.state))) say('closed', 'day', 'mdi:shield-check-outline', t('Doors and windows closed'));

  /* ---------------- 4. Good to know ---------------- */
  appliances.filter((m) => m.s.phase === 'running' && m.s.endsAt).forEach((m) => {
    const end = new Date(m.s.endsAt!); end.setMinutes(Math.round(end.getMinutes() / 5) * 5);
    say('appliance-end', 'info', KIND_ICON[m.a.kind], t('{name} ends ‹around {time}›', { name: machineName(m.a), time: at(end) }), m.id, more(m.id));
  });
  if (topic('appliances') && H >= 9 && H < 17) {
    /* Sent to the grid: a sensor of its own, or the grid's one below zero, while the panels produce */
    const power = of('sensor', ['power']), sun = power.some((st) => SOLAR.test(words(st)) && watts(st) >= 1000);
    const sent = sun ? power.map((st) => [st, EXPORT.test(words(st)) ? watts(st) : GRID.test(words(st)) ? -watts(st) : 0] as const).find(([, v]) => v >= 1000) : undefined;
    if (sent) say('solar', 'info', 'mdi:solar-power-variant-outline', t('Solar surplus of {value}: a good time to run a machine', { value: `${(Math.round(sent[1] / 100) / 10).toLocaleString(language())} kW` }), sent[0].entity_id, more(sent[0].entity_id));
  }
  if (topic('upkeep')) {
    const { low, silent } = checkup(hass, { ignored: houseSettings().ignored });
    if (low.length && !told(low[0].entity)) say('batteries', 'info', 'mdi:battery-alert-variant-outline', low.length > 1 ? plural(low.length, '{n} battery to change', '{n} batteries to change') : t('Battery to change: {name}', { name: low[0].name }), low[0].entity, more(low[0].entity));
    if (silent.length && !told(silent[0].entity)) say('silent', 'info', 'mdi:lan-disconnect', silent.length > 1 ? plural(silent.length, '{n} device no longer answers', '{n} devices no longer answer') : t('{name} no longer answers', { name: silent[0].name }), silent[0].entity, more(silent[0].entity));
  }
  if (topic('upkeep')) of('vacuum').filter((st) => wearsOf(hass, vacuumParts(hass, st.entity_id)).some((p) => p.due)).forEach((st) => say('robot-wear', 'info', 'mdi:robot-vacuum', t('A part of the robot vacuum needs replacing'), st.entity_id, more(st.entity_id)));
  if (topic('comfort')) {
    const damp = of('sensor', ['humidity']).find((st) => Number(st.state) >= 70 && !!hass.areas?.[areaOf(hass, st.entity_id) || ''] && !isOutside(hass, st.entity_id) && !FRIDGE.test(words(st)));
    if (damp) say('damp', 'info', 'mdi:water-percent', t('{room}: damp air, {value}', { room: hass.areas![areaOf(hass, damp.entity_id)!].name, value: pct(Math.round(Number(damp.state))) }), damp.entity_id, more(damp.entity_id));
  }
  if (topic('weather') && H >= 5 && H < 11 && today?.temperature != null) say('high', 'info', 'mdi:thermometer', t('High of {value} ‹today›', { value: degrees(today.temperature) }), 'high', seeWeather);
  if (topic('upkeep') && hass.user?.is_admin) {
    /* Home Assistant files updates among the settings: they are not "visible" like the others */
    const updates = Object.values(hass.states).filter((st) => domainOf(st.entity_id) === 'update' && st.state === 'on' && !hass.entities?.[st.entity_id]?.hidden);
    if (updates.length) say('updates', 'info', 'mdi:package-up', plural(updates.length, '{n} update available', '{n} updates available'), updates[0].entity_id, updates.length > 1 ? { action: 'navigate', navigation_path: '/config/updates' } : more(updates[0].entity_id));
  }

  if (!out.length) return [calm()];
  /* What another sentence already says, or what a danger makes out of place */
  const said = (...rules: string[]) => out.some((s) => rules.includes(s.rule)), danger = out.some((s) => s.tone === 'danger');
  const useless = (s: Sentence) => (['rain', 'snow'].includes(s.rule) && said('rain-window', 'awning')) || (s.rule === 'high' && said('heatwave')) || (s.rule === 'closed' && danger);
  return out.filter((s) => !useless(s)).map((s, i) => [s, i] as const).sort((a, b) => RANK[a[0].tone] - RANK[b[0].tone] || a[1] - b[1]).map(([s]) => s);
};
