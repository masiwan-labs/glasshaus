import { domainOf } from './domain.ts';
import type { Hass, HassEntity } from '../types.ts';
/* ------------------------------------------------------------------ */
/* Household appliances: washing machine, dryer, dishwasher…           */
/* ------------------------------------------------------------------ */
/* Finds the appliances of the house and says what each one is doing, whatever it is connected with:
   - a connected appliance (Home Connect, Miele, LG, SmartThings, Whirlpool…): its state, its remaining or end time,
     its program and its progress, found among the entities of its device;
   - a simple smart plug: a power sensor. Running above a few watts, finished once it stayed below for a few minutes;
     the time left is then estimated from the machine's past cycles.
   Used by the Appliances card and by everything that follows running appliances. */

export type ApplianceKind = 'washer' | 'dryer' | 'dishwasher' | 'oven' | 'other';
/** An appliance: its entities, by role. Only one of state, remaining, progress or power is needed. */
export interface Appliance {
  kind: ApplianceKind;
  name: string;
  /** What it is doing (sensor with words, or binary sensor "running") */
  state?: string;
  /** Time left (duration) or end time (timestamp) */
  remaining?: string;
  program?: string;
  /** 0 to 100 % */
  progress?: string;
  /** Power of its smart plug */
  power?: string;
  /** Running above this power (W) */
  threshold: number;
  /** Finished after this long below it (minutes) */
  offMinutes: number;
  image?: string;
  icon?: string;
}
export type Phase = 'running' | 'paused' | 'waiting' | 'attention' | 'done' | 'idle' | 'unknown';
export interface ApplianceStatus {
  phase: Phase;
  /** Minutes left */
  remaining?: number;
  /** The time left comes from past cycles, not from the appliance */
  estimated?: boolean;
  /** Expected end (ms) */
  endsAt?: number;
  /** 0 to 1 */
  progress?: number;
  program?: string;
  /** Start of the current cycle (ms) */
  startedAt?: number;
  /** End of the last cycle, when done (ms) */
  endedAt?: number;
}

export const DEFAULT_THRESHOLD = 5;
export const DEFAULT_OFF_MINUTES = 5;
/** A finished cycle is shown as "done" this long, when the appliance doesn't say it itself */
const DONE_FOR = 3 * 3600e3;

/** Lower case, no accents, words separated by single spaces: "Lave-linge" and "lave_linge" become "lave linge" */
export const plain = (s: unknown): string => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9%]+/g, ' ').trim();

const KINDS: [ApplianceKind, RegExp, RegExp?][] = [
  ['dishwasher', /\b(dish ?washer|lave ?vaisselle|geschirrspuler|spulmaschine|vaatwasser|lavavajillas|lavaplatos)/],
  ['washer', /\b(washing machine|washer|lave ?linge|machine a laver|waschmaschine|wasmachine|lavadora)/, /pressure|window|car washer/],
  ['dryer', /\b(tumble dryer|clothes dryer|dryer|seche ?linge|trockner|waschetrockner|wasdroger|secadora)/, /hair|towel|hand|cheveux|serviette|haar|pelo/],
];
export const kindOf = (text: string): ApplianceKind | undefined => {
  const p = plain(text);
  return KINDS.find(([, yes, no]) => yes.test(p) && !(no && no.test(p)))?.[0];
};
export const KIND_ICON: Record<ApplianceKind, string> = {
  washer: 'mdi:washing-machine', dryer: 'mdi:tumble-dryer', dishwasher: 'mdi:dishwasher', oven: 'mdi:stove', other: 'mdi:power-plug-outline',
};

/* ------------------------------------------------------------------ */
/* What a state says                                                   */
/* ------------------------------------------------------------------ */
/* Words of a plain() state, tried in this order. The same expressions are in custom_components/glasshaus/machines.py
   (Home Assistant sends the notifications): checked by scripts/check-consistency.ts. */
export const STATE_WORDS: [Phase, RegExp][] = [
  ['idle', /^(off|idle|inactive|not running|power off|poweroff|stop|stopped|none|standby|aborted|aborting|cancelled|canceled|ready|available|on|eteint|arrete|inactif|pret)$/],
  ['done', /\b(done|finish|finished|end|ended|complete|completed|termine|fini|fertig)\b/],
  ['attention', /\b(error|fault|failure|action ?required|erreur|defaut)\b/],
  ['paused', /\b(pause|paused|en pause)\b/],
  ['waiting', /\b(delay|delayed|delayedstart|delayed start|waiting|wait|programmed|scheduled|reserved|differe|attente)\b/],
  ['running', /\b(run|running|in use|busy|active|working|in progress|operating|main wash|pre ?wash|wash|washing|rinse|rinsing|spin|spinning|dry|drying|clean|cleaning|soak|soaking|steam|heat|heating|cool|cooling|cooldown|weigh|weighing|weightsensing|sensing|detecting|wrinkle ?prevent|anti ?crease|refreshing|en cours|marche|lavage|rincage|essorage|sechage)\b/],
];
export const phaseOf = (state: string | undefined): Phase => {
  const p = plain(state);
  if (!p || p === 'unknown' || p === 'unavailable') return 'unknown';
  return STATE_WORDS.find(([, re]) => re.test(p))?.[0] ?? 'unknown';
};

/** "42 min", "1:23", "1h20", 5040 s, a duration or an end time: minutes left (undefined: no time in it) */
export const minutesOf = (st: HassEntity | undefined, now = Date.now()): number | undefined => {
  if (!st || ['unknown', 'unavailable', ''].includes(st.state)) return undefined;
  const s = st.state.trim();
  if (/^\d{4}-\d\d-\d\dT?/.test(s)) {
    const at = Date.parse(s);
    return Number.isFinite(at) ? Math.max(0, (at - now) / 60e3) : undefined;
  }
  const hms = s.match(/^(\d+):(\d\d)(?::(\d\d))?$/);
  if (hms) return Number(hms[1]) * 60 + Number(hms[2]) + Number(hms[3] || 0) / 60;
  if (Number.isFinite(Number(s))) {
    const unit = String(st.attributes.unit_of_measurement || 'min').toLowerCase();
    return Number(s) * (unit === 'h' ? 60 : unit === 's' ? 1 / 60 : unit === 'ms' ? 1 / 60e3 : unit === 'd' ? 1440 : 1);
  }
  const hours = s.match(/(\d+)\s*h\D*(\d+)?/i);
  if (hours) return Number(hours[1]) * 60 + Number(hours[2] || 0);
  const mins = s.match(/(\d+)\s*m(?:in)?\b/i);
  return mins ? Number(mins[1]) : undefined;
};

/* ------------------------------------------------------------------ */
/* Finding the appliances                                              */
/* ------------------------------------------------------------------ */
type Role = 'state' | 'remaining' | 'program' | 'progress' | 'power';
const TIME_UNITS = new Set(['s', 'min', 'h', 'ms', 'd']);
/** The role of an entity in its appliance, and how sure it is (several candidates: the highest wins) */
export const roleOf = (st: HassEntity): [Role, number] | null => {
  const d = domainOf(st.entity_id);
  const p = plain(st.entity_id.split('.')[1]);
  const { device_class: dc, unit_of_measurement: unit } = st.attributes;
  if (d === 'binary_sensor') return dc === 'running' ? ['state', 2] : null;
  if (d === 'select') return /\b(active program|program|course|cycle|programme)\b/.test(p) && !/selected/.test(p) ? ['program', /active/.test(p) ? 3 : 1] : null;
  if (d !== 'sensor') return null;
  if (dc === 'power') return ['power', 1];
  if (/\b(start|elapsed|total|delay|started)\b/.test(p)) return null;
  if (unit === '%') return /\b(progress|completion|percent|percentage|avancement)\b/.test(p) ? ['progress', 1] : null;
  if (dc === 'timestamp') return /\b(finish|end|completion|remaining|ready|fin)\b/.test(p) ? ['remaining', 3] : null;
  if (dc === 'duration' || TIME_UNITS.has(unit)) return /\b(remain|remaining|left|finish|restant|reste|rest|time to end)\b/.test(p) ? ['remaining', 2] : null;
  if (unit || (dc && dc !== 'enum')) return null;
  if (/\b(remaining|time left|restant)\b/.test(p)) return ['remaining', 1];
  if (/\b(phase|step)\b/.test(p)) return null;
  if (/\b(program|programme|course|cycle)\b/.test(p)) return /\b(type|count|number|selected|id)\b/.test(p) ? null : ['program', 2];
  if (/\b(operation state|machine state|operating state)\b/.test(p)) return ['state', 5];
  if (/\b(current status|run state|status|state|etat|statut)\b/.test(p)) return ['state', /\b(job|door|child|remote|power|sub|connect|connection|wifi)\b/.test(p) ? 1 : 4];
  /* The appliance's own sensor (Miele, templates): its id is just its name */
  return kindOf(p) && p.split(' ').length <= 4 ? ['state', 3] : null;
};

const ROLE_WORDS = /\b(operation|machine state|current|run|status|state|etat|statut|remaining|time|left|finish|end|completion|restant|program|programme|course|cycle|active|progress|percent|percentage|power|puissance|consumption|plug|prise|electric)\b/g;
/** What the id says besides its role: "washing_machine_power" and "washing_machine_state" are one appliance */
const stemOf = (id: string): string => plain(id.split('.')[1]).replace(/\bwashing machine\b/, 'washingmachine').replace(ROLE_WORDS, '').replace(/\s+/g, ' ').trim();

interface Group { kind: ApplianceKind; name: string; roles: Partial<Record<Role, [string, number]>>; stem: string }
const add = (g: Group, id: string, role: Role, rank: number) => { const now = g.roles[role]; if (!now || rank > now[1]) g.roles[role] = [id, rank]; };

let cache: { entities: unknown; count: number; list: Appliance[] } | undefined;
/** The appliances of the house, found from the names of entities and devices (kept until an entity comes or goes) */
export const findAppliances = (hass: Hass): Appliance[] => {
  const count = Object.keys(hass.states).length;
  if (cache && cache.entities === hass.entities && cache.count === count) return cache.list;
  const groups = new Map<string, Group>();
  Object.keys(hass.states).sort().forEach((id) => {
    const d = domainOf(id);
    if (d !== 'sensor' && d !== 'binary_sensor' && d !== 'select') return;
    const e = hass.entities?.[id];
    if (e?.hidden || e?.entity_category === 'config') return;
    const st = hass.states[id];
    const dev = e?.device_id ? hass.devices?.[e.device_id] : undefined;
    const devName = dev?.name_by_user || dev?.name || '';
    const own = String(st.attributes.friendly_name || '');
    const kind = kindOf(devName) || kindOf(id.split('.')[1]) || kindOf(own);
    if (!kind) return;
    const role = roleOf(st);
    if (!role) return;
    const key = e?.device_id || `${kind}:${stemOf(id)}`;
    let g = groups.get(key);
    if (!g) { g = { kind, name: kindOf(devName) ? devName : '', roles: {}, stem: stemOf(id) }; groups.set(key, g); }
    add(g, id, ...role);
  });
  /* The same appliance spread over several devices (its plug, template sensors): put together when the ids say the
     same thing and nothing overlaps */
  const list: Group[] = [];
  for (const g of groups.values()) {
    const same = list.find((o) => o.kind === g.kind && o.stem === g.stem && !Object.keys(g.roles).some((r) => o.roles[r as Role]));
    if (same) { Object.assign(same.roles, g.roles); same.name ||= g.name; } else list.push(g);
  }
  const found = list.filter((g) => g.roles.state || g.roles.remaining || g.roles.progress || g.roles.power).map((g): Appliance => {
    const id = (r: Role) => g.roles[r]?.[0];
    return {
      kind: g.kind, name: shortName(g.name) || nameFrom(hass, id('state') || id('power') || id('remaining') || id('progress')!), state: id('state'), remaining: id('remaining'), program: id('program'), progress: id('progress'),
      power: id('power'), threshold: DEFAULT_THRESHOLD, offMinutes: DEFAULT_OFF_MINUTES,
    };
  });
  const rank: ApplianceKind[] = ['washer', 'dryer', 'dishwasher', 'oven', 'other'];
  found.sort((a, b) => rank.indexOf(a.kind) - rank.indexOf(b.kind) || a.name.localeCompare(b.name));
  cache = { entities: hass.entities, count, list: found };
  return found;
};

/* "Washing machine Power" and "Prise du lave-linge" → "Washing machine", "Lave-linge" */
const shortName = (full: string): string => {
  const short = full.replace(/[\s:·-]+(operation state|machine state|current status|status|state|[ée]tat|statut|power|puissance|remaining time|remaining|program|progress|smart plug|plug|prise)$/i, '')
    .replace(/^prise (connect[ée]e )?(du |de la |de l['’])?/i, '').trim();
  return short.charAt(0).toUpperCase() + short.slice(1);
};
const nameFrom = (hass: Hass, id: string): string => shortName(String(hass.states[id]?.attributes.friendly_name || id.split('.')[1].replace(/_/g, ' ')));

/** An appliance written in a card: a single entity is enough, the others are found on the same device */
export interface ApplianceConfig {
  entity?: string; name?: string; kind?: ApplianceKind; icon?: string; image?: string;
  remaining?: string; program?: string; progress?: string; threshold?: number; off_minutes?: number;
}
export const fromConfig = (hass: Hass, x: string | ApplianceConfig): Appliance => {
  const c: ApplianceConfig = typeof x === 'string' ? { entity: x } : x;
  const st = c.entity ? hass.states[c.entity] : undefined;
  const isPower = !!st && (st.attributes.device_class === 'power' || /^k?W$/.test(st.attributes.unit_of_measurement || ''));
  const role = !st || !c.entity ? 'state' : isPower ? 'power' : (roleOf(st)?.[0] ?? 'state');
  const known = findAppliances(hass).find((a) => c.entity && [a.state, a.power, a.remaining, a.progress].includes(c.entity));
  const name = c.name || known?.name || (c.entity ? nameFrom(hass, c.entity) : '');
  return {
    ...(known || {}),
    ...(c.entity ? { [role === 'program' ? 'state' : role]: c.entity } : {}),
    /* A power sensor picked by hand is the one to go by */
    ...(role === 'power' ? { state: undefined } : {}),
    ...(c.remaining ? { remaining: c.remaining } : {}), ...(c.program ? { program: c.program } : {}), ...(c.progress ? { progress: c.progress } : {}),
    kind: c.kind || known?.kind || kindOf(`${name} ${c.entity || ''}`) || 'other', name,
    threshold: c.threshold ?? DEFAULT_THRESHOLD, offMinutes: c.off_minutes ?? DEFAULT_OFF_MINUTES, image: c.image, icon: c.icon,
  };
};
export const entitiesOf = (a: Appliance): string[] => [a.state, a.remaining, a.program, a.progress, a.power].filter(Boolean) as string[];
/** The entity that says when the cycle ends: also the one whose details open, and the one a reminder watches */
export const mainEntity = (a: Appliance): string => (a.state || a.power || a.remaining || a.progress)!;

/* ------------------------------------------------------------------ */
/* Cycles                                                              */
/* ------------------------------------------------------------------ */
export interface Cycle { start: number; end?: number }
/** Cycles in a series of [time, running?] points: pauses shorter than gap (ms) belong to the cycle */
export const cyclesIn = (points: [number, boolean][], gap: number, now: number): Cycle[] => {
  const out: Cycle[] = [];
  let lastOn: number | undefined; // the end of the last "running" stretch
  points.forEach(([at, on], i) => {
    if (!on) return;
    const until = points[i + 1]?.[0] ?? now;
    const cur = out[out.length - 1];
    if (!cur || at - lastOn! > gap) { if (cur) cur.end = lastOn; out.push({ start: at }); }
    lastOn = until;
  });
  const cur = out[out.length - 1];
  if (cur && now - lastOn! > gap) cur.end = lastOn;
  return out;
};

interface Track {
  /** Current or last cycle */
  cycle?: Cycle;
  /** Last time the machine was seen running (ms) */
  lastOn?: number;
  /** Usual length of a cycle (minutes), from the past days */
  usual?: number;
  loading?: boolean;
  loaded?: boolean;
}
const tracks = new Map<string, Track>();
/** For tests: forget everything */
export const forgetCycles = () => { tracks.clear(); cache = undefined; };

/** Watts of a power sensor (kW too) */
const watts = (st: HassEntity | undefined): number => (st ? Number(st.state) * (st.attributes.unit_of_measurement === 'kW' ? 1000 : 1) : NaN);
/** Does the watched entity say "running" with this state? (null: it doesn't know) */
const runsWith = (a: Appliance, state: string, unit?: string): boolean | null => {
  if (a.state) { const p = phaseOf(state); return p === 'unknown' ? null : ['running', 'paused', 'attention'].includes(p); }
  if (a.power) { const v = Number(state) * (unit === 'kW' ? 1000 : 1); return state === '' || !Number.isFinite(v) ? null : v > a.threshold; }
  return null;
};

const load = async (hass: Hass, a: Appliance, id: string, tr: Track, done: () => void) => {
  tr.loading = true;
  const now = Date.now();
  const unit = hass.states[id]?.attributes.unit_of_measurement;
  const gap = a.state ? 60e3 : a.offMinutes * 60e3;
  try {
    const res = await hass.callWS({
      type: 'history/history_during_period', start_time: new Date(now - 10 * 3600e3).toISOString(), end_time: new Date(now).toISOString(),
      entity_ids: [id], minimal_response: true, no_attributes: true,
    });
    const points = ((res && res[id]) || []).map((p): [number, boolean | null] => [p.lu ?? p.lc ? (p.lu ?? p.lc) * 1000 : Date.parse(p.last_updated || p.last_changed), runsWith(a, String(p.s ?? p.state), unit)])
      .filter((p): p is [number, boolean] => p[1] !== null && Number.isFinite(p[0]));
    const last = cyclesIn(points, gap, now).pop();
    /* Whatever happened while loading wins */
    if (last && (!tr.cycle || last.start < tr.cycle.start)) { if (tr.cycle && !tr.cycle.end) tr.cycle.start = last.end ? tr.cycle.start : last.start; else tr.cycle = last; }
  } catch { /* no recorder: only what is seen live */ }
  if (!a.state && a.power) {
    try {
      const res = await hass.callWS({ type: 'recorder/statistics_during_period', start_time: new Date(now - 10 * 86400e3).toISOString(), statistic_ids: [id], period: '5minute', types: ['max'], units: { power: 'W' } });
      const rows = ((res && res[id]) || []) as { start: number; end: number; max?: number }[];
      const lengths = cyclesIn(rows.map((r): [number, boolean] => [r.start, (r.max ?? 0) > a.threshold]), Math.max(gap, 5 * 60e3), now)
        .filter((c) => c.end).map((c) => (c.end! - c.start) / 60e3).filter((m) => m >= 15 && m <= 480).sort((x, y) => x - y);
      if (lengths.length >= 2) tr.usual = lengths[Math.floor(lengths.length / 2)];
    } catch { /* no statistics: no estimate */ }
  }
  tr.loading = false; tr.loaded = true;
  done();
};

/** What an appliance is doing now. changed: called once its past (start, last end) has been read */
export const statusOf = (hass: Hass, a: Appliance, changed: () => void = () => {}, now = Date.now()): ApplianceStatus => {
  const st = a.state ? hass.states[a.state] : undefined;
  const power = a.power ? hass.states[a.power] : undefined;
  const id = mainEntity(a);
  const main = id ? hass.states[id] : undefined;
  if (!main) return { phase: 'unknown' };
  const key = `${id}|${a.threshold}|${a.offMinutes}`;
  let tr = tracks.get(key);
  if (!tr) { tr = {}; tracks.set(key, tr); }
  if (!tr.loaded && !tr.loading && (a.state || a.power)) load(hass, a, id, tr, changed);

  let phase: Phase;
  const left = a.remaining ? minutesOf(hass.states[a.remaining], now) : a.state ? textMinutes(st!, now) : undefined;
  const pct = a.progress ? Number(hass.states[a.progress]?.state) : NaN;
  if (a.state) {
    phase = domainOf(a.state) === 'binary_sensor' ? (st!.state === 'on' ? 'running' : st!.state === 'off' ? 'idle' : 'unknown') : phaseOf(st!.state);
    /* A state in words we don't know, with a time that counts down: it is running */
    if (phase === 'unknown' && !['unknown', 'unavailable'].includes(st!.state) && left) phase = 'running';
  } else if (a.power) {
    const w = watts(power);
    if (!Number.isFinite(w)) phase = 'unknown';
    else if (w > a.threshold) phase = 'running';
    else {
      const since = Math.max(tr.lastOn ?? 0, 0);
      phase = tr.cycle && !tr.cycle.end && now - (since || Date.parse(power!.last_changed)) <= a.offMinutes * 60e3 ? 'running' : 'idle';
    }
  } else if (left !== undefined) phase = left > 0 ? 'running' : 'idle';
  else phase = pct > 0 && pct < 100 ? 'running' : pct >= 100 ? 'done' : 'idle';

  /* The cycle, followed live */
  const busy = phase === 'running' || phase === 'paused' || phase === 'attention';
  if (busy) {
    if (!tr.cycle || tr.cycle.end) tr.cycle = { start: Math.min(now, Date.parse(main.last_changed) || now) };
    if (a.state || watts(power) > a.threshold) tr.lastOn = now;
  } else if (phase !== 'unknown' && tr.cycle && !tr.cycle.end) {
    tr.cycle.end = a.state ? Math.min(now, Date.parse(main.last_changed) || now) : tr.lastOn ?? now;
  }
  const cycle = tr.cycle;
  if (phase === 'idle' && cycle?.end && now - cycle.end < DONE_FOR && cycle.end - cycle.start > 5 * 60e3) phase = 'done';

  const program = programOf(hass, a);
  const out: ApplianceStatus = { phase, ...(program && phase !== 'idle' ? { program } : {}) };
  if (busy) {
    out.startedAt = cycle?.start;
    const passed = cycle ? (now - cycle.start) / 60e3 : 0;
    let remaining = left;
    if (!(remaining! > 0) && pct > 0 && pct < 100 && passed > 5) { remaining = (passed * (100 - pct)) / pct; out.estimated = true; }
    if (!(remaining! > 0) && tr.usual && tr.usual - passed > 1) { remaining = tr.usual - passed; out.estimated = true; }
    if (remaining! > 0) { out.remaining = Math.max(1, Math.round(remaining!)); out.endsAt = now + remaining! * 60e3; }
    if (pct >= 0 && pct <= 100) out.progress = pct / 100;
    else if (out.remaining && cycle) out.progress = Math.min(0.99, passed / (passed + remaining!));
  } else if (phase === 'waiting' && left! > 0) { out.remaining = Math.round(left!); out.endsAt = now + left! * 60e3; }
  else if (phase === 'done') { out.endedAt = cycle?.end ?? (a.state ? Date.parse(main.last_changed) : undefined); out.progress = 1; }
  return out;
};
/* A time written in the state itself ("Washing · 42 min") */
const textMinutes = (st: HassEntity, now: number) => (/\d/.test(st.state) && !/^\d+$/.test(st.state) ? minutesOf(st, now) : undefined);

/* The program, made readable: "LaundryCare.Washer.Program.Cotton" and "cotton_eco" become "Cotton", "Cotton eco" */
const programOf = (hass: Hass, a: Appliance): string | undefined => {
  const st = a.program ? hass.states[a.program] : undefined;
  if (!st || ['unknown', 'unavailable', 'none', 'no_program', 'off', ''].includes(st.state.toLowerCase())) return undefined;
  if (hass.formatEntityState) { try { const text = hass.formatEntityState(st); if (text && text !== st.state) return text; } catch { /* raw state below */ } }
  const raw = /^[\w.]+$/.test(st.state) && /[._]/.test(st.state) ? st.state.split('.').pop()!.replace(/_/g, ' ').replace(/([a-z])([A-Z0-9])/g, '$1 $2') : st.state;
  return raw.charAt(0).toUpperCase() + raw.slice(1);
};
/** Does any appliance run, or was it just finished? */
export const isBusy = (s: ApplianceStatus): boolean => ['running', 'paused', 'attention'].includes(s.phase);
