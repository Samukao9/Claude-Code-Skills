import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/lib/store.js';

test('falls back to memory when storage throws', () => {
  const broken = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  const s = createStore(broken);
  assert.equal(s.get('k', 'fallback'), 'fallback');
  s.set('k', { a: 1 });
  assert.deepEqual(s.get('k', null), { a: 1 });
});

test('falls back to memory when there is no storage at all', () => {
  const s = createStore(undefined);
  s.set('n', 3);
  assert.equal(s.get('n', 0), 3);
});

test('round-trips JSON through a working storage', () => {
  const data = {};
  const fake = { getItem: k => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); } };
  createStore(fake).set('p', [1, 2]);
  assert.deepEqual(createStore(fake).get('p', []), [1, 2]);
});
