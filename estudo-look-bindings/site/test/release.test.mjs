import { test } from 'node:test';
import assert from 'node:assert/strict';
import { codeFromWeight, codeFromHeight, computeSetting } from '../src/lib/release.js';

const ftIn = (ft, inch) => ft * 12 + inch;

test('p.70 worked example: code H gives 31 Nm twist, inspection 27-37, in-use 23-43', () => {
  const r = computeSetting({ lb: 100, inches: ftIn(4, 8), age: 30, pref: 'I', bsl: 280 });
  assert.equal(r.ok, true);
  assert.equal(r.finalCode, 'H');
  assert.equal(r.indicator.value, 3);
  assert.equal(r.twist, 31);
  assert.equal(r.fwd, 120);
  assert.deepEqual(r.inspection.twist, [27, 37]);
  assert.deepEqual(r.inUse.twist, [23, 43]);
  assert.deepEqual(r.inspection.fwd, [102, 141]);
  assert.deepEqual(r.inUse.fwd, [87, 165]);
});

// Every calculation question of both Technical Reviews (pp.80-81)
const EXAM_CASES = [
  ['Rental 8', 146, ftIn(5, 11), 'II', 22, 352, 4],
  ['Rental 9', 136, ftIn(4, 9), 'I', 18, 295, 3],
  ['Rental 10', 150, ftIn(6, 0), 'II', 52, 320, 5],
  ['Rental 11', 110, ftIn(5, 2), 'II', 40, 268, 5.5],
  ['Rental 12', 32, ftIn(3, 6), 'I', 3, 230, 0.75],
  ['Rental 13', 170, ftIn(6, 0), 'II', 50, 285, 6],
  ['Rental 14', 45, ftIn(4, 0), 'III', 9, 260, 1.25],
  ['Rental 15', 175, ftIn(5, 9), 'II', 28, 285, 7],
  ['Rental 16', 180, ftIn(6, 5), 'III', 54, 320, 7],
  ['Rental 17', 58, ftIn(3, 8), 'III', 9, 265, 2.5],
  ['Rental 18', 150, ftIn(5, 4), 'II', 58, 300, 4.5],
  ['Retail 11', 180, ftIn(5, 10), 'III', 40, 313, 7],
  ['Retail 12', 127, ftIn(5, 4), 'III', 23, 276, 7],
  ['Retail 13', 170, ftIn(5, 9), 'II', 57, 323, 5],
  ['Retail 14', 45, ftIn(4, 0), 'III', 9, 260, 1.25],
  ['Retail 15', 38, ftIn(3, 0), 'I', 3, 200, 0.75],
  ['Retail 16', 185, ftIn(5, 9), 'III', 29, 295, 8],
  ['Retail 17', 107, ftIn(5, 3), 'I', 18, 266, 3.5],
];
for (const [name, lb, inches, pref, age, bsl, want] of EXAM_CASES) {
  test(`exam ${name} gives indicator ${want}`, () => {
    const r = computeSetting({ lb, inches, pref, age, bsl });
    assert.equal(r.ok, true, r.error);
    assert.equal(r.indicator.value, want);
  });
}

test('boundaries: weight rows match the printed ranges', () => {
  assert.equal(codeFromWeight(21), null);
  assert.equal(codeFromWeight(22), 'A');
  assert.equal(codeFromWeight(29), 'A');
  assert.equal(codeFromWeight(30), 'B');
  assert.equal(codeFromWeight(47), 'C');
  assert.equal(codeFromWeight(48), 'D');
  assert.equal(codeFromWeight(107), 'H');
  assert.equal(codeFromWeight(108), 'I');
  assert.equal(codeFromWeight(209), 'L');
  assert.equal(codeFromWeight(210), 'M');
  assert.equal(codeFromWeight(400), 'M');
});

test('boundaries: height rows match the printed ranges', () => {
  assert.equal(codeFromHeight(ftIn(3, 0)), 'H');
  assert.equal(codeFromHeight(ftIn(4, 10)), 'H');
  assert.equal(codeFromHeight(ftIn(4, 11)), 'I');
  assert.equal(codeFromHeight(ftIn(5, 1)), 'I');
  assert.equal(codeFromHeight(ftIn(5, 2)), 'J');
  assert.equal(codeFromHeight(ftIn(5, 10)), 'K');
  assert.equal(codeFromHeight(ftIn(5, 11)), 'L');
  assert.equal(codeFromHeight(ftIn(6, 4)), 'L');
  assert.equal(codeFromHeight(ftIn(6, 5)), 'M');
});

test('boundaries: kg and cm are rounded to whole lb and inch first', () => {
  const r = computeSetting({ kg: 68, cm: 175, pref: 'I', age: 30, bsl: 300 });
  assert.equal(r.lb, 150);
  assert.equal(r.inches, 69);
  assert.equal(r.finalCode, 'K');
});

test('picks top code when weight and height disagree', () => {
  const r = computeSetting({ lb: 110, inches: ftIn(4, 8), pref: 'I', age: 30, bsl: 300 });
  assert.equal(r.weightCode, 'I');
  assert.equal(r.heightCode, 'H');
  assert.equal(r.baseCode, 'H');
});

test('light skier cap: under 48 lb, type III moves down only 1 row', () => {
  assert.equal(computeSetting({ lb: 45, pref: 'III', age: 30, bsl: 260 }).finalCode, 'D');
  assert.equal(computeSetting({ lb: 48, pref: 'III', age: 30, bsl: 260 }).finalCode, 'F');
});

test('29 lb and under: no further correction', () => {
  assert.equal(computeSetting({ lb: 25, pref: 'III', age: 5, bsl: 200 }).finalCode, 'A');
});

test('empty cell: move across the row to the nearest box with a value', () => {
  const h = computeSetting({ lb: 100, pref: 'I', age: 30, bsl: 240 });
  assert.equal(h.finalCode, 'H');
  assert.equal(h.indicator.value, 3.5);
  assert.equal(h.indicator.shifted, true);
  const a = computeSetting({ lb: 25, pref: 'I', age: 5, bsl: 300 });
  assert.equal(a.indicator.value, 0.75);
});

test('out of range: missing sole length or weight under the chart gives an error, not a crash', () => {
  assert.equal(computeSetting({ lb: 150, pref: 'I', age: 30, bsl: 0 }).ok, false);
  assert.equal(computeSetting({ lb: 150, pref: 'I', age: 30, bsl: NaN }).ok, false);
  assert.equal(computeSetting({ lb: 15, pref: 'I', age: 30, bsl: 300 }).ok, false);
  assert.equal(computeSetting({ lb: 150, pref: 'I', age: 30, bsl: 400 }).indicator.value, 4);
});

test('discretionary -I: toe moves up one row, heel stays (p.72)', () => {
  const r = computeSetting({ lb: 160, pref: '-I', age: 30, bsl: 300 });
  assert.equal(r.split.toe.code, 'J');
  assert.equal(r.split.heel.code, 'K');
  assert.equal(r.split.toe.indicator.value, 4.5);
  assert.equal(r.split.heel.indicator.value, 5.5);
});

test('discretionary III+: heel moves down one row from type III (p.72)', () => {
  const r = computeSetting({ lb: 130, pref: 'III+', age: 30, bsl: 300 });
  assert.equal(r.split.toe.code, 'L');
  assert.equal(r.split.heel.code, 'M');
});

test('-I is refused for skiers 38 lb and under (p.71 note 2)', () => {
  assert.equal(computeSetting({ lb: 38, pref: '-I', age: 6, bsl: 220 }).ok, false);
});

test('light skier cap also holds for III+: under 48 lb the heel goes no further than one row', () => {
  const r = computeSetting({ lb: 45, pref: 'III+', age: 30, bsl: 260 });
  assert.equal(r.finalCode, 'D');
  assert.equal(r.split, null);
  assert.equal(r.indicator.value, 1.5);
});

test('a sole length or weight that cannot be real is refused, not read off the chart', () => {
  for (const bsl of [28, 149, 421, 2800]) assert.equal(computeSetting({ lb: 150, pref: 'I', age: 30, bsl }).ok, false, `sole ${bsl} mm`);
  for (const bsl of [150, 190, 390, 420]) assert.equal(computeSetting({ lb: 150, pref: 'I', age: 30, bsl }).ok, true, `sole ${bsl} mm`);
  assert.equal(computeSetting({ lb: 1600, pref: 'I', age: 30, bsl: 300 }).ok, false);
  assert.equal(computeSetting({ kg: 900, pref: 'I', age: 30, bsl: 300 }).ok, false);
  assert.equal(computeSetting({ lb: 450, pref: 'I', age: 30, bsl: 300 }).ok, true);
});

test('every calculator step and every error also comes in Spanish', () => {
  const r = computeSetting({ lb: 140, inches: 68, pref: 'II', age: 55, bsl: 300 });
  assert.equal(r.ok, true);
  for (const s of r.steps) assert.ok(s.es && !/[ãõçâêô]/i.test(s.es), `step ${s.n}: ${s.es}`);
  assert.match(r.steps[0].es, /^Peso 140 lb/);
  const e = computeSetting({ lb: 0, inches: 68, pref: 'II', age: 30, bsl: 300 });
  assert.equal(e.errorEs, 'Escribe el peso del esquiador.');
});
