// The voice command in a real Home Assistant: the browser's (fake) microphone is really sent to Assist, a made-up speech-to-text
// engine receives it and answers with the sentence of the test, then Home Assistant itself understands and acts.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { realClockPage } from './clock.ts';
import type { RealHA } from './appliances.ts';

/** Lines to add to configuration.yaml */
export const EAR_CONFIG = `stt:
  - platform: glasshaus_ear
script:
  film:
    alias: Film mode
    sequence:
      - action: light.turn_on
        target: { entity_id: light.ceiling_lights }
        data: { brightness_pct: 20 }
      - delay: 1
      - action: light.turn_off
        target: { entity_id: light.kitchen_lights }
`;
/** Chrome's own fake microphone (beeps), allowed without asking */
export const FAKE_MIC = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'];

/** The made-up speech-to-text engine: it listens to one second of sound, says what it received, then "hears" the state of glasshaus_ear.says */
export function installEar(config: string) {
  const dir = join(config, 'custom_components', 'glasshaus_ear');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify({ domain: 'glasshaus_ear', name: 'Glasshaus test ear', version: '1.0.0', codeowners: [], documentation: 'https://github.com/masiwan-labs/glasshaus', iot_class: 'calculated', requirements: [] }));
  writeFileSync(join(dir, '__init__.py'), '');
  writeFileSync(join(dir, 'stt.py'), `from array import array
from homeassistant.components.stt import (AudioBitRates, AudioChannels, AudioCodecs, AudioFormats, AudioSampleRates,
    Provider, SpeechResult, SpeechResultState)


async def async_get_engine(hass, config, discovery_info=None):
    return Ear()


class Ear(Provider):
    supported_languages = ["en", "fr"]
    supported_formats = [AudioFormats.WAV]
    supported_codecs = [AudioCodecs.PCM]
    supported_bit_rates = [AudioBitRates.BITRATE_16]
    supported_sample_rates = [AudioSampleRates.SAMPLERATE_16000]
    supported_channels = [AudioChannels.CHANNEL_MONO]

    async def async_process_audio_stream(self, metadata, stream):
        size = peak = 0
        async for chunk in stream:
            size += len(chunk)
            peak = max([peak, *(abs(x) for x in array("h", chunk))])
            if size >= 48000:
                break
        self.hass.states.async_set("glasshaus_ear.received", str(size), {"peak": peak})
        says = self.hass.states.get("glasshaus_ear.says")
        return SpeechResult(says.state if says else "", SpeechResultState.SUCCESS)
`);
}

export async function testVoice({ page: main, ws, ha, output, setState }: RealHA) {
  const results = [];
  const trial = async (name, fn) => { try { const [ok, detail] = await fn(); results.push([`Voice command: ${name}`, ok, detail]); } catch (e) { results.push([`Voice command: ${name}`, false, e.message.split('\n')[0]]); } };
  const url = 'glasshaus-voice';
  const page = await realClockPage(main);
  await page.context().grantPermissions(['microphone']);
  const nav = (floating) => ({ type: 'custom:glasshaus-nav-card', floating, items: [{ icon: 'mdi:home', path: `/${url}/home` }, { icon: 'mdi:sofa', path: `/${url}/plain` }, { icon: 'mdi:bed', path: `/${url}/floating` }] });
  const cards = ['light.ceiling_lights', 'light.kitchen_lights', 'cover.kitchen_window', 'light.bed_light'].map((entity) => ({ type: 'custom:glasshaus-tile-card', entity }));
  const view = (path, more = {}) => ({ title: path, path, type: 'sections', sections: [{ type: 'grid', cards }], ...more });
  await ws({ type: 'lovelace/dashboards/create', url_path: url, title: 'Voice', show_in_sidebar: false, require_admin: false, mode: 'storage' });
  await ws({ type: 'lovelace/config/save', url_path: url, config: { views: [view('home', { footer: { card: nav(false) } }), view('plain'), { ...view('floating'), sections: [{ type: 'grid', cards: [...cards, nav(true)] }] }] } });
  const base = { conversation_engine: 'conversation.home_assistant', conversation_language: 'en', language: 'en', stt_language: 'en', tts_engine: null, tts_language: null, tts_voice: null, wake_word_entity: null, wake_word_id: null };
  const before = (await ws({ type: 'assist_pipeline/pipeline/list' })).preferred_pipeline;
  const ear = await ws({ type: 'assist_pipeline/pipeline/create', ...base, name: 'Test', stt_engine: 'glasshaus_ear' });
  const deaf = await ws({ type: 'assist_pipeline/pipeline/create', ...base, name: 'Deaf', stt_engine: null, stt_language: null });
  const french = await ws({ type: 'assist_pipeline/pipeline/create', ...base, name: 'French', language: 'fr', conversation_language: 'fr', stt_language: 'fr', stt_engine: 'glasshaus_ear' });
  const prefer = (id) => ws({ type: 'assist_pipeline/pipeline/set_preferred', pipeline_id: id });
  await prefer(ear.id);

  const call = (d, s, data) => page.evaluate(([x, y, z]) => (document.querySelector('home-assistant') as any).hass.callService(x, y, z), [d, s, data]);
  const state = (id) => page.evaluate((x) => { const s = (document.querySelector('home-assistant') as any).hass.states[x]; return s && { state: s.state, ...s.attributes }; }, id);
  const until = async (get, good, tries = 60) => { let x; for (let i = 0; i < tries; i++) { x = await get().catch(() => undefined); if (good(x)) return x; await page.waitForTimeout(200); } return x; };
  const go = async (path) => { await page.goto(`${ha}/${url}/${path}`); await page.locator('glasshaus-voice:not([hidden]) .mic').waitFor({ timeout: 30000 }); await page.waitForTimeout(1800); };
  const mic = page.locator('glasshaus-voice .mic'), bar = page.locator('glasshaus-voice .open .bar');
  const text = async () => ((await bar.count()) ? (await bar.innerText()).replace(/\s+/g, ' ') : '');
  const button = (name) => bar.locator('.btns button', { hasText: name });
  const box = (sel) => page.locator(sel).first().boundingBox();
  const lit = () => page.evaluate(() => { const out = []; const f = (r) => r.querySelectorAll('*').forEach((el) => { if (el.classList.contains('gh-lit')) out.push(el._config.entity); if (el.shadowRoot) f(el.shadowRoot); }); f(document); return out; });
  const shoot = (name) => page.screenshot({ path: join(output, `voice-${name}.jpg`), type: 'jpeg', quality: 85 });
  const say = async (sentence) => { await setState('glasshaus_ear.says', sentence); await mic.click(); };

  await page.setViewportSize({ width: 412, height: 860 });
  await go('home');
  await call('light', 'turn_on', { entity_id: 'light.ceiling_lights', brightness: 120 });
  await call('light', 'turn_on', { entity_id: 'light.kitchen_lights' });

  await trial('the microphone beside the bar, nothing covered', async () => {
    const where = [];
    for (const path of ['home', 'floating']) {
      await go(path);
      const n = await box('glasshaus-nav-card nav'), m = await box('glasshaus-voice .mic');
      await shoot(path);
      where.push([n.x + n.width <= m.x && m.x + m.width <= 412 && Math.abs(n.y + n.height - m.y - m.height) < 2, `${path}: bar ends at ${Math.round(n.x + n.width)}, microphone ${Math.round(m.x)}-${Math.round(m.x + m.width)}, bottoms ${Math.round(n.y + n.height)} and ${Math.round(m.y + m.height)}`]);
    }
    return [where.every(([ok]) => ok), where.map(([, d]) => d).join('; ')];
  });
  await trial('without a bar, at the bottom right', async () => {
    await go('plain');
    const m = await box('glasshaus-voice .mic');
    await shoot('plain');
    return [Math.round(412 - m.x - m.width) === 16 && m.y + m.height <= 860, `${Math.round(m.x)}, ${Math.round(m.y)}`];
  });
  await trial('a spoken sentence acts, the card lights up', async () => {
    await go('home');
    await say('turn off the ceiling lights');
    await page.waitForTimeout(500);
    const during = await text();
    await shoot('listening');
    const s = await until(text, (x) => /Undo/.test(x));
    await page.waitForTimeout(600);
    await shoot('done');
    const heard = await state('glasshaus_ear.received'), light = await state('light.ceiling_lights'), on = await lit();
    return [/listening/.test(during) && /Undo/.test(s) && light.state === 'off' && Number(heard?.state) >= 48000 && heard.peak > 500 && on.join() === 'light.ceiling_lights',
      `${during} → ${s}; ${heard?.state} bytes of sound, peak ${heard?.peak}; light ${light.state}; lit: ${on.join()}`];
  });
  await trial('"Undo" gives the light its brightness back', async () => {
    await button('Undo').click();
    const l = await until(() => state('light.ceiling_lights'), (x) => x?.state === 'on');
    return [l.state === 'on' && l.brightness === 120 && !(await lit()).length && (await text()) === '', `${l.state}, brightness ${l.brightness}`];
  });
  await trial('a question gets its answer and its action', async () => {
    await call('cover', 'open_cover', { entity_id: 'cover.kitchen_window' });
    await until(() => state('cover.kitchen_window'), (x) => x?.state === 'open' && x.current_position === 100, 100);
    await say('is the kitchen window closed');
    const s = await until(text, (x) => /Leave it/.test(x));
    await page.waitForTimeout(600);
    await shoot('question');
    await button('Close').click();
    const c = await until(() => state('cover.kitchen_window'), (x) => ['closing', 'closed'].includes(x?.state));
    const after = await until(text, (x) => /Undo/.test(x));
    await page.keyboard.press('Escape');
    return [/Close/.test(s) && ['closing', 'closed'].includes(c.state) && /Undo/.test(after), `${s} → ${c.state}, ${after}`];
  });
  await trial('a sentence it does not understand changes nothing, and can be written', async () => {
    await say('purple bicycle seventeen');
    const s = await until(text, (x) => /Try again/.test(x));
    await page.waitForTimeout(600);
    await shoot('lost');
    await button('Write').click();
    await page.keyboard.type('turn off the kitchen lights');
    await page.keyboard.press('Enter');
    const w = await until(text, (x) => /Undo/.test(x));
    const l = await state('light.kitchen_lights');
    await page.keyboard.press('Escape');
    return [/Nothing has changed/.test(s) && l.state === 'off', `${s} → ${w}, light ${l.state}`];
  });
  await trial('a script named in a longer sentence, its devices listed and undone', async () => {
    await call('light', 'turn_on', { entity_id: ['light.ceiling_lights', 'light.kitchen_lights'], brightness: 200 });
    await ws({ type: 'homeassistant/expose_entity', assistants: ['conversation'], entity_ids: ['script.film'], should_expose: true });
    await say('put the living room in film mode');
    const s = await until(text, (x) => /Kitchen/.test(x) && /Ceiling/.test(x));
    await shoot('scene');
    await button('Undo').click();
    const l = await until(() => state('light.kitchen_lights'), (x) => x?.state === 'on');
    const c = await state('light.ceiling_lights');
    return [/20%/.test(s) && l.state === 'on' && c.brightness === 200, `${s}; then ${l.state} and ${c.brightness}`];
  });
  await trial('in French, "le rideau du salon est-il fermé ?"', async () => {
    await setState('cover.rideau_salon', 'open', { friendly_name: 'Rideau du salon', device_class: 'curtain' });
    await prefer(french.id);
    await go('home');
    const said = [];
    await call('light', 'turn_on', { entity_id: 'light.kitchen_lights' });
    for (const [q, seen] of [['le rideau du salon est-il fermé ?', /Leave it/], ['éteins toutes les lumières', /Undo/]] as [string, RegExp][]) {
      await say(q);
      said.push(await until(text, (x) => seen.test(x)));
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
    }
    await prefer(ear.id);
    return [/Leave it/.test(said[0]) && /Undo/.test(said[1]), said.join(' | ')];
  });
  await trial('French sentences written to an assistant left in English', async () => {
    /* On this page only: a language saved in the profile would stay for the checks that follow */
    const speak = (language) => page.evaluate((l) => (l ? localStorage.setItem('selectedLanguage', JSON.stringify(l)) : localStorage.removeItem('selectedLanguage')), language);
    await speak('fr');
    await prefer(deaf.id);
    await go('home');
    await call('light', 'turn_on', { entity_id: 'light.kitchen_lights' });
    const said = [];
    for (const [q, seen] of [['quelle heure est-il ?', /Il est/], ['éteins toutes les lumières', /Annuler/], ['vélo violet dix-sept', /compris/]] as [string, RegExp][]) {
      await mic.click();
      await bar.locator('input').fill(q);
      await page.keyboard.press('Enter');
      said.push(await until(text, (x) => seen.test(x)));
      if (q.startsWith('éteins')) await shoot('other-language');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
    }
    const l = await state('light.kitchen_lights');
    await speak('');
    await prefer(ear.id);
    return [/Il est/.test(said[0]) && /Annuler/.test(said[1]) && l.state === 'off' && /pas compris/.test(said[2]), `${said.join(' | ')}, light ${l.state}`];
  });
  await trial('without speech-to-text or without a secure address, it says why and can be written', async () => {
    await prefer(deaf.id);
    await go('home');
    await mic.click();
    const s = await until(text, (x) => /speech-to-text/.test(x));
    await page.waitForTimeout(600);
    await shoot('no-speech');
    await page.keyboard.press('Escape');
    await prefer(ear.id);
    await page.evaluate(() => Object.defineProperty(window, 'isSecureContext', { value: false }));
    await page.waitForTimeout(400);
    await mic.click();
    const h = await until(text, (x) => /https/.test(x));
    await page.keyboard.press('Escape');
    return [/speech-to-text/.test(s) && /https/.test(h), `${s} | ${h}`];
  });
  await trial('gone in edit mode and when turned off in the panel', async () => {
    const shown = async () => !!(await page.locator('glasshaus-voice:not([hidden])').count());
    await page.goto(`${ha}/${url}/home?edit=1`);
    await page.waitForTimeout(5000);
    const editing = await shown();
    await go('home');
    await ws({ type: 'frontend/set_system_data', key: 'glasshaus', value: { voice: false } });
    await page.waitForTimeout(2500);
    const off = await shown();
    const n = await box('glasshaus-nav-card nav');
    return [!editing && !off && Math.abs(n.x + n.width / 2 - 206) < 3, `editing: ${editing}, turned off: ${off}, bar centred on ${Math.round(n.x + n.width / 2)}`];
  });

  await page.context().close();
  await ws({ type: 'frontend/set_system_data', key: 'glasshaus', value: null });
  await prefer(before);
  for (const p of [ear, deaf, french]) await ws({ type: 'assist_pipeline/pipeline/delete', pipeline_id: p.id });
  await ws({ type: 'lovelace/dashboards/list' }).then((l) => l.find((d) => d.url_path === url)).then((d) => d && ws({ type: 'lovelace/dashboards/delete', dashboard_id: d.id }));
  return results;
}
