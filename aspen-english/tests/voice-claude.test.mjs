import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

// claude.ai's dictation and voice as their type definitions describe them: a refusal is told as a state before the promise rejects,
// the last words come before the end, a new session waits for the one that is finishing, and the voice is refused while the microphone is on.
const wait = () => new Promise(ok => setTimeout(ok, 1));
const settled = async () => { for (let i = 0; i < 12; i++) await wait(); };
const event = () => { const all = new Set(); return Object.assign(fn => { all.add(fn); return () => { all.delete(fn); }; }, { all, tell: e => [...all].forEach(fn => fn(e)) }); };

const ear = {
  onPartial: event(), onFinal: event(), onState: event(),
  be(state, reason) { this.state = state; this.onState.tell({ state, ...(reason && { reason }) }); },
  async start() {
    if (this.closing) await this.closing;
    this.be('starting');
    await wait();
    if (this.state !== 'starting') throw { code: 'stopped' };
    if (this.answer) { this.be('idle', this.answer); throw { code: this.answer }; }
    this.be('listening');
  },
  stop() {
    if (this.state === 'starting') this.be('idle', 'stopped');
    if (this.state === 'idle') return Promise.resolve();
    return this.closing ??= (async () => { this.be('finishing'); await wait(); if (this.last) this.onFinal.tell({ text: this.last }); this.closing = null; this.be('idle', 'stopped'); })();
  },
};
const mouth = {
  async speak(lines) {
    this.asked++;
    if (this.refuse) throw { code: this.refuse };
    if (ear.state !== 'idle') throw { code: 'busy' };
    this.said.push(...lines.map(l => l.text));
    return { playedMs: 1 };
  },
  stop: () => Promise.reject({ code: 'upstream_error', message: 'the platform did not answer' }),
  onLine: () => () => {}, onSound: () => () => {},
};
let robot = [];
globalThis.speechSynthesis = { getVoices: () => [{ name: 'Samantha', lang: 'en-US' }], speak(u) { robot.push(u.text); setTimeout(() => u.onend(), 1); }, cancel() {} };
globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
globalThis.claude = { use: async name => ({ tts: mouth, dictation: ear })[name] ?? null };

let visits = 0;
/** The page as it is after a reload: what was refused before is forgotten. */
const visit = async () => { const v = await import(`../app/js/voice.js?visit=${++visits}`); await v.initVoice(); return v; };
const listening = async (v, { onText = () => {}, onEnd = () => {} } = {}) => { const s = v.listen({ onText, onEnd }); await settled(); assert.equal(ear.state, 'listening'); return s; };

beforeEach(() => {
  Object.assign(ear, { state: 'idle', answer: null, closing: null, last: '' });
  [ear.onPartial, ear.onFinal, ear.onState].forEach(e => e.all.clear());
  Object.assign(mouth, { said: [], asked: 0, refuse: null });
  robot = [];
});

test('a refused microphone says so, although the state arrives before the answer', async () => {
  const v = await visit(), ends = [];
  ear.answer = 'not_granted';
  v.listen({ onText() {}, onEnd: code => ends.push(code) });
  await settled();
  assert.deepEqual(ends, ['not_granted']);
  assert.equal(v.canListen(), false);
});

test('a question closed without an answer may be asked again, and giving up before it opens is not a failure', async () => {
  const v = await visit(), ends = [];
  ear.answer = 'dismissed';
  v.listen({ onText() {}, onEnd: code => ends.push(code) });
  await settled();
  assert.equal(v.canListen(), true);
  ear.answer = null;
  v.listen({ onText() {}, onEnd: code => ends.push(code) }).stop();
  await settled();
  assert.deepEqual(ends, ['dismissed', undefined]);
  assert.equal(ear.state, 'idle');
});

test('dictation that breaks half-way says so and keeps the words, and one that was ended does not complain', async () => {
  const v = await visit();
  for (const [reason, code] of [['upstream_error', 'upstream_error'], ['rate_limited', 'rate_limited'], ['viewer_stopped', undefined], ['hidden', undefined], ['time_limit', undefined]]) {
    const heard = [], ends = [];
    await listening(v, { onText: t => heard.push(t), onEnd: c => ends.push(c) });
    ear.onFinal.tell({ text: 'I was on' });
    ear.be('idle', reason);
    assert.deepEqual([heard.at(-1), ends], ['I was on', [code]], reason);
  }
});

test('a dictation this account does not have gives way to the browser, or to no button at all', async () => {
  ear.answer = 'unavailable';
  for (const [browser, left] of [[undefined, false], [class { start() {} stop() {} }, true]]) {
    globalThis.SpeechRecognition = browser;
    const v = await visit(), ends = [];
    v.listen({ onText() {}, onEnd: code => ends.push(code) });
    await settled();
    assert.deepEqual([ends, v.canListen()], [['unavailable'], left]);
  }
  delete globalThis.SpeechRecognition;
});

test('what one activity was still hearing never reaches the next one', async () => {
  const v = await visit(), one = [], two = [], ends = [];
  await listening(v, { onText: t => one.push(t), onEnd: () => ends.push('one') });
  ear.last = 'See you tomorrow.';
  v.stop();
  v.listen({ onText: t => two.push(t), onEnd: () => ends.push('two') });
  await settled();
  assert.deepEqual([one, two, ends], [['See you tomorrow.'], [], ['one']]);
  assert.equal(ear.state, 'listening');
  ear.onPartial.tell({ text: ' Good' });
  ear.onFinal.tell({ text: ' Good morning.' });
  assert.deepEqual([one, two], [['See you tomorrow.'], ['Good', 'Good morning.']]);
});

test('leaving while the next dictation still waits for its turn does not leave the microphone on', async () => {
  const v = await visit();
  await listening(v);
  v.stop();
  v.listen({ onText() {}, onEnd() {} });
  v.stop();
  await settled();
  assert.equal(ear.state, 'idle');
});

test('the voice waits for the microphone to close instead of changing to the one of the browser', async () => {
  const v = await visit();
  await listening(v);
  await v.speak('Your turn.');
  assert.deepEqual([mouth.said, robot], [['Your turn.'], []]);
  await listening(v);
  const late = v.speak('Too late.');
  v.stop();
  await late;
  assert.deepEqual([mouth.said, robot], [['Your turn.'], []], 'left before the microphone closed');
});

test('a voice asked while the microphone is still closing waits for it, whoever closed it', async () => {
  const v = await visit();
  await listening(v);
  v.stop();
  await v.speak('Your turn.');
  assert.deepEqual([mouth.said, robot], [['Your turn.'], []]);
});

test('an answer can wait for the last words, and a dictation that never ends keeps it waiting for a moment only', async t => {
  const v = await visit(), heard = [], ends = [];
  const one = await listening(v, { onText: x => heard.push(x) });
  ear.last = 'I am ready.';
  one.stop();
  await one.ended;
  assert.deepEqual(heard, ['I am ready.']);
  const two = await listening(v, { onEnd: code => ends.push(code) });
  t.mock.method(ear, 'stop', () => new Promise(() => {}));
  t.mock.timers.enable({ apis: ['setTimeout'] });
  two.stop();
  assert.deepEqual(ends, []);
  t.mock.timers.tick(5000);
  await two.ended;
  assert.deepEqual(ends, [undefined]);
});

test('a dictation that was dropped is over at once, and what it says after that is lost', async () => {
  const v = await visit(), heard = [], ends = [];
  const s = await listening(v, { onText: x => heard.push(x), onEnd: code => ends.push(code) });
  ear.onPartial.tell({ text: 'I am' });
  ear.last = 'I am red.';
  s.drop();
  assert.deepEqual(ends, [undefined]);
  await settled();
  assert.deepEqual([heard, ear.state], [['I am'], 'idle']);
});

test('a device without a microphone is told that, and not to change a permission', async () => {
  const trouble = [];
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { mediaDevices: { getUserMedia: async () => { throw Object.assign(new Error('none'), { name: 'NotFoundError' }); } } } });
  const v = await visit();
  await v.record().catch(e => trouble.push(v.explainListen(e.code)));
  globalThis.SpeechRecognition = class { start() { this.onerror({ error: 'audio-capture' }); } stop() {} };
  const w = await import('../app/js/voice.js?visit=bare');
  w.listen({ onText() {}, onEnd: code => trouble.push(w.explainListen(code)) });
  delete globalThis.SpeechRecognition;
  assert.equal(trouble.length, 2);
  trouble.forEach(t => assert.match(t, /Não encontrei um microfone/));
});

test('with the microphone off the voice is asked straight from the click', async () => {
  const v = await visit(), done = v.speak('Hello.');
  assert.equal(mouth.asked, 1);
  await done;
});

test('a voice the learner has just stopped is not replaced, a voice that failed is', async () => {
  const v = await visit();
  mouth.refuse = 'no_gesture';
  await assert.rejects(v.speak('Hello.'), e => /toque de novo/.test(v.explainVoice(e)));
  assert.deepEqual(robot, []);
  mouth.refuse = 'rate_limited';
  await v.speak('Hello again.');
  assert.deepEqual(robot, ['Hello again.']);
});

test('a voice that was turned off stays off, and the page says that and not that the browser has none', async () => {
  const v = await visit();
  mouth.refuse = 'not_granted';
  await assert.rejects(v.speak('Hello.'), { code: 'not_granted' });
  assert.deepEqual(robot, []);
  assert.equal(v.voiceSource(), 'denied');
  assert.match(v.explainSilence(), /desligada/);
  assert.doesNotMatch(v.explainSilence(), /navegador/);
});
