import test from 'node:test';
import assert from 'node:assert/strict';
import { commandOf, place, firstOpen, stepStatus, finishStep, nextStepOf, closeUnit, reviewPlan, actOf } from '../app/js/core/session.js';
import { newState, record, mergeStates, addError } from '../app/js/core/progress.js';

const units = [{ id: 'g001' }, { id: 'g002' }, { id: 'g003' }];

test('commands are recognized as typed by a person, and only as whole messages', () => {
  assert.equal(commandOf(' continuar.'), 'CONTINUAR');
  assert.equal(commandOf('Revisar!'), 'REVISAR');
  assert.equal(commandOf('shadowing'), 'SHADOWING');
  assert.equal(commandOf('posso continuar sem o livro?'), null);
  assert.equal(commandOf(''), null);
});

test('a first visit starts at the first unit and says it has no history', () => {
  assert.deepEqual(place(newState(), units), { unit: 'g001', step: 'grammar', i: 0, fresh: true });
});

test('coming back resumes the saved point; an unknown unit falls back to the first one still open', () => {
  const s = { ...newState(), pos: { unit: 'g002', step: 'listening', i: 3 } };
  assert.deepEqual(place(s, units), { unit: 'g002', step: 'listening', i: 3 });
  const lost = { ...newState(), pos: { unit: 'z999', step: 'final', i: 1 }, closed: ['g001'] };
  assert.deepEqual(place(lost, units), { unit: 'g002', step: 'grammar', i: 0, fresh: false });
  assert.deepEqual(place({ ...s, pos: { unit: 'g002', step: 'dictation', i: 3 } }, units), { unit: 'g002', step: 'grammar', i: 0 }, 'a step that does not exist opens the unit at its beginning');
});

test('the lesson opens on the first activity not done yet', () => {
  const acts = ['a', 'b', 'c', 'd'].map(id => ({ id }));
  assert.equal(firstOpen(acts, new Set(['a', 'b'])), 2);
  assert.equal(firstOpen(acts, new Set(['a', 'c']), 1), 1);
  assert.equal(firstOpen(acts, new Set(['a', 'b', 'c', 'd'])), 4);
});

test('a step is part done after one answer and done only when it is finished; the next one skips finished steps', () => {
  let s = record(newState(), { unit: 'g001', step: 'grammar', id: 'g001:grammar:t0.0', code: '1' });
  assert.equal(stepStatus(s, 'g001', 'grammar'), 'part');
  assert.equal(stepStatus(s, 'g001', 'vocab'), 'none');
  s = finishStep(finishStep(s, 'g001', 'grammar'), 'g001', 'book');
  assert.equal(stepStatus(s, 'g001', 'grammar'), 'done');
  assert.equal(nextStepOf(s, 'g001', 'grammar'), 'vocab');
  assert.equal(nextStepOf(s, 'g001', 'vocab'), 'listening');
  assert.equal(nextStepOf(s, 'g001', 'final'), null);
});

test('a finished step stays finished when two devices are joined', () => {
  const a = { ...finishStep(newState(), 'g001', 'grammar'), saved: 1 };
  const b = { ...record(newState(), { unit: 'g001', step: 'grammar', id: 'x', code: '1' }), saved: 2 };
  assert.equal(stepStatus(mergeStates(a, b), 'g001', 'grammar'), 'done');
});

test('closing a unit moves the point to the next unit, and the last one stays put', () => {
  const s = closeUnit(newState(), 'g001', units);
  assert.deepEqual(s.closed, ['g001']);
  assert.deepEqual(s.pos, { unit: 'g002', step: 'grammar', i: 0 });
  const end = closeUnit({ ...newState(), pos: { unit: 'g003', step: 'final', i: 0 } }, 'g003', units);
  assert.deepEqual(end.closed, ['g003']);
  assert.equal(end.pos.unit, 'g003');
});

test('a review brings open mistakes first and then the weakest items, never the ones from units that are not here', () => {
  let s = newState();
  s = addError(s, { unit: 'g001', mine: 'I have 22 years.', fix: "I'm 22.", why: '', tag: 'age' });
  s = record(s, { unit: 'g001', step: 'grammar', id: 'a', code: '0', mem: 'g001:s1' });
  s = record(s, { unit: 'g001', step: 'grammar', id: 'b', code: '1', mem: 'g001:s2' });
  s = record(s, { unit: 'g001', step: 'grammar', id: 'c', code: '0', mem: 'e:age' });
  s = record(s, { unit: 'q900', step: 'grammar', id: 'd', code: '0', mem: 'q900:s2' });
  const plan = reviewPlan(s, id => id === 'g001');
  assert.deepEqual(plan, { errors: ['age'], keys: ['g001:s1', 'g001:s2'] });
});

test('a sentence that is already an open mistake does not come twice in the same review', () => {
  let s = newState();
  s = addError(s, { unit: 'g001', mine: 'It cold.', fix: "It's cold.", why: '', tag: 'g001:s1' });
  for (const [id, code] of [['s1', '0'], ['s2', '0'], ['s3', '1']]) s = record(s, { unit: 'g001', step: 'grammar', id, code, mem: `g001:${id}` });
  assert.deepEqual(reviewPlan(s, () => true, { items: 2 }), { errors: ['g001:s1'], keys: ['g001:s2', 'g001:s3'] });
});

test('a pending item opens its own activity, not one whose id starts the same way', () => {
  const acts = ['1', '6', '11'].map(n => ({ id: `g002:book:ess:+2:${n}` }));
  assert.equal(actOf(acts, 'g002:book:ess:+2:11'), acts[2]);
  assert.equal(actOf(acts, 'g002:book:ess:+2:6:Exercício adicional 2, item 7 ilegível'), acts[1]);
  assert.equal(actOf(acts, 'g002:book:bas:2.1:1'), undefined);
});
