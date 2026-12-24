import test from 'node:test';
import assert from 'node:assert/strict';
import { touch, queue } from '../app/js/core/memory.js';

test('a mistake comes back sooner than something answered right', () => {
  let mem = {};
  mem = touch(mem, 'right', '1', 10);
  mem = touch(mem, 'wrong', '0', 10);
  assert.deepEqual(queue(mem, 16).map(x => x.id), ['wrong']);
});

test('strength grows with first-try answers and stretches the gap', () => {
  let mem = {};
  for (const at of [1, 20, 80]) mem = touch(mem, 'a', '1', at);
  assert.equal(mem.a.s, 3);
  assert.deepEqual(queue(mem, 150), []);
  assert.deepEqual(queue(mem, 220).map(x => x.id), ['a']);
});

test('a lapse drops the strength and is remembered', () => {
  let mem = {};
  for (const at of [1, 20, 80]) mem = touch(mem, 'a', '1', at);
  mem = touch(mem, 'a', '0', 200);
  assert.deepEqual([mem.a.s, mem.a.x], [1, 1]);
});

test('help holds the strength where it was', () => {
  let mem = touch({}, 'a', '1', 1);
  mem = touch(mem, 'a', '2', 20);
  assert.equal(mem.a.s, 1);
});

test('an explicit review can ask for more than what is calling', () => {
  let mem = {};
  mem = touch(mem, 'fresh', '1', 99);
  mem = touch(mem, 'old', '0', 10);
  assert.deepEqual(queue(mem, 100, { atLeast: 2 }).map(x => x.id), ['old', 'fresh']);
});

test('skipping is not evidence', () => {
  assert.deepEqual(touch({}, 'a', 'k', 5), {});
});

test('no date takes part in the queue', () => {
  const mem = touch({}, 'a', '0', 3);
  assert.deepEqual(Object.keys(mem.a).sort(), ['at', 'n', 's', 'x']);
  assert.equal(mem.a.at, 3);
});
