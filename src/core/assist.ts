import type { Hass } from '../types.ts';
import { personalSettings } from './settings.ts';
/* ------------------------------------------------------------------ */
/* Home Assistant's Assist: a sentence, spoken or written               */
/* ------------------------------------------------------------------ */
/* Glasshaus has no speech engine of its own: the sound goes to the voice assistant set in Home Assistant (Settings › Voice
   assistants, the preferred one), which writes the sentence down, works out what it asks for and does it. The microphone is
   open only between a touch and the end of the sentence, and the sound goes nowhere but to Home Assistant. */

/** What Assist made of the sentence */
export interface Reply {
  kind: 'done' | 'answer' | 'lost';
  /** Its sentence, in the assistant's language */
  speech: string;
  /** Entities it names */
  entities: string[];
  /** Nothing in the house was touched: the sentence matched nothing */
  untouched: boolean;
  /** It asks something back */
  more: boolean;
}
/** Why the microphone can't be used here, or why the sentence went nowhere */
export type Trouble = 'insecure' | 'no-speech' | 'denied' | 'no-mic' | 'busy-mic' | 'silent' | 'failed';
export interface Listener {
  /** How loud it is, 0 to 1 */
  level?(n: number): void;
  /** The end of the sentence was heard */
  quiet?(): void;
  heard?(text: string): void;
  reply(r: Reply): void;
  trouble(why: Trouble): void;
}
export interface Session {
  /** Stops listening now and works with what was said */
  finish(): void;
  /** Drops everything */
  cancel(): void;
}
/** Listens and answers: Assist here, a made-up one in the demo */
export interface Voice {
  /** Something in the way of the microphone, known before touching it */
  blocked(hass: Hass): Trouble | '';
  listen(hass: Hass, to: Listener): Session;
  ask(hass: Hass, text: string, to: Listener): Session;
}

/* ---------- Is there speech-to-text? ---------- */
interface Pipeline { id: string; language?: string; conversation_language?: string | null; stt_engine: string | null; tts_engine: string | null; conversation_engine: string }
let askedOn: unknown;
let pipeline: Pipeline | null = null;
let listeners: (() => void)[] = [];
/** Called when the voice assistant is known */
export const onAssist = (fn: () => void): (() => void) => { listeners.push(fn); return () => { listeners = listeners.filter((x) => x !== fn); }; };
/** Does this Home Assistant have voice assistants at all? */
export const hasAssist = (hass: Hass | undefined): boolean => !!hass?.config?.components?.includes('assist_pipeline');
/** Reads the preferred voice assistant, once per connection; again when asked (it may have just been set up) */
export const followAssist = async (hass: Hass | undefined, again = false): Promise<void> => {
  if (!hass?.connection || !hasAssist(hass) || (!again && askedOn === hass.connection)) return;
  askedOn = hass.connection;
  try {
    const r = await hass.callWS<{ pipelines: Pipeline[]; preferred_pipeline: string | null }>({ type: 'assist_pipeline/pipeline/list' });
    pipeline = r.pipelines.find((p) => p.id === r.preferred_pipeline) || r.pipelines[0] || null;
    listeners.forEach((fn) => fn());
  } catch { askedOn = null; }
};
/* A conversation agent that listens and speaks by itself needs no speech-to-text (features 2 and 4) */
const hears = (hass: Hass) => {
  if (!pipeline) return askedOn !== hass.connection; // not known yet: Home Assistant will say
  if (pipeline.stt_engine) return true;
  return !pipeline.tts_engine && ((hass.states[pipeline.conversation_engine]?.attributes.supported_features ?? 0) & 6) === 6;
};

/* ---------- Is it set to the language of the person? ---------- */
const short = (code: string) => code.toLowerCase().split(/[-_]/)[0];
/** The assistant understands one language only, the one Home Assistant was installed in: French sentences mean nothing to an
    assistant set to English. Both languages when they differ, else null. Only for Home Assistant's own agent: an AI speaks them all. */
export const languageGap = (hass: Hass): { assistant: string; person: string } | null => {
  const own = personalSettings().language;
  const person = own !== 'auto' ? own : hass.locale?.language || hass.language;
  const assistant = pipeline?.conversation_language || pipeline?.language;
  return person && assistant && assistant !== '*' && pipeline!.conversation_engine === 'conversation.home_assistant' && short(person) !== short(assistant) ? { assistant, person } : null;
};

/** Home Assistant's phone app has its own voice window, which works without https */
export const appVoice = (hass: Hass | undefined): (() => void) | null => {
  const app = hass?.auth?.external;
  return app?.config?.hasAssist ? () => app.fireMessage({ type: 'assist/show', payload: { pipeline_id: 'preferred', start_listening: true } }) : null;
};

/* ---------- The microphone ---------- */
/* Runs in the browser's audio thread: 16-bit samples, by packets of about 40 ms, with their loudness */
const WORKLET = `registerProcessor('glasshaus-mic', class extends AudioWorkletProcessor {
  constructor() { super(); this.out = new Int16Array(2048); this.n = 0; this.sum = 0; }
  process([input]) {
    for (const x of input[0] || []) {
      const s = Math.max(-1, Math.min(1, x));
      this.out[this.n++] = s < 0 ? s * 0x8000 : s * 0x7fff; this.sum += s * s;
      if (this.n === this.out.length) { this.port.postMessage({ pcm: this.out.slice(), level: Math.sqrt(this.sum / this.n) }); this.n = 0; this.sum = 0; }
    }
    return true;
  }
});`;
const MIC_TROUBLE: Record<string, Trouble> = { NotAllowedError: 'denied', SecurityError: 'denied', NotFoundError: 'no-mic', OverconstrainedError: 'no-mic', NotReadableError: 'busy-mic' };

/** Opens the microphone; the function it gives back closes it */
const openMic = async (packet: (pcm: Int16Array, level: number) => void): Promise<{ rate: number; close(): void }> => {
  const context = new AudioContext();
  let stream: MediaStream | undefined;
  const close = () => { stream?.getTracks().forEach((x) => x.stop()); if (context.state !== 'closed') context.close().catch(() => undefined); };
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    const url = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' }));
    try { await context.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); }
    if (context.state === 'suspended') await context.resume();
    const node = new AudioWorkletNode(context, 'glasshaus-mic', { numberOfOutputs: 0 });
    node.port.onmessage = (e) => packet(e.data.pcm, e.data.level);
    context.createMediaStreamSource(stream).connect(node);
    return { rate: context.sampleRate, close };
  } catch (e) { close(); throw e; }
};

/* ---------- The conversation ---------- */
/** Longest sentence, then longest wait for its answer */
const LISTEN_FOR = 30000, WAIT_FOR = 45000;
let conversation: { id: string | null; at: number } = { id: null, at: 0 };

const readReply = (d: any): Reply => {
  const out = d?.intent_output || {}, r = out.response || {};
  conversation = { id: out.conversation_id || null, at: Date.now() };
  const code = r.data?.code;
  return {
    kind: r.response_type === 'error' ? 'lost' : r.response_type === 'query_answer' ? 'answer' : 'done',
    speech: String(r.speech?.plain?.speech || '').trim(),
    entities: (r.data?.success || []).filter((x: any) => x.type === 'entity' && x.id).map((x: any) => x.id),
    untouched: code === 'no_intent_match' || code === 'no_valid_targets',
    more: out.continue_conversation === true,
  };
};

const plain = (s: string) => ` ${s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;
/* Only for a sentence that clearly starts something: never "stop the alarm" with a script named "Alarm", nor a question */
const STARTS = /^ (put|set|switch|start|launch|run|activate|turn on|mets|met|mettre|mettez|passe|lance|active|demarre|prepare|mach|schalte|stell|stelle|setze|starte|aktiviere|pon|activa|inicia|lanza|prepara) /;
const STOPS = / (off|stop|not|don t|no|pas|arrete|aus|ab|nicht|kein|keine|sin) /;
/** Another way to say a sentence that Assist did not understand, or null. Its sentences are strict: "put the living room in movie mode"
    means nothing to it while "movie mode", the name of a scene, does; and French lights "all" need an "everywhere". */
export const otherWords = (hass: Hass, text: string, lang: string): string | null => {
  const said = plain(text);
  if (STOPS.test(said)) return null;
  const names = !STARTS.test(said) ? [] : Object.values(hass.states).filter((s) => /^(scene|script)\./.test(s.entity_id)).map((s) => String(s.attributes.friendly_name || ''))
    .filter((n) => plain(n).length > 5 && said.includes(plain(n)) && said !== plain(n)).sort((a, b) => b.length - a.length);
  if (names.length) return names[0];
  return /^fr/.test(lang) && / (toutes les (lumieres|lampes)|toute la lumiere) $/.test(said) ? `${text.replace(/[\s.!]+$/, '')} partout` : null;
};

/* One run of the voice assistant: from the sound (start) or from the text */
const run = (hass: Hass, to: Listener, start: (events: (fn: (handler: number) => void) => void) => Promise<Record<string, unknown>>, closeMic: () => void): { stop(): void; wait(ms: number): void; over(): boolean } => {
  let over = false, unsub: (() => void) | undefined, timer: ReturnType<typeof setTimeout> | undefined;
  let binary: (handler: number) => void = () => undefined;
  const stop = () => { if (over) return; over = true; clearTimeout(timer); closeMic(); unsub?.(); };
  const fail = (why: Trouble) => { if (over) return; stop(); to.trouble(why); };
  const wait = (ms: number) => { clearTimeout(timer); timer = setTimeout(() => fail('failed'), ms); };
  const event = (e: { type: string; data: any }) => {
    if (over) return;
    if (e.type === 'run-start') { const id = e.data?.runner_data?.stt_binary_handler_id; if (typeof id === 'number') binary(id); }
    else if (e.type === 'stt-vad-end') { closeMic(); to.quiet?.(); wait(WAIT_FOR); }
    else if (e.type === 'stt-end') { closeMic(); wait(WAIT_FOR); to.heard?.(String(e.data?.stt_output?.text || '').trim()); }
    else if (e.type === 'intent-end') { const r = readReply(e.data); stop(); to.reply(r); }
    else if (e.type === 'error') fail(e.data?.code === 'stt-no-text-recognized' ? 'silent' : /^stt-provider/.test(e.data?.code) ? 'no-speech' : 'failed');
    else if (e.type === 'run-end') fail('failed');
  };
  start((fn) => { binary = fn; }).then(async (input) => {
    if (over) return;
    const id = Date.now() - conversation.at < 5 * 60e3 ? conversation.id : null;
    const off = await hass.connection!.subscribeMessage(event, { type: 'assist_pipeline/run', end_stage: 'intent', ...(pipeline ? { pipeline: pipeline.id } : {}), conversation_id: id, ...input });
    if (over) off(); else unsub = off;
  }).catch((e) => fail(e instanceof DOMException ? MIC_TROUBLE[e.name] || 'failed' : /^stt-provider/.test(e?.code) ? 'no-speech' : 'failed'));
  return { stop, wait, over: () => over };
};

const write = (hass: Hass, text: string, to: Listener): Session => {
  const r = run(hass, to, async () => ({ start_stage: 'intent', input: { text } }), () => undefined);
  r.wait(WAIT_FOR);
  return { finish: () => undefined, cancel: r.stop };
};
/* The same request in the language of the person rather than the assistant's */
const writeIn = (hass: Hass, language: string, text: string, to: Listener): Session => {
  let over = false;
  const end = (fn: () => void) => { if (over) return; over = true; clearTimeout(timer); fn(); };
  const timer = setTimeout(() => end(() => to.trouble('failed')), WAIT_FOR);
  hass.callWS({ type: 'conversation/process', text, language, agent_id: pipeline!.conversation_engine, conversation_id: conversation.id })
    .then((out) => end(() => to.reply(readReply({ intent_output: out }))), () => end(() => to.trouble('failed')));
  return { finish: () => undefined, cancel: () => end(() => undefined) };
};
/* A sentence that Assist does not understand is asked again: in the language of the person when the assistant has another one,
   then in other words, when there are some. Nothing was touched, so nothing is done twice. */
const again = (hass: Hass, listener: Listener, text = ''): { to: Listener; and(s: Session): Session } => {
  let next: Session | null = null, given = false;
  const to: Listener = {
    ...listener,
    heard: (x) => { text = x; listener.heard?.(x); },
    reply: (first) => {
      if (first.kind !== 'lost' || !first.untouched) { listener.reply(first); return; }
      const gap = languageGap(hass);
      const tries: { text: string; language?: string }[] = gap ? [{ text, language: gap.person }] : [];
      for (const language of gap ? [gap.person, undefined] : [undefined]) {
        const words = otherWords(hass, text, language || pipeline?.conversation_language || pipeline?.language || '');
        if (words) tries.push({ text: words, language });
      }
      /* When nothing works, it says so in the language of the person */
      let lost = first;
      const step = (i: number) => {
        if (given) return;
        const x = tries[i];
        if (!x) { listener.reply(lost); return; }
        const on: Listener = {
          reply: (r) => {
            if (r.kind !== 'lost' || !r.untouched) { listener.reply(r); return; }
            if (i === 0 && x.language) lost = r;
            step(i + 1);
          },
          trouble: () => listener.reply(lost),
        };
        next = x.language ? writeIn(hass, x.language, x.text, on) : write(hass, x.text, on);
      };
      step(0);
    },
  };
  return { to, and: (s) => ({ finish: s.finish, cancel: () => { given = true; s.cancel(); next?.cancel(); } }) };
};

export const assist: Voice = {
  blocked(hass) {
    if (!globalThis.isSecureContext || !navigator.mediaDevices?.getUserMedia) return 'insecure';
    return hears(hass) ? '' : 'no-speech';
  },
  listen(hass, listener) {
    const { to, and } = again(hass, listener);
    let mic: { rate: number; close(): void } | undefined;
    let handler: number | null = null, ended = false, closed = false;
    /* What is said before Home Assistant is ready is kept, then sent */
    let kept: Int16Array[] = [];
    const send = (pcm?: Int16Array) => {
      const m = new Uint8Array(1 + (pcm?.byteLength || 0));
      m[0] = handler!;
      if (pcm) m.set(new Uint8Array(pcm.buffer), 1);
      try { hass.connection!.socket.send(m); } catch { /* connection lost: the wait below ends it */ }
    };
    const closeMic = () => { closed = true; mic?.close(); };
    /* An empty packet says that the sentence is over */
    const finish = () => { if (ended || r.over()) return; ended = true; closeMic(); if (handler !== null) send(); to.quiet?.(); r.wait(WAIT_FOR); };
    const r = run(hass, to, async (events) => {
      events((id) => { handler = id; kept.forEach(send); kept = []; if (ended) send(); });
      const opened = await openMic((pcm, level) => {
        if (closed || r.over()) return;
        if (handler === null) kept.push(pcm); else send(pcm);
        to.level?.(Math.min(1, level * 6));
      });
      mic = opened;
      if (closed) opened.close(); // given up while the browser was asking
      r.wait(LISTEN_FOR);
      return { start_stage: 'stt', input: { sample_rate: opened.rate } };
    }, closeMic);
    return and({ finish, cancel: r.stop });
  },
  ask(hass, text, listener) {
    const { to, and } = again(hass, listener, text);
    return and(write(hass, text, to));
  },
};
