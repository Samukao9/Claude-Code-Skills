import test from 'node:test';
import assert from 'node:assert/strict';
import { pronounce, oneStress, parsePronunciation, parseSounds } from '../tools/pron.mjs';

const dict = { boot: 'B UW1 T', watch: 'W AA1 CH', rent: 'R EH1 N T', snow: 'S N OW1', pants: 'P AE1 N T S', board: 'B AO1 R D', live: 'L AY1 V', call: 'K AO1 L', walk: 'W AO1 K', make: 'M EY1 K', stop: 'S T AA1 P', happy: 'HH AE1 P IY0', slow: 'S L OW1' };

test('uses the course override before the dictionary', () => {
  assert.equal(pronounce('live', dict, { live: { arpa: 'L IH1 V' } }), 'L IH1 V');
  assert.equal(pronounce('boot', dict, {}), 'B UW1 T');
});

test('derives regular endings with the right final sound', () => {
  assert.equal(pronounce('boots', dict, {}), 'B UW1 T S');
  assert.equal(pronounce('calls', dict, {}), 'K AO1 L Z');
  assert.equal(pronounce('watches', dict, {}), 'W AA1 CH IH0 Z');
  assert.equal(pronounce("boot's", dict, {}), 'B UW1 T S');
  assert.equal(pronounce('rented', dict, {}), 'R EH1 N T IH0 D');
  assert.equal(pronounce('walked', dict, {}), 'W AO1 K T');
  assert.equal(pronounce('called', dict, {}), 'K AO1 L D');
  assert.equal(pronounce('making', dict, {}), 'M EY1 K IH0 NG');
  assert.equal(pronounce('stopping', dict, {}), 'S T AA1 P IH0 NG');
  assert.equal(pronounce('slowly', dict, {}), 'S L OW1 L IY0');
});

test('builds a compound from two known words, with the first one stronger', () => {
  assert.equal(pronounce('snowpants', dict, {}), 'S N OW1 P AE2 N T S');
});

test('admits when it does not know', () => {
  assert.equal(pronounce('zzyzx', dict, {}), null);
});

test('a word with two main stresses teaches the wrong rhythm, so it has to be settled by hand', () => {
  assert.ok(!oneStress('N IH1 R B AY1'));
  assert.ok(oneStress('N IH2 R B AY1'));
  assert.ok(oneStress('DH AH0'));
});

test('reads the override file', () => {
  assert.deepEqual(parsePronunciation('// note\nlive | L IH1 V | L AY1 V | verbo; "live music" é adjetivo\nrecife | R EH0 S IY1 F IY0\n'), {
    live: { arpa: 'L IH1 V', other: 'L AY1 V', note: 'verbo; "live music" é adjetivo' }, recife: { arpa: 'R EH0 S IY1 F IY0' },
  });
});

test('reads the sound library', () => {
  assert.deepEqual(parseSounds('# h | h | H aspirado\nmouth: Sopro leve.\ntrap: Deixar mudo.\nwords: house, help\npairs: hat/at, hold/old\nline: Help her.\n'), {
    h: { id: 'h', ipa: 'h', name: 'H aspirado', mouth: 'Sopro leve.', trap: 'Deixar mudo.', words: ['house', 'help'], pairs: [['hat', 'at'], ['hold', 'old']], line: 'Help her.' },
  });
});
