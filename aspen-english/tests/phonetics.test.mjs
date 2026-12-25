import test from 'node:test';
import assert from 'node:assert/strict';
import { toEntry, annotate, chunk, signs } from '../app/js/core/phonetics.js';

test('converts ARPAbet to American IPA with the stress mark before the syllable', () => {
  assert.equal(toEntry('HH AH0 L OW1').ipa, 'həˈloʊ');
  assert.equal(toEntry('R EH1 N T AH0 L').ipa, 'ˈrɛntəl');
  assert.equal(toEntry('IH0 K S P IH1 R IY0 AH0 N S').ipa, 'ɪkˈspɪriəns');
  assert.equal(toEntry('IH2 N F ER0 M EY1 SH AH0 N').ipa, 'ˌɪnfɚˈmeɪʃən');
  assert.equal(toEntry('W ER1 K').ipa, 'wɝk');
});

test('leaves words of one syllable without a stress mark', () => {
  assert.equal(toEntry('B UW1 T').ipa, 'but');
  assert.equal(toEntry('DH AH0').ipa, 'ðə');
});

test('counts syllables and points at the strong one', () => {
  assert.deepEqual([toEntry('IH0 K S P IH1 R IY0 AH0 N S').syl, toEntry('IH0 K S P IH1 R IY0 AH0 N S').strong], [4, 2]);
  assert.deepEqual([toEntry('B UW1 T').syl, toEntry('B UW1 T').strong], [1, 1]);
});

test('flags the American flap T inside a word', () => {
  assert.equal(toEntry('W AO1 T ER0').flap, true);
  assert.equal(toEntry('AH0 T AE1 K').flap, undefined);
  assert.equal(toEntry('HH OW0 T EH1 L').flap, undefined);
});

const DICT = {
  what: 'W AH1 T', time: 'T AY1 M', is: 'IH1 Z', it: 'IH1 T', get: 'G EH1 T', up: 'AH1 P', did: 'D IH1 D', you: 'Y UW1', eat: 'IY1 T',
  "i'm": 'AY1 M', going: 'G OW1 IH0 NG', to: 'T UW1', leave: 'L IY1 V', the: 'DH AH0', store: 'S T AO1 R', want: 'W AA1 N T', a: 'AH0', coffee: 'K AO1 F IY0',
  can: 'K AE1 N', "can't": 'K AE1 N T', swim: 'S W IH1 M', i: 'AY1', am: 'AE1 M', tired: 'T AY1 ER0 D', go: 'G OW1', out: 'AW1 T', now: 'N AW1', of: 'AH1 V',
};
const look = w => (DICT[w] ? toEntry(DICT[w]) : null);
const strong = s => annotate(s, look).words.filter(w => w.strong).map(w => w.w);
const says = s => annotate(s, look).notes.map(n => [n.span, n.says]);

test('marks content words as strong and function words as weak', () => {
  assert.deepEqual(strong('What time is it?'), ['What', 'time']);
  assert.deepEqual(strong('I can swim.'), ['swim']);
});

test('keeps negatives strong, because "can" and "can\'t" differ by stress', () => {
  assert.deepEqual(strong("I can't swim."), ["can't", 'swim']);
});

test('links a final consonant to the next vowel, never across punctuation', () => {
  const link = s => annotate(s, look).words.map(w => w.link ?? '');
  assert.deepEqual(link('Leave it'), ['‿', '']);
  assert.deepEqual(link('Now, it is'), ['', '‿', '']);
});

test('explains the flap between words', () => {
  assert.ok(says('Get up now').some(([s, x]) => s === 'Get up' && x.includes('ɾ')));
});

test('explains reductions, and reads "going to" as gonna only before a verb', () => {
  assert.deepEqual(says("I'm going to leave")[0], ['going to', 'gonna']);
  assert.ok(!says("I'm going to the store").some(([, x]) => x === 'gonna'));
  assert.ok(says('I want to eat').some(([s, x]) => s === 'want to' && x === 'wanna'));
  assert.ok(says('Did you eat').some(([s, x]) => s === 'Did you' && x === 'didja'));
});

test('splits a long sentence into breath groups for shadowing', () => {
  assert.deepEqual(chunk('If the boots hurt, tell me before you leave the shop.'), ['If the boots hurt,', 'tell me', 'before you leave the shop.']);
  assert.deepEqual(chunk("I'm late."), ["I'm late."]);
});

test('"there" is weak when it only opens the sentence and strong when it is a place', () => {
  const says = (s, i) => annotate(s, w => DICT[w] ? toEntry(DICT[w]) : w === 'there' ? toEntry('DH EH1 R') : null).words[i].ipa;
  assert.equal(says('There is a line.', 0), 'ðɚ');
  assert.equal(says('Is there a line?', 1), 'ðɚ');
  assert.equal(says('The boots over there with them are wet.', 3), 'ðɛr');
  assert.equal(says('It is there.', 2), 'ðɛr');
});

test('sounds stand between slashes, and signs for rhythm, tone and short forms stand alone', () => {
  assert.equal(signs('ʊ u'), '/ʊ/ /u/');
  assert.equal(signs('-ˈtin -ti'), '/-ˈtin/ /-ti/');
  assert.equal(signs('/'), '/');
  assert.equal(signs('ˈ'), 'ˈ');
  assert.equal(signs('↗↘'), '↗↘');
  assert.equal(signs("'m 're 's"), "'m 're 's");
});
