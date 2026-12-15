import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeDrill, seeded } from '../src/lib/drill.js';
import { computeSetting } from '../src/lib/release.js';

test('seeded random numbers repeat for the same seed', () => {
  const a = seeded(42), b = seeded(42);
  for (let i = 0; i < 5; i++) {
    const x = a();
    assert.equal(x, b());
    assert.ok(x >= 0 && x < 1);
  }
});

test('the drill answer is the calculator result, once among 4 different options', () => {
  for (let s = 1; s <= 300; s++) {
    const d = makeDrill(seeded(s));
    const r = computeSetting(d.calc);
    assert.equal(r.ok, true, `seed ${s}`);
    assert.equal(d.answer, r.indicator.value, `seed ${s}`);
    assert.equal(d.options.length, 4, `seed ${s}`);
    assert.equal(new Set(d.options).size, 4, `seed ${s}`);
    assert.equal(d.options.filter(o => o === d.answer).length, 1, `seed ${s}`);
    assert.ok(d.options.every(o => typeof o === 'number' && o > 0), `seed ${s}`);
  }
});

test('drills use realistic skiers and types I, II and III', () => {
  const prefs = new Set();
  for (let s = 1; s <= 300; s++) {
    const { calc } = makeDrill(seeded(s));
    prefs.add(calc.pref);
    assert.ok(calc.lb >= 40 && calc.lb <= 260, `lb ${calc.lb}`);
    assert.ok(calc.inches >= 44 && calc.inches <= 79, `in ${calc.inches}`);
    assert.ok(calc.age >= 6 && calc.age <= 80, `age ${calc.age}`);
    assert.ok(calc.bsl >= 220 && calc.bsl <= 360, `bsl ${calc.bsl}`);
  }
  assert.deepEqual([...prefs].sort(), ['I', 'II', 'III']);
});
