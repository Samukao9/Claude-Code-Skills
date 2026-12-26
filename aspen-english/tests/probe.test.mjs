import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { probeOf, probeDrill, probeStatus, probeAnswers, toAsk, roundOf, askAgain } from '../app/js/core/probe.js';
import { startAttempt, submit, evidence } from '../app/js/core/attempt.js';
import { newState } from '../app/js/core/progress.js';
import { parseUnits } from '../tools/parse.mjs';

const { units } = parseUnits(fs.readFileSync(new URL('../content/green/01-present.txt', import.meta.url), 'utf8'));
const [u, v, w] = units, ids = units.map(x => x.id);
const right = q => (q.k === 'gap' ? q.stem.filter(Array.isArray).map(g => g[0]) : q.answers[0]);
const wrong = q => (q.k === 'gap' ? q.stem.filter(Array.isArray).map(() => 'nonsense') : 'nonsense');
/** Answers a question the way the page does, and keeps the answer. */
const give = (state, a, answer = right(a.q)) => { const at = submit(startAttempt(a.q, { mode: a.mode }), answer); return a.keep(state, evidence(at), at.answer); };

test('a unit asks for a sentence, for the rule in use and for the fix of a common mistake', () => {
  const [say, rule, fix] = probeOf(u, 1);
  assert.equal(say.q.k, 'gap');
  assert.ok(u.say.some(s => s.pt === say.ctx.pt), 'what the sentence means is in sight');
  assert.ok(['gap', 'full'].includes(rule.q.k), 'nothing to choose from');
  assert.equal(fix.label, 'Corrija a frase');
  for (const a of [say, rule, fix]) { assert.equal(a.mode, 'test'); assert.equal(a.unit, u.id); assert.equal(evidence(submit(startAttempt(a.q, { mode: 'test' }), right(a.q))), '1'); }
});

test('the same round asks the same thing, and the next one asks something else', () => {
  const stems = round => probeOf(u, round).map(a => JSON.stringify(a.q.stem));
  assert.deepEqual(stems(1), stems(1));
  stems(2).forEach((s, i) => assert.notEqual(s, stems(1)[i]));
  assert.equal(new Set([...probeOf(u, 1), ...probeOf(u, 2)].map(a => a.id)).size, 6);
});

test('three right answers show that a unit is in use, and the lesson stays as it was', () => {
  let s = newState();
  assert.equal(probeStatus(s, u.id), 'none');
  for (const [i, a] of probeOf(u, 1).entries()) { assert.equal(probeStatus(s, u.id), i ? 'begun' : 'none'); s = give(s, a); }
  assert.equal(probeStatus(s, u.id), 'solid');
  assert.deepEqual([s.units, s.closed, s.pos, s.clock, s.mem], [{}, [], null, 0, {}]);
});

test('one miss is enough: the unit deserves a lesson and nothing else is asked about it', () => {
  const [a, b, c] = probeOf(u, 1), [other] = probeOf(v, 1), s = give(newState(), a, wrong(a.q));
  assert.equal(probeStatus(s, u.id), 'weak');
  assert.deepEqual([b.over(s), c.over(s), other.over(s)], [true, true, false]);
});

test('what was answered can be seen again, with the question and the right answer', () => {
  const [a, b] = probeOf(u, 1), s = b.keep(give(newState(), a), '0', '');
  const rows = probeAnswers(s, u);
  assert.deepEqual(rows.map(r => [r.ok, r.answer]), [[true, right(a.q)], [false, '']]);
  assert.deepEqual(rows.map(r => r.act.q), [a.q, b.q]);
  assert.deepEqual(probeAnswers(newState(), u), []);
});

test('an answer that counts on the learner\'s word reopens the unit for the rest of its questions', () => {
  const [a] = probeOf(u, 1), refused = give(newState(), a, wrong(a.q)), s = a.keep(refused, 's', wrong(a.q));
  assert.equal(probeStatus(s, u.id), 'begun');
  assert.deepEqual(probeAnswers(s, u).map(r => [r.ok, r.mark]), [[true, 's']]);
  assert.deepEqual(toAsk(s, [u.id], 1), [u.id]);
  assert.equal(probeDrill([u], s, 1).length, 2);
});

test('answering a question again replaces the answer and what came after it', () => {
  const [a, b] = probeOf(u, 1);
  let s = give(give(newState(), a), b);
  s = give(s, a, wrong(a.q));
  assert.equal(probeAnswers(s, u).length, 1);
  assert.equal(probeStatus(s, u.id), 'weak');
});

test('a block brings the first units that were not asked, each from where it stopped', () => {
  let s = give(newState(), probeOf(u, 1)[0]);
  assert.deepEqual(toAsk(s, ids, 1), ids);
  const acts = probeDrill([u, v], s, 1);
  assert.deepEqual(acts.map(a => a.unit), [u.id, u.id, v.id, v.id, v.id]);
  assert.equal(acts[0].id, probeOf(u, 1)[1].id);
  for (const a of acts.slice(0, 2)) s = give(s, a);
  assert.deepEqual(toAsk(s, ids, 1), ids.slice(1));
});

test('asking again starts another round for the whole subject, and the last answers stay until then', () => {
  let s = newState();
  for (const x of [u, v]) for (const a of probeOf(x, 1)) s = give(s, a);
  assert.equal(roundOf(s, 'presente'), 1);
  s = askAgain(s, 'presente', ids);
  assert.equal(roundOf(s, 'presente'), 2);
  assert.deepEqual(toAsk(s, ids, 2), ids);
  assert.equal(probeStatus(s, u.id), 'solid');
  const [first] = probeDrill([u], s, 2);
  s = give(s, first, wrong(first.q));
  assert.equal(probeStatus(s, u.id), 'weak');
  assert.equal(probeStatus(s, v.id), 'solid');
  assert.deepEqual(toAsk(s, ids, 2), ids.filter(id => id !== u.id));
});

test('one unit alone can be asked again without a new round for the others', () => {
  const [first] = probeOf(w, 1);
  let s = give(newState(), first, wrong(first.q));
  const acts = probeDrill([w], s, 1, { again: true });
  assert.equal(acts.length, 3);
  assert.notDeepEqual(acts[0].q, first.q);
  for (const a of acts) s = give(s, a);
  assert.equal(probeStatus(s, w.id), 'solid');
  assert.deepEqual(toAsk(s, [w.id], 1), []);
});
