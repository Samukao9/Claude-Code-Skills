import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FIGS } from '../src/figures.js';

test('inspection drawing works for code A, whose in-use range is not printed', () => {
  const s = FIGS.inspectionRange('A');
  assert.match(s, /Inspection range: twist 5–11 · lean 18–40 Nm/);
  assert.match(s, /In-use range: not printed on the chart \(p\.71\)/);
});

test('inspection drawing can be titled for the toe piece or the heel piece', () => {
  const s = FIGS.inspectionRange('I', 'Toe piece (twist): Skier Code I');
  assert.match(s, /Toe piece \(twist\): Skier Code I/);
  assert.doesNotMatch(s, /Example: Skier Code/);
});
