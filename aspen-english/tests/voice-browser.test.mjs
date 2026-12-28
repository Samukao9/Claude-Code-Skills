import test from 'node:test';
import assert from 'node:assert/strict';

/** The voice of a browser: it says one thing at a time and tells when it ends. */
function browser({ voices = [{ name: 'Samantha', lang: 'en-US' }], fail, touch = false } = {}) {
  const did = [];
  let now = null;
  const synth = {
    did, get speaking() { return !!now; }, get pending() { return false; }, getVoices: () => voices,
    speak(u) { did.push(`say ${u.text}`); now = u; synth.end = () => { const x = now; now = null; if (fail) x.onerror({ error: fail }); else x.onend(); }; },
    cancel() { did.push('cancel'); const x = now; now = null; x?.onerror({ error: 'interrupted' }); },
  };
  Object.assign(globalThis, { speechSynthesis: synth, SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } }, matchMedia: q => ({ matches: touch && /coarse/.test(q) }) });
  return synth;
}
let n = 0;
const load = () => import(`../app/js/voice.js?browser${n++}`);
const soon = () => new Promise(ok => setTimeout(ok, 5));

test('the first tap speaks at once: nothing is cancelled in a browser that is quiet, because Safari can lose what comes right after', async () => {
  const synth = browser(), v = await load(), said = v.speak('Hello.');
  assert.deepEqual(synth.did, ['say Hello.']);
  synth.end();
  await said;
  v.stop();
  assert.deepEqual(synth.did, ['say Hello.']);
});

test('another tap silences what was being said, and then speaks', async () => {
  const synth = browser(), v = await load(), first = v.speak('One.'), second = v.speak('Two.');
  await soon();
  assert.deepEqual(synth.did, ['say One.', 'cancel', 'say Two.']);
  synth.end();
  await Promise.all([first, second]);
  assert.equal(v.isPlaying(), false);
});

test('a voice that failed now is not told as a browser without a voice', async () => {
  const synth = browser({ fail: 'synthesis-failed' }), v = await load(), said = v.speak('Hello.');
  synth.end();
  const e = await said.then(() => null, x => x);
  assert.match(v.explainVoice(e), /falhou agora/);
  assert.doesNotMatch(v.explainVoice(e), /não tem voz/);
});

test('without an English voice, a phone is told what a phone can do, and a computer what a computer can do', async () => {
  browser({ voices: [], touch: true });
  assert.match((await load()).explainVoice({ code: 'no_voice' }), /celular/);
  browser({ voices: [], touch: false });
  assert.match((await load()).explainVoice({ code: 'no_voice' }), /Chrome/);
});

test('an app that does not let the page listen sends the learner to the microphone of the keyboard, and the button goes away', async () => {
  browser({ touch: true });
  globalThis.webkitSpeechRecognition = class { start() { setTimeout(() => { this.onerror({ error: 'service-not-allowed' }); this.onend(); }, 0); } stop() {} };
  const v = await load();
  assert.equal(v.canListen(), true);
  const code = await new Promise(ok => v.listen({ onText() {}, onEnd: ok }));
  assert.match(v.explainListen(code), /microfone do teclado/);
  assert.equal(v.canListen(), false);
  delete globalThis.webkitSpeechRecognition;
});
