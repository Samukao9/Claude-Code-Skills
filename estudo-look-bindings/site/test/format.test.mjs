import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pagesLabel, fold } from '../src/lib/format.js';

test('pagesLabel joins runs of pages', () => {
  assert.equal(pagesLabel([71]), 'Manual p.71');
  assert.equal(pagesLabel([3, 4, 6, 7, 8, 9]), 'Manual pp.3–4, 6–9');
  assert.equal(pagesLabel([11, 59, 61, 72]), 'Manual pp.11, 59, 61, 72');
  assert.equal(pagesLabel([70, 71, 72]), 'Manual pp.70–72');
});

test('fold ignores case and Portuguese accents for search', () => {
  assert.equal(fold('Manutenção'), 'manutencao');
  assert.equal(fold('À la carte'), 'a la carte');
  assert.ok(fold('Pressão Frontal').includes(fold('pressao')));
});
