import test from 'node:test';
import assert from 'node:assert/strict';
import { unheard } from '../app/js/core/heard.js';

const SOUNDS = { there: 'ðɛr', their: 'ðɛr', to: 'tu', two: 'tu', too: 'tu', weak: 'wik', week: 'wik', ship: 'ʃɪp', sheep: 'ʃip', ice: 'aɪs', cream: 'krim' };
const of = (target, heard) => unheard(target, heard, w => SOUNDS[w.toLowerCase()]);
const missed = (target, heard) => of(target, heard).missed;

test('what speech recognition writes in its own way was heard: short forms, figures, words together, capitals and marks', () => {
  for (const [target, heard] of [
    ["I'm cold.", 'i am cold'], ['I am cold.', "I'm cold"], ["They're over there.", 'they are over there'], ["She doesn't ski.", 'she does not ski'], ["He's gone home.", 'he has gone home'],
    ["It's eight o'clock.", "it's 8:00"], ["It's eight o'clock.", "it's 8 o'clock"], ['We have twenty-two skis.', 'we have 22 skis'], ["It's five after six.", "it's 5 after 6"], ['Two hundred and eleven boots.', '211 boots'],
    ['He was born in nineteen ninety-eight.', 'he was born in 1998'], ['We won first prize.', 'we won 1st prize'], ['He came in 2nd.', 'he came in second'], ['He paid fifty dollars.', 'he paid $50'], ['He paid $50.', 'he paid fifty dollars'], ['Ten percent of it.', '10% of it'],
    ['OK, I see.', 'okay I see'], ['Okay, I see.', 'OK I see'], ['Mr. Shaw is here.', 'mister Shaw is here'], ['Dr. Lee called.', 'doctor Lee called'], ['Snow boots are warm.', 'snowboots are warm'], ['A notebook fell.', 'a note book fell'],
    ["I'm going to call her.", "I'm gonna call her"], ['It is a T-shirt.', 'it is a t-shirt'],
  ]) assert.deepEqual(of(target, heard), { missed: [], names: [], lost: [] }, `${target} | ${heard}`);
});

test('a word written as another one with the same sound was said right', () => {
  assert.deepEqual(missed('Their two coats are there.', 'there to coats are their'), []);
  assert.deepEqual(missed('I was too weak.', 'I was to week'), []);
  assert.deepEqual(missed('The ship is here.', 'the sheep is here'), ['ship']);
});

test('only the words that came out as something else are named, each one as it is in the text', () => {
  assert.deepEqual(missed('The ship leaves at eight.', 'the sheep leaves at 8'), ['ship']);
  assert.deepEqual(missed('We have twenty-two skis.', 'we have 22 keys'), ['skis']);
  assert.deepEqual(missed('We have twenty-two skis.', 'we have 20 skis'), ['twenty-two']);
  assert.deepEqual(missed("I can't hear you.", 'I can hear you'), ["can't"]);
  assert.deepEqual(missed('Close the door, please.', 'close a door please'), ['the']);
  assert.deepEqual(missed('She works here.', 'she work here'), ['works']);
  assert.deepEqual(missed("I'm in the third row.", 'I in the turd row'), ["I'm", 'third']);
});

test('a name that came back with another spelling is told apart, and the days and the months are words like any other', () => {
  assert.deepEqual(of('I work with Dev and Okafor.', "I work with Dave and O'Connor"), { missed: [], names: ['Dev', 'Okafor'], lost: [] });
  assert.deepEqual(missed('Come on Wednesday.', 'come on when is day'), ['Wednesday']);
  assert.deepEqual(missed('Boots are heavy. Coats are not.', 'boats are heavy goats are not'), ['Boots', 'Coats'], 'the first word of a sentence is not a name');
});

test('a long stretch with nothing heard in it was not mispronounced: it did not arrive', () => {
  const text = 'The lift opens at nine. Take your gloves, your helmet, and a warm scarf with you. The last chair leaves at four.';
  assert.deepEqual(of(text, 'the lift opens at 9'), { missed: [], names: [], lost: ['Take your gloves, your helmet, and a warm scarf with you. The last chair leaves at four'] });
  assert.deepEqual(of(text, 'the lift opens at 9 the last chair leaves at 4').lost, ['Take your gloves, your helmet, and a warm scarf with you']);
  assert.deepEqual(of('Close the door, please.', 'close the'), { missed: ['door', 'please'], names: [], lost: [] });
});
