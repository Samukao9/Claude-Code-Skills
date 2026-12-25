import test from 'node:test';
import assert from 'node:assert/strict';
import { pronounce, oneStress, parsePronunciation, parseSounds, unheard } from '../tools/pron.mjs';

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

test('a unit that announces a sound has to carry it in its words or in its line', () => {
  const arpa = { usually: 'Y UW1 ZH AH0 W AH0 L IY0', nation: 'N EY1 SH AH0 N', the: 'DH AH0', other: 'AH1 DH ER0', a: 'AH0', lot: 'L AA1 T', of: 'AH1 V', it: 'IH1 T', attack: 'AH0 T AE1 K', water: 'W AO1 T ER0', did: 'D IH1 D', you: 'Y UW1', call: 'K AO1 L', like: 'L AY1 K', up: 'AH1 P', give: 'G IH1 V', best: 'B EH1 S T', street: 'S T R IY1 T' };
  const missing = (use, words, line = '') => unheard({ use, words, line }, w => arpa[w]);
  assert.deepEqual(missing(['tion', 'j-zh'], ['usually']), ['tion']);
  assert.deepEqual(missing(['tion'], ['usually'], 'The nation.'), []);
  assert.deepEqual(missing(['th-voiced', 'th-voiceless'], ['the other']), ['th-voiceless']);
  // An American T is a flap between vowels, inside a word or across two, unless the next vowel is the strong one.
  assert.deepEqual(missing(['flap-t'], ['water']), []);
  assert.deepEqual(missing(['flap-t'], ['a lot of it']), []);
  assert.deepEqual(missing(['flap-t'], ['attack']), ['flap-t']);
  assert.deepEqual(missing(['palatal'], ['did you']), []);
  assert.deepEqual(missing(['palatal'], ['did', 'you']), ['palatal']);
  assert.deepEqual(missing(['dark-l'], ['call']), []);
  assert.deepEqual(missing(['dark-l'], ['like']), ['dark-l']);
  assert.deepEqual(missing(['s-cluster'], ['best']), ['s-cluster']);
  assert.deepEqual(missing(['s-cluster'], ['best'], 'The best street.'), []);
  assert.deepEqual(missing(['phrasal-stress'], ['give it up']), []);
  assert.deepEqual(missing(['phrasal-stress'], ['the other']), ['phrasal-stress']);
  assert.deepEqual(missing(['rising', 'thought-groups'], ['the']), []);
});
