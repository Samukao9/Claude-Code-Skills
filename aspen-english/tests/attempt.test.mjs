import test from 'node:test';
import assert from 'node:assert/strict';
import { startAttempt, submit, askHint, reveal, evidence } from '../app/js/core/attempt.js';

const full = { k: 'full', stem: 'She is late. (negative)', answers: ["She isn't late.", "She's not late."], hint: 'Use "not".', why: 'O "not" vem depois do be.' };
const pick = { k: 'pick', stem: 'My boots __ wet.', options: ['are', 'is', 'am'], hint: 'Boots é plural.' };
const gap = { k: 'gap', stem: [["I'm"], ' cold and she ', ['is', "'s"], ' tired.'] };

test('a right first answer closes the question as first-try evidence', () => {
  const a = submit(startAttempt(full), "she isn't late");
  assert.equal(a.status, 'right');
  assert.equal(evidence(a), '1');
});

test('a wrong answer shows the hint and keeps the solution hidden', () => {
  const a = submit(startAttempt(full), 'She not late');
  assert.equal(a.status, 'open');
  assert.deepEqual(a.hints, ['Use "not".']);
  assert.equal(a.solution, undefined);
});

test('the second wrong answer adds a masked hint, the third reveals the solution', () => {
  let a = submit(startAttempt(full), 'She not late');
  a = submit(a, 'She no late');
  assert.equal(a.status, 'open');
  assert.equal(a.hints.length, 2);
  assert.match(a.hints[1], /She .*_+.* late/);
  a = submit(a, 'She no is late');
  assert.equal(a.status, 'revealed');
  assert.equal(a.solution, "She isn't late.");
  assert.equal(evidence(a), '0');
});

test('a right answer after a hint or a retry counts as helped', () => {
  assert.equal(evidence(submit(askHint(startAttempt(full)), "She isn't late.")), '2');
  assert.equal(evidence(submit(submit(startAttempt(full), 'x y'), "She isn't late.")), '2');
});

test('the solution can only be revealed after one try', () => {
  assert.throws(() => reveal(startAttempt(full)), /tentativa/);
  assert.equal(reveal(submit(startAttempt(full), 'no idea')).status, 'revealed');
});

test('an empty answer is not an attempt', () => {
  const a = submit(startAttempt(full), '  ');
  assert.equal(a.tries, 0);
  assert.equal(a.last.verdict, 'empty');
});

test('a typo is accepted and pointed out', () => {
  const a = submit(startAttempt({ ...full, answers: ['I receive boots.'] }, { isWord: w => w !== 'recieve' }), 'I recieve boots');
  assert.equal(a.status, 'right');
  assert.equal(a.last.typos[0].want, 'receive');
});

test('in a choice, a wrong option is ruled out; the last one standing is a reveal', () => {
  let a = submit(startAttempt(pick), 'is');
  assert.equal(a.status, 'open');
  assert.deepEqual(a.ruledOut, ['is']);
  assert.deepEqual(a.hints, ['Boots é plural.']);
  a = submit(a, 'am');
  assert.equal(a.status, 'revealed');
  assert.equal(a.solution, 'are');
});

test('a contraction typed in a gap counts like its full form, and the other way round', () => {
  const typed = (before, accepted, after, answer) => submit(startAttempt({ k: 'gap', stem: [before, accepted, after] }), [answer]).status;
  assert.equal(typed('We ', ['will be having'], ' dinner.', "'ll be having"), 'right');
  assert.equal(typed('The bus ', ['has left'], '.', "'s left"), 'right');
  assert.equal(typed('It ', ['is snowing'], '.', "'s snowing"), 'right');
  assert.equal(typed('She ', ['had taken'], ' it.', "'d taken"), 'right');
  assert.equal(typed('I ', ['would take'], ' it.', "'d take"), 'right');
  assert.equal(typed('The man ', ["who's"], ' waving is the mayor.', 'who is'), 'right');
  assert.equal(typed('"', ["Here's"], ' what I can do."', 'Here is'), 'right');
  assert.equal(typed('I ', ['will take'], ' it.', "'d take"), 'open');
  assert.equal(typed('It ', ['was snowing'], '.', "'s snowing"), 'open');
  assert.equal(typed('Is he ready? Yes, ', ['he is'], '.', "he's"), 'open');
});

test('each gap is checked on its own', () => {
  let a = submit(startAttempt(gap), ["I'm", 'are']);
  assert.deepEqual(a.gaps, ['right', 'wrong']);
  assert.equal(a.status, 'open');
  a = submit(a, ["I'm", 'is']);
  assert.equal(a.status, 'right');
});

test('in test mode there is one try, no hint and no solution yet', () => {
  const a = submit(startAttempt(full, { mode: 'test' }), 'She not late');
  assert.equal(a.status, 'answered');
  assert.deepEqual(a.hints, []);
  assert.equal(a.solution, undefined);
  assert.equal(evidence(a), '0');
  assert.throws(() => askHint(startAttempt(full, { mode: 'test' })), /pista/);
});

test('a number asked for in words and typed in digits is not a try: it is only sent back', () => {
  const q = { k: 'gap', stem: ['We need ', ['thirteen'], ' (13) helmets.'], inWords: true };
  let a = submit(startAttempt(q), ['13']);
  assert.equal(a.last.verdict, 'digits');
  assert.equal(a.tries, 0);
  assert.equal(a.status, 'open');
  a = submit(a, ['thirteen']);
  assert.equal(evidence(a), '1');
  assert.equal(submit(startAttempt({ ...q, inWords: undefined }), ['13']).status, 'right', 'anywhere else digits are fine');
});
