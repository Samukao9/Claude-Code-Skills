import test from 'node:test';
import assert from 'node:assert/strict';

let asked = 0, answer = async () => ({ text: 'Sure.' });
globalThis.claude = { use: async () => (...args) => { asked++; return answer(...args); } };
const { initAi, ask, aiReady } = await import('../app/js/ai.js');
await initAi();

test('a request cancelled before it left never reaches Claude', async () => {
  const stop = new AbortController();
  stop.abort();
  await assert.rejects(ask('hi', { signal: stop.signal }), { code: 'cancelled' });
  assert.equal(asked, 0);
});

test('a cancelled request ends at once, even if the other side never notices', async () => {
  const stop = new AbortController(), heard = [];
  let say;
  answer = (input, { onText }) => { say = onText; return new Promise(() => {}); };
  const reply = ask('hi', { signal: stop.signal, onText: t => heard.push(t) });
  say({ text: 'So' });
  stop.abort();
  say({ text: 'So late' });
  await assert.rejects(reply, { code: 'cancelled' });
  assert.deepEqual(heard, ['So']);
});

test('only an answer that says the door is closed turns Claude off', async () => {
  answer = async () => { throw { code: 'rate_limited' }; };
  await assert.rejects(ask('hi'));
  assert.equal(aiReady(), true);
  answer = async () => { throw { code: 'not_granted' }; };
  await assert.rejects(ask('hi'));
  assert.equal(aiReady(), false);
});
