import test from 'node:test';
import assert from 'node:assert/strict';

/** A browser with a microphone: enough of it to see when it is on. */
class Recognition { start() { Recognition.on = this; } stop() { Recognition.on = null; this.onend?.(); } abort() { this.gone = true; } }
class Recorder { constructor(stream) { this.stream = stream; this.state = 'inactive'; } start() { this.state = 'recording'; } stop() { this.state = 'inactive'; this.onstop?.(); } }
const track = { on: false, stop() { this.on = false; } };
class Player { constructor(url) { this.url = url; Player.last = this; } async play() { this.on = true; } pause() { this.on = false; } }
globalThis.Audio = Player;
globalThis.SpeechRecognition = Recognition;
globalThis.MediaRecorder = Recorder;
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { mediaDevices: { getUserMedia: async () => { track.on = true; return { getTracks: () => [track] }; } } } });
/** Claude's voice on a phone: the platform draws a sound button and nothing is heard until the learner turns it on. */
const phone = { on: false, told: null, onSound(fn) { this.told = fn; }, turnOn() { this.on = true; this.told({ drawn: true, on: true }); this.go?.(); }, stop() {},
  speak() { if (this.on) return Promise.resolve({ playedMs: 1 }); this.told({ drawn: true, on: false }); return new Promise(ok => { this.go = ok; }); } };
globalThis.claude = { use: async name => (name === 'tts' ? phone : null) };
const { castVoices, pickBrowserVoices, breaths, listen, record, playBack, stop, initVoice, speak, explainListen } = await import('../app/js/voice.js');

test('people in one conversation never share a voice, and a character keeps theirs', () => {
  const a = castVoices(['Walt', 'Lucia']);
  assert.notEqual(a.Walt, a.Lucia);
  assert.equal(castVoices(['Maya', 'Walt']).Walt, a.Walt);
  const four = castVoices(['Guest', 'Tyler', 'Clerk', 'Maya']);
  assert.equal(new Set(Object.values(four)).size, 4);
});

test('regular characters sound the same whoever speaks first, and Rafael and Dev never swap voices', () => {
  const ab = castVoices(['Rafael', 'Dev']), ba = castVoices(['Dev', 'Rafael']);
  assert.deepEqual(ab, ba);
  assert.deepEqual([castVoices(['Rafael']).Rafael, castVoices(['Dev']).Dev], [ab.Rafael, ab.Dev]);
  assert.deepEqual(castVoices(['Walt', 'Rafael']), castVoices(['Rafael', 'Walt']));
  assert.equal(castVoices(['Gus', 'Harriet', 'Dev']).Harriet, castVoices(['Harriet']).Harriet);
});

test('the browser voice is American first, then any English, never another language', () => {
  const v = (name, lang, local = true) => ({ name, lang, localService: local });
  const list = [v('Luciana', 'pt-BR'), v('Daniel', 'en-GB'), v('Samantha', 'en-US'), v('Google US English', 'en-US', false), v('Fred', 'en-US')];
  const picked = pickBrowserVoices(list);
  assert.ok(picked.every(x => x.lang === 'en-US'));
  assert.notEqual(picked.at(-1), undefined);
  assert.equal(picked[0].name === 'Fred', false);
  assert.deepEqual(pickBrowserVoices([v('Daniel', 'en-GB'), v('Luciana', 'pt-BR')]).map(x => x.name), ['Daniel']);
  assert.deepEqual(pickBrowserVoices([v('Luciana', 'pt-BR')]), []);
});

test('leaving the activity turns the microphone off, whether it was listening or recording', async () => {
  let ended = 0;
  listen({ onText() {}, onEnd: () => ended++ });
  assert.ok(Recognition.on);
  stop();
  assert.equal(Recognition.on, null);
  assert.equal(ended, 1);
  const live = await record();
  assert.equal(track.on, true);
  stop();
  assert.equal(track.on, false);
  const url = await live.stop();
  assert.match(url, /^blob:/, 'what was recorded is still there');
  assert.equal(await live.done, url);
  playBack(url);
  assert.equal(Player.last.on, true);
  stop();
  assert.equal(Player.last.on, false);
});

test('what the browser understood after its dictation was dropped changes nothing', async () => {
  const heard = [];
  const s = listen({ onText: t => heard.push(t), onEnd() {} }), ear = Recognition.on, say = text => ear.onresult({ results: [Object.assign([{ transcript: text }], { isFinal: true })] });
  say('I am');
  s.drop();
  say('I am red');
  await s.ended;
  assert.deepEqual([heard, Recognition.on], [['I am'], null]);
});

test('Chrome on Android hands over a stretch again each time it grows, and it is written once', () => {
  const heard = [], s = listen({ onText: t => heard.push(t), onEnd() {} });
  const piece = (transcript, confidence, isFinal = true) => Object.assign([{ transcript, confidence }], { isFinal });
  Recognition.on.onresult({ results: [piece('I', 0), piece('I am', 0), piece('I am new here', 0.9)] });
  assert.equal(heard.at(-1), 'I am new here');
  Recognition.on.onresult({ results: [piece('I am new here', 0.9), piece('No', 0.8), piece('no problem', 0.9), piece('and', 0, false), piece('and you', 0, false)] });
  assert.equal(heard.at(-1), 'I am new here No no problem and you', 'what was really said twice stays');
  s.stop();
});

test('a dictation that is over lets go of the microphone, also in a browser that goes on listening', async () => {
  const s = listen({ onText() {}, onEnd() {} }), ear = Recognition.on;
  s.stop();
  await s.ended;
  assert.ok(ear.gone);
});

test('leaving while the browser still asks for the microphone does not leave it on afterwards', async () => {
  const asked = record();
  stop();
  await assert.rejects(asked, { code: 'cancelled' });
  assert.equal(track.on, false);
});

test('a long text goes to the browser voice in breaths, and nothing is lost on the way', () => {
  const text = 'The line was long at 7 a.m. and nobody moved. Mr. Hanson had a thermos. He offered it to the first person who smiled. Nobody smiled. So he drank it himself, slowly, and the line got longer, and the sun came up over the hill as if it had paid for a ticket.';
  const parts = breaths(text);
  assert.ok(parts.length > 1);
  assert.equal(parts.join(' '), text);
  assert.ok(parts.every(p => p.length <= 220));
  assert.deepEqual(breaths('Hi there.'), ['Hi there.']);
});

test('when the voice waits for the sound button of the phone, the page says so, once per wait', async () => {
  await initVoice();
  let waits = 0;
  const onWait = () => waits++;
  const first = speak('Hello.', { onWait });
  assert.equal(waits, 1);
  phone.turnOn();
  await first;
  await speak('Hello again.', { onWait });
  assert.equal(waits, 1);
  phone.on = false;
  phone.told({ drawn: true, on: false });
  assert.equal(waits, 1, 'nothing is waiting to be heard now');
});

test('a permission that was closed without an answer is not told as a failure', () => {
  assert.match(explainListen('dismissed'), /permita/);
  assert.notEqual(explainListen('dismissed'), explainListen('failed'));
});
