import test from 'node:test';
import assert from 'node:assert/strict';
import { search, plain } from '../app/js/core/find.js';

const rows = [
  { k: 'unit', at: 'g001', t: 'am, is, are', s: 'ser e estar no presente' },
  { k: 'unit', at: 'g009', t: 'I have, I\'ve got', s: 'ter' },
  { k: 'ask', at: 'g001', i: 0, t: 'Por que I\'m hungry, e não I have hunger?' },
  { k: 'word', at: 'g003', t: 'hungry', s: 'com fome' },
  { k: 'word', at: 'g004', t: 'rental', s: 'aluguel' },
  { k: 'verb', at: 'have', t: 'have, had, had', s: 'ter' },
];
const found = q => search(rows, q).map(r => `${r.k}:${r.at}`);

test('accents, capitals and curly quotes make no difference', () => {
  assert.equal(plain('Você está? I’m'), 'voce esta i\'m');
  assert.deepEqual(found('PRESENTE'), ['unit:g001']);
});

test('the whole word comes before the part of a word, and units before their details', () => {
  assert.deepEqual(found('hungry'), ['word:g003', 'ask:g001']);
  assert.deepEqual(found('have')[0], 'verb:have');
  assert.deepEqual(found('ren'), ['word:g004']);
});

test('every word of the search has to be there, in any order', () => {
  assert.deepEqual(found('hunger por que'), ['ask:g001']);
  assert.deepEqual(found('hungry aluguel'), []);
});

test('nothing asked, nothing found, and the list has an end', () => {
  assert.deepEqual(found('  '), []);
  assert.equal(search(Array.from({ length: 90 }, () => rows[0]), 'am', 20).length, 20);
});

test('a form of a verb brings the verb before the units that use it', () => {
  const more = [{ k: 'unit', at: 'g011', t: 'worked, got, went' }, { k: 'unit', at: 'b006', t: 'the lights went out' }, { k: 'verb', at: 'go', t: 'go, went, gone', s: 'ir' }];
  assert.deepEqual(search(more, 'went').map(r => r.at), ['go', 'g011', 'b006']);
  assert.deepEqual(search(more, 'wen').map(r => r.k), ['unit', 'unit', 'verb'], 'only the whole form counts');
});
