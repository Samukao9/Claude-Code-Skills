import test from 'node:test';
import assert from 'node:assert/strict';
import { search, plain, slug } from '../app/js/core/find.js';

const rows = [
  { k: 'unit', at: 'g001', t: 'am, is, are', s: 'ser e estar no presente' },
  { k: 'unit', at: 'g009', t: 'I have, I\'ve got', s: 'ter' },
  { k: 'ask', at: 'g001', i: 0, t: 'Por que I\'m hungry, e não I have hunger?' },
  { k: 'word', at: 'g003', t: 'hungry', s: 'com fome' },
  { k: 'word', at: 'g004', t: 'rental', s: 'aluguel' },
  { k: 'verb', at: 'have', t: 'have, had, had', s: 'ter' },
  { k: 'free', at: 'loja', t: 'Compras', s: 'aluguel de esqui' },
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

test('the address of an item of a list has no spaces, accents or signs', () => {
  assert.equal(slug('foot, feet'), 'foot-feet');
  assert.equal(slug("I'd rather you stay"), "i'd-rather-you-stay");
  assert.equal(slug('Did you eat yet?'), 'did-you-eat-yet');
});

test('an item of a list comes after the unit and the reasons, and before single words', () => {
  const some = [{ k: 'word', at: 'g1', t: 'afraid' }, { k: 'list', at: 'x', t: 'afraid' }, { k: 'unit', at: 'g2', t: 'afraid' }];
  assert.deepEqual(search(some, 'afraid').map(r => r.k), ['unit', 'list', 'word']);
});

test('a plural finds the singular, after what has the plural itself', () => {
  const some = [{ k: 'list', at: 'x', t: 'tooth, teeth', s: 'dente' }, { k: 'word', at: 'g1', t: 'teeth', s: 'dentes' }, { k: 'word', at: 'g2', t: 'bus', s: 'ônibus' }];
  assert.deepEqual(search(some, 'dentes').map(r => r.at), ['g1', 'x']);
  assert.deepEqual(search(some, 'bus').map(r => r.at), ['g2']);
});

test('a conversation comes after what teaches the same word', () => {
  assert.deepEqual(found('aluguel'), ['word:g004', 'free:loja']);
});
