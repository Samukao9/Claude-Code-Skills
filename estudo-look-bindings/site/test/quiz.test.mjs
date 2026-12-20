import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreExam } from '../src/lib/quiz.js';
import { newCard, review, dueCards, DAY } from '../src/lib/srs.js';

const rental = {
  passMin: 17,
  critical: [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18],
  questions: Array.from({ length: 20 }, (_, i) => ({ n: i + 1, answer: 0 })),
};
const allRightExcept = (...wrong) =>
  Object.fromEntries(rental.questions.map(q => [q.n, wrong.includes(q.n) ? 1 : 0]));

test('17/20 with questions 8-18 right passes', () => {
  const r = scoreExam(rental, allRightExcept(1, 2, 19));
  assert.deepEqual(r, { correct: 17, total: 20, passed: true, criticalMissed: [] });
});

test('19/20 with question 10 wrong fails', () => {
  const r = scoreExam(rental, allRightExcept(10));
  assert.equal(r.correct, 19);
  assert.equal(r.passed, false);
  assert.deepEqual(r.criticalMissed, [10]);
});

test('16/20 fails even with every critical question right', () => {
  const r = scoreExam(rental, allRightExcept(1, 2, 3, 19));
  assert.equal(r.correct, 16);
  assert.equal(r.passed, false);
});

test('an unanswered question counts as wrong', () => {
  const answers = allRightExcept();
  delete answers[20];
  assert.equal(scoreExam(rental, answers).correct, 19);
});

test('Leitner: a right answer moves the card up one box', () => {
  const c = review(newCard('x'), true, 1000);
  assert.equal(c.box, 2);
  assert.equal(c.due, 1000 + 1 * DAY);
});

test('Leitner: a wrong answer sends the card back to box 1, due now', () => {
  const c = review({ id: 'x', box: 4, due: 0 }, false, 5000);
  assert.equal(c.box, 1);
  assert.equal(c.due, 5000);
});

test('Leitner: box never goes above 5 and box 5 waits 14 days', () => {
  const c = review({ id: 'x', box: 5, due: 0 }, true, 0);
  assert.equal(c.box, 5);
  assert.equal(c.due, 14 * DAY);
});

test('dueCards returns only cards whose time has come', () => {
  const cards = [{ id: 'a', box: 1, due: 0 }, { id: 'b', box: 2, due: 10 * DAY }];
  assert.deepEqual(dueCards(cards, DAY).map(c => c.id), ['a']);
});
