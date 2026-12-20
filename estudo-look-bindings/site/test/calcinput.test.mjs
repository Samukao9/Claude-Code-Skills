import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcInput } from '../src/lib/calcinput.js';

const base = { wu: 'lb', w: '100', hu: 'ft', ft: '', inch: '58', cm: '', age: '30', pref: 'I', bsl: '280' };

test('a height typed only in the inches box counts', () => {
  assert.equal(calcInput(base).inches, 58);
});

test('feet and inches, feet only, no height, centimetres and kilograms', () => {
  assert.equal(calcInput({ ...base, ft: '4', inch: '8' }).inches, 56);
  assert.equal(calcInput({ ...base, ft: '5', inch: '' }).inches, 60);
  assert.equal(calcInput({ ...base, ft: '', inch: '' }).inches, undefined);
  assert.equal(calcInput({ ...base, hu: 'cm', cm: '150' }).cm, 150);
  assert.equal(calcInput({ ...base, wu: 'kg', w: '45' }).kg, 45);
  assert.deepEqual([calcInput(base).age, calcInput(base).pref, calcInput(base).bsl, calcInput(base).lb], [30, 'I', 280, 100]);
});
