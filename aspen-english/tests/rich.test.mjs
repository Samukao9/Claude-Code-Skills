import test from 'node:test';
import assert from 'node:assert/strict';
import { rich, plain, apart } from '../app/js/core/rich.js';

const one = text => { const [b, ...rest] = rich(text); assert.equal(rest.length, 0); assert.equal(b.k, 'p'); return b.of; };

test('what comes between asterisks is English, and between two it is strong', () => {
  assert.deepEqual(one("Diga *I'm tired*, com **be**."), ['Diga ', { en: "I'm tired" }, ', com ', { b: 'be' }, '.']);
  assert.deepEqual(one('Compare `for` e _since_: ***cuidado***'), ['Compare ', { en: 'for' }, ' e ', { en: 'since' }, ': ', { b: 'cuidado' }]);
  assert.deepEqual(one('"*She\'s late*" e (*he\'s not*)'), ['"', { en: "She's late" }, '" e (', { en: "he's not" }, ')']);
});

test('lines with a dash or a number are lists, and an empty line opens a paragraph', () => {
  assert.deepEqual(rich('Veja:\n- *am* com I\n* *is* com he\n\n1. a\n2) b\n\nfim\nde linha'), [
    { k: 'p', of: ['Veja:'] },
    { k: 'ul', items: [[{ en: 'am' }, ' com I'], [{ en: 'is' }, ' com he']] },
    { k: 'ol', items: [['a'], ['b']] },
    { k: 'p', of: ['fim\nde linha'] },
  ]);
  assert.deepEqual(rich('- um\n  segue\n- dois'), [{ k: 'ul', items: [['um\nsegue'], ['dois']] }]);
});

test('a heading is a strong line, and a quote or a rule leaves only its text', () => {
  assert.deepEqual(rich('## Por quê\n> Porque sim\n---'), [{ k: 'p', of: [{ b: 'Por quê' }] }, { k: 'p', of: ['Porque sim'] }]);
});

test('what is not a mark stays as it was written', () => {
  for (const s of ['5 * 3 * 2 = 30', '*I have 22 years is wrong', 'I ___ tired. She ___ late.', 'a snake_case_name', '2*3*4', 'He __ here']) assert.deepEqual(one(s), [s]);
  assert.deepEqual(one("*I have 22 years is wrong, but *I'm 22* works"), ['*I have 22 years is wrong, but ', { en: "I'm 22" }, ' works']);
});

test('an answer that is still arriving shows no half marks', () => {
  assert.deepEqual(one('Use **be'), ['Use ', { b: 'be' }]);
  assert.deepEqual(one('Use **'), ['Use ']);
  assert.deepEqual(rich(''), []);
});

test('plain takes the marks out and keeps the words', () => {
  assert.equal(plain("Depois de **since**, use *I've lived*. 5 * 3"), "Depois de since, use I've lived. 5 * 3");
  assert.equal(plain(undefined), undefined);
});

test('a short note keeps only the marks around its English, the ones the pages draw', () => {
  assert.equal(apart("Depois de `since`, use _I've lived_: **atenção**."), "Depois de *since*, use *I've lived*: atenção.");
  assert.equal(apart('*I have 22 years is wrong, 5 * 3'), 'I have 22 years is wrong, 5  3');
  assert.equal(apart(undefined), undefined);
});
