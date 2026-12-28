import test from 'node:test';
import assert from 'node:assert/strict';
import { marks } from '../app/js/core/marks.js';
import { diffWords } from '../app/js/core/check.js';

const show = list => list.map(m => (m.hole ? '[+]' : m.off ? `[${m.text}]` : m.text)).join('');

test('the learner sees their own text, punctuation included, with the wrong words marked and a hole where one is missing', () => {
  const mine = 'My roommate have 30 years, and is from Chile.', fix = 'My roommate is 30, and is from Chile.';
  assert.equal(show(marks(mine, diffWords(mine, fix), 'a')), 'My roommate [have] 30 [years,] and is from Chile.');
  const short = 'Is very cold today.', right = "It's very cold today.";
  assert.equal(show(marks(short, diffWords(short, right), 'a')), '[Is] very cold today.');
  const hole = 'She works the bank.', full = 'She works at the bank.';
  assert.equal(show(marks(hole, diffWords(hole, full), 'a')), 'She works [+]the bank.');
});

test('the corrected text marks what changed', () => {
  const mine = 'She works the bank.', fix = 'She works at the bank.';
  assert.equal(show(marks(fix, diffWords(mine, fix), 'b')), 'She works [at] the bank.');
});

test('line breaks and money survive', () => {
  const mine = 'It cost $1,500.\nIt was a good deal', fix = 'It costs $1,500.\nIt was a good deal.';
  assert.equal(show(marks(mine, diffWords(mine, fix), 'a')), 'It [cost] $1,500.\nIt was a good deal');
});
