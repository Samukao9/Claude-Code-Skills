import test from 'node:test';
import assert from 'node:assert/strict';
import { conjugate, contracted, ingOf, edOf, sOf, TENSES } from '../app/js/core/tenses.js';

const irregular = { go: ['went', 'gone'], write: ['wrote', 'written'], have: ['had', 'had'], be: ['was/were', 'been'], get: ['got', 'gotten/got'] };
const say = (tense, subject, verb, form = '+') => conjugate({ tense, subject, verb, form, irregular }).map(p => p.text).join(' ').replace(/ ([?.])/g, '$1');

test('the endings follow the spelling rules', () => {
  assert.deepEqual(['work', 'watch', 'study', 'play', 'go', 'miss', 'have'].map(sOf), ['works', 'watches', 'studies', 'plays', 'goes', 'misses', 'has']);
  assert.deepEqual(['work', 'write', 'stop', 'study', 'lie', 'see', 'open', 'ski', 'begin'].map(ingOf), ['working', 'writing', 'stopping', 'studying', 'lying', 'seeing', 'opening', 'skiing', 'beginning']);
  assert.deepEqual(['work', 'love', 'stop', 'study', 'play', 'open', 'ski', 'fix'].map(edOf), ['worked', 'loved', 'stopped', 'studied', 'played', 'opened', 'skied', 'fixed']);
});

test('each of the twelve tenses, in the affirmative', () => {
  assert.equal(say('present-simple', 'She', 'work'), 'She works');
  assert.equal(say('present-continuous', 'I', 'write'), 'I am writing');
  assert.equal(say('present-perfect', 'He', 'go'), 'He has gone');
  assert.equal(say('present-perfect-continuous', 'They', 'work'), 'They have been working');
  assert.equal(say('past-simple', 'We', 'go'), 'We went');
  assert.equal(say('past-continuous', 'You', 'stop'), 'You were stopping');
  assert.equal(say('past-perfect', 'It', 'stop'), 'It had stopped');
  assert.equal(say('past-perfect-continuous', 'I', 'write'), 'I had been writing');
  assert.equal(say('future-simple', 'I', 'write'), 'I will write');
  assert.equal(say('future-continuous', 'She', 'work'), 'She will be working');
  assert.equal(say('future-perfect', 'They', 'write'), 'They will have written');
  assert.equal(say('future-perfect-continuous', 'We', 'work'), 'We will have been working');
});

test('negatives and questions move the right piece, and the verb gives its ending to the helper', () => {
  assert.equal(say('present-simple', 'She', 'work', '-'), 'She does not work');
  assert.equal(say('past-simple', 'She', 'go', '-'), 'She did not go');
  assert.equal(say('past-simple', 'She', 'go', '?'), 'Did she go?');
  assert.equal(say('present-simple', 'I', 'go', '?'), 'Do I go?');
  assert.equal(say('present-perfect', 'He', 'write', '?'), 'Has he written?');
  assert.equal(say('future-perfect-continuous', 'They', 'work', '-'), 'They will not have been working');
  assert.equal(say('present-continuous', 'I', 'work', '?'), 'Am I working?');
});

test('be is its own helper in the simple tenses', () => {
  assert.equal(say('present-simple', 'I', 'be'), 'I am');
  assert.equal(say('present-simple', 'They', 'be', '-'), 'They are not');
  assert.equal(say('past-simple', 'She', 'be', '?'), 'Was she?');
  assert.equal(say('past-simple', 'We', 'be'), 'We were');
  assert.equal(say('future-simple', 'I', 'be'), 'I will be');
  assert.equal(say('present-perfect', 'I', 'be'), 'I have been');
});

test('the four that stay outside the grid', () => {
  assert.equal(say('going-to', 'She', 'write'), 'She is going to write');
  assert.equal(say('used-to', 'I', 'work'), 'I used to work');
  assert.equal(say('used-to', 'I', 'work', '-'), 'I did not use to work');
  assert.equal(say('used-to', 'he', 'work', '?'), 'Did he use to work?');
  assert.equal(say('would', 'We', 'go', '?'), 'Would we go?');
  assert.equal(say('would-have', 'We', 'go'), 'We would have gone');
});

test('of two participles, the American one comes first', () => assert.equal(say('present-perfect', 'I', 'get'), 'I have gotten'));

test('each piece says what it is, so that the screen can color it', () => {
  assert.deepEqual(conjugate({ tense: 'present-perfect-continuous', subject: 'She', verb: 'work', form: '-', irregular }).map(p => p.k), ['subject', 'aux', 'not', 'aux', 'verb']);
  assert.equal(Object.keys(TENSES).length, 16);
});

test('what comes after the verb stays before the question mark', () => {
  assert.equal(conjugate({ tense: 'past-simple', subject: 'She', verb: 'go', rest: 'home', form: '?', irregular }).map(p => p.text).join(' '), 'Did she go home ?');
  assert.equal(conjugate({ tense: 'present-simple', subject: 'He', verb: 'be', rest: 'late', irregular }).map(p => p.text).join(' '), 'He is late');
});

test('what people really say, contracted', () => {
  const short = (tense, subject, verb, form = '+', rest) => contracted(conjugate({ tense, subject, verb, form, rest, irregular }));
  assert.equal(short('present-continuous', 'I', 'work'), "I'm working");
  assert.equal(short('present-perfect', 'She', 'go'), "She's gone");
  assert.equal(short('present-perfect', 'She', 'go', '-'), "She hasn't gone");
  assert.equal(short('past-perfect', 'They', 'go'), "They'd gone");
  assert.equal(short('future-simple', 'We', 'go', '-'), "We won't go");
  assert.equal(short('future-perfect', 'It', 'stop'), "It'll have stopped");
  assert.equal(short('present-continuous', 'I', 'work', '-'), "I'm not working");
  assert.equal(short('present-simple', 'He', 'work', '-'), "He doesn't work");
  assert.equal(short('present-simple', 'She', 'be', '+', 'late'), "She's late");
});

test('nothing to contract: a plain verb, a question, a past be, or a helper left alone at the end', () => {
  const short = (tense, subject, verb, form = '+') => contracted(conjugate({ tense, subject, verb, form, irregular }));
  assert.equal(short('present-simple', 'She', 'work'), null);
  assert.equal(short('present-perfect', 'She', 'go', '?'), null);
  assert.equal(short('past-continuous', 'She', 'work'), null);
  assert.equal(short('used-to', 'I', 'work'), null);
  assert.equal(short('present-simple', 'I', 'be'), null);
});
