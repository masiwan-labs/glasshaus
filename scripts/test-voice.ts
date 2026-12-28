// Tests what the voice command does with a sentence that Assist does not understand (src/core/assist.ts), without a browser:
// a made-up Home Assistant whose assistant only knows some sentences, each in one language.
import { assist, followAssist, languageGap, type Reply } from '../src/core/assist.ts';
import { house } from './lib/made-up-houses.ts';

let failed = 0, count = 0;
const is = (what: string, got: unknown, wanted: unknown) => { count += 1; if (JSON.stringify(got) !== JSON.stringify(wanted)) { failed += 1; console.error(`✗ ${what}: ${JSON.stringify(got)}, expected ${JSON.stringify(wanted)}`); } };

const KNOWN: Record<string, string[]> = { en: ['turn off the lamp', 'Movie mode'], fr: ['éteins la lampe', 'éteins toutes les lumières partout'] };
const SORRY: Record<string, string> = { en: "Sorry, I couldn't understand that", fr: "Désolé, je n'ai pas compris" };

/** Asks a sentence; gives back the answer and what Home Assistant was sent */
const ask = async (text: string, { assistant = 'en', person = 'fr', engine = 'conversation.home_assistant' } = {}) => {
  const sent: string[] = [];
  const answer = (said: string, language: string) => {
    sent.push(`${language}: ${said}`);
    const ok = KNOWN[language].includes(said);
    return { conversation_id: 'c', response: { response_type: ok ? 'action_done' : 'error', speech: { plain: { speech: ok ? 'OK' : SORRY[language] } }, data: ok ? { success: [] } : { code: 'no_intent_match' } } };
  };
  const h: any = house(['light.lamp', 'on'], ['scene.movie', 'unknown', { friendly_name: 'Movie mode' }]);
  h.config = { ...h.config, components: ['assist_pipeline'] };
  h.locale = { ...h.locale, language: person };
  h.callWS = async (m: any) => (m.type === 'conversation/process' ? answer(m.text, m.language)
    : { pipelines: [{ id: 'p', language: assistant, conversation_language: assistant, conversation_engine: engine, stt_engine: null, tts_engine: null }], preferred_pipeline: 'p' });
  h.connection = { subscribeMessage: async (fn: (e: unknown) => void, m: any) => { setTimeout(() => fn({ type: 'intent-end', data: { intent_output: answer(m.input.text, assistant) } })); return () => undefined; } };
  await followAssist(h);
  const reply = await new Promise<Reply>((ok, no) => { assist.ask(h, text, { reply: ok, trouble: no }); });
  return { gap: languageGap(h), got: [reply.kind, reply.speech], sent };
};

let r = await ask('éteins la lampe');
is('the gap', r.gap, { assistant: 'en', person: 'fr' });
is('French to an English assistant: understood', r.got, ['done', 'OK']);
is('asked again in French', r.sent, ['en: éteins la lampe', 'fr: éteins la lampe']);
r = await ask('éteins toutes les lumières');
is('French, in other words', r.sent, ['en: éteins toutes les lumières', 'fr: éteins toutes les lumières', 'fr: éteins toutes les lumières partout']);
is('French, in other words: understood', r.got, ['done', 'OK']);
is('not understood at all: said in French', (await ask('vélo violet')).got, ['lost', SORRY.fr]);
r = await ask('put the lounge in movie mode');
is('the name of a scene, in the language of the assistant', [r.got[0], r.sent.at(-1)], ['done', 'en: Movie mode']);
r = await ask('turn off the lamp');
is('understood at once: asked only once', r.sent, ['en: turn off the lamp']);
r = await ask('éteins la lampe', { person: 'en' });
is('same language: no other try', [r.gap, r.sent], [null, ['en: éteins la lampe']]);
is('same language, other region', (await ask('turn off the lamp', { person: 'en-GB' })).gap, null);
r = await ask('éteins la lampe', { engine: 'conversation.my_ai' });
is('an AI is left alone', [r.gap, r.sent], [null, ['en: éteins la lampe']]);

if (failed) { console.error(`✗ Voice command: ${failed} of ${count} checks failed`); process.exit(1); }
console.log(`✓ Voice command: ${count} checks`);
