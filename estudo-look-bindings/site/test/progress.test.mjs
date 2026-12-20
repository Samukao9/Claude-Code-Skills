import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  emptyProgress, hasProgress, recordCheck, recordExam, recordCard, recordDrill, setLastLesson,
  mergeProgress, lessonDone, chapterStats, continueLesson,
} from '../src/lib/progress.js';

const L = [
  { id: 'a', chapter: 1, checks: [{}, {}, {}] },
  { id: 'b', chapter: 1, checks: [{}, {}, {}] },
  { id: 'c', chapter: 2, checks: [{}, {}] },
];
const deepFreeze = o => {
  Object.values(o).forEach(v => v && typeof v === 'object' && deepFreeze(v));
  return Object.freeze(o);
};
const allRight = (p, id, n, t) => { for (let i = 0; i < n; i++) p = recordCheck(p, id, i, true, t + i); return p; };

test('empty progress has nothing done', () => {
  const p = emptyProgress();
  assert.equal(hasProgress(p), false);
  assert.deepEqual(chapterStats(L, p).map(c => [c.chapter, c.done, c.total, c.pct, c.lessonsDone]),
    [[1, 0, 6, 0, 0], [2, 0, 2, 0, 0]]);
});

test('a right answer is kept even if a later answer is wrong', () => {
  let p = recordCheck(emptyProgress(), 'a', 0, true, 10);
  p = recordCheck(p, 'a', 0, false, 20);
  assert.equal(p.lessons.a.checks[0], true);
  assert.equal(hasProgress(p), true);
});

test('a lesson is done when all its checks are right', () => {
  const p = allRight(emptyProgress(), 'a', 3, 10);
  assert.equal(lessonDone(L[0], p), true);
  assert.equal(lessonDone(L[1], p), false);
  const ch1 = chapterStats(L, p)[0];
  assert.deepEqual([ch1.done, ch1.total, ch1.pct, ch1.lessonsDone, ch1.lessons], [3, 6, 50, 1, ['a', 'b']]);
});

test('exam keeps the newest and the best result', () => {
  let p = recordExam(emptyProgress(), 'rental', { correct: 15, total: 20, passed: false, criticalMissed: [9] }, 100);
  p = recordExam(p, 'rental', { correct: 19, total: 20, passed: true, criticalMissed: [] }, 200);
  p = recordExam(p, 'rental', { correct: 12, total: 20, passed: false, criticalMissed: [8] }, 300);
  assert.deepEqual([p.exams.rental.last.correct, p.exams.rental.last.at], [12, 300]);
  assert.deepEqual([p.exams.rental.best.correct, p.exams.rental.best.passed], [19, true]);
});

test('continue: the last lesson if unfinished, else the first unfinished lesson', () => {
  let p = emptyProgress();
  assert.equal(continueLesson(L, p), 'a');
  p = setLastLesson(p, 'b', 5);
  assert.equal(continueLesson(L, p), 'b');
  p = allRight(p, 'b', 3, 6);
  assert.equal(continueLesson(L, p), 'a');
  p = allRight(p, 'a', 3, 9);
  assert.equal(continueLesson(L, p), 'c');
  p = allRight(p, 'c', 2, 12);
  assert.equal(continueLesson(L, p), null);
});

test('record functions and merge never change their inputs (db snapshots are frozen)', () => {
  const p = deepFreeze(recordCheck(emptyProgress(), 'a', 0, true, 5));
  assert.doesNotThrow(() => {
    recordCheck(p, 'a', 1, true, 6);
    recordExam(p, 'rental', { correct: 18, total: 20, passed: true, criticalMissed: [] }, 7);
    recordCard(p, { id: 'binding', box: 2, due: 9 }, 8);
    recordDrill(p, true, 9);
    setLastLesson(p, 'b', 10);
    mergeProgress(p, p);
  });
});

const twoDevices = () => {
  let a = recordCheck(emptyProgress(), 'a', 0, true, 10);
  a = recordCard(a, { id: 'brake', box: 3, due: 50 }, 40);
  a = setLastLesson(a, 'a', 41);
  a = recordExam(a, 'rental', { correct: 18, total: 20, passed: true, criticalMissed: [] }, 42);
  a = recordDrill(a, true, 43);
  let b = recordCheck(emptyProgress(), 'a', 1, true, 11);
  b = recordCheck(b, 'c', 0, true, 12);
  b = recordCard(b, { id: 'brake', box: 1, due: 60 }, 30);
  b = recordCard(b, { id: 'AFD', box: 2, due: 70 }, 31);
  b = setLastLesson(b, 'c', 50);
  b = recordExam(b, 'rental', { correct: 16, total: 20, passed: false, criticalMissed: [] }, 60);
  b = recordDrill(recordDrill(b, true, 61), false, 62);
  return [a, b];
};

test('merge joins two devices: right answers, newest card, newest place, best exam', () => {
  const [a, b] = twoDevices();
  const m = mergeProgress(a, b);
  assert.deepEqual(m.lessons.a.checks, { 0: true, 1: true });
  assert.equal(m.lessons.c.checks[0], true);
  assert.equal(m.cards.brake.box, 3);
  assert.equal(m.cards.AFD.box, 2);
  assert.equal(m.lastLesson.id, 'c');
  assert.equal(m.exams.rental.last.correct, 16);
  assert.equal(m.exams.rental.best.correct, 18);
  assert.deepEqual([m.drills.right, m.drills.total], [1, 2]);
  assert.equal(m.at, 62);
});

test('merge is order-independent and repeatable', () => {
  const [a, b] = twoDevices();
  const m = mergeProgress(a, b);
  assert.deepEqual(mergeProgress(b, a), m);
  assert.deepEqual(mergeProgress(m, b), m);
  assert.deepEqual(mergeProgress(m, m), m);
});

test('merge accepts missing or broken remote data', () => {
  const a = recordCheck(emptyProgress(), 'a', 0, true, 10);
  assert.deepEqual(mergeProgress(a, null), a);
  assert.deepEqual(mergeProgress(a, undefined), a);
  assert.deepEqual(mergeProgress(a, { lessons: 'junk', cards: 3, exams: null }), a);
});

test('sameProgress ignores the order of keys', async () => {
  const { sameProgress } = await import('../src/lib/progress.js');
  const [a, b] = twoDevices();
  const m1 = mergeProgress(a, b);
  const m2 = mergeProgress(b, a);
  const shuffled = JSON.parse(JSON.stringify({ at: m1.at, lastLesson: m1.lastLesson, drills: m1.drills, exams: m1.exams, cards: m1.cards, lessons: m1.lessons, v: 1 }));
  assert.equal(sameProgress(m1, m2), true);
  assert.equal(sameProgress(m1, shuffled), true);
  assert.equal(sameProgress(m1, recordDrill(m1, true, 99)), false);
  assert.equal(sameProgress(m1, null), false);
});

test('drills done on two devices add up after a merge', () => {
  let a = emptyProgress();
  a = recordDrill(a, true, 1, 'phone');
  a = recordDrill(a, true, 2, 'phone');
  const b = recordDrill(emptyProgress(), false, 3, 'laptop');
  const m = mergeProgress(a, b);
  assert.deepEqual([m.drills.right, m.drills.total], [2, 3]);
  const again = mergeProgress(m, recordDrill(a, true, 4, 'phone'));
  assert.deepEqual([again.drills.right, again.drills.total], [3, 4]);
});

test('drill counts saved before devices were tracked are kept', () => {
  const m = mergeProgress({ drills: { right: 3, total: 5 } }, null);
  assert.deepEqual([m.drills.right, m.drills.total], [3, 5]);
  const n = recordDrill(m, true, 9, 'phone');
  assert.deepEqual([n.drills.right, n.drills.total], [4, 6]);
  const back = mergeProgress(n, { drills: { right: 3, total: 5 } });
  assert.deepEqual([back.drills.right, back.drills.total], [4, 6]);
});
