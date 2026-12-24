import test from 'node:test';
import assert from 'node:assert/strict';
import { checkAnswer, diffWords, maskHint } from '../app/js/core/check.js';

const words = new Set(('i you he she it we they am is are was were be been not work works worked working do does did don have has had ' +
  'go goes went gone cold tired boots boot there their here hear the a an at in on to too two from for my your this these those like likes liked ' +
  'would will can could should better rather let us us people children receive friend friends beautiful weather color colour').split(' '));
const isWord = w => words.has(w);
const verdict = (answer, accepted, opts = {}) => checkAnswer(answer, [].concat(accepted), { isWord, ...opts }).verdict;

test('ignores case, final punctuation, extra spaces and curly quotes', () => {
  assert.equal(verdict('  i’m   COLD ', "I'm cold."), 'right');
  assert.equal(verdict("MY PARENTS' HOUSE", "My parents' house."), 'right');
});

test('treats a contraction and its full form as the same answer', () => {
  assert.equal(verdict('It is cold', "It's cold."), 'right');
  assert.equal(verdict("She's not here", "She isn't here."), 'right');
  assert.equal(verdict('She is not here', "She isn't here."), 'right');
  assert.equal(verdict('I cannot go', "I can't go."), 'right');
  assert.equal(verdict("They won't go", 'They will not go.'), 'right');
});

test('reads \'s as "has" only before a participle', () => {
  assert.equal(verdict('He has been here', "He's been here."), 'right');
  assert.equal(verdict('He has tired', "He's tired."), 'wrong');
});

test('reads \'d as "had" before a participle or "better", and as "would" elsewhere', () => {
  assert.equal(verdict('I would like this', "I'd like this."), 'right');
  assert.equal(verdict('You had better go', "You'd better go."), 'right');
  assert.equal(verdict('I had like this', "I'd like this."), 'wrong');
});

test('when the verb has one form for both, \'d can be "would" or "had"', () => {
  assert.equal(verdict('I would come every day', "I'd come every day."), 'right');
  assert.equal(verdict('He told her he had put it somewhere safe', "He told her he'd put it somewhere safe."), 'right');
  assert.equal(verdict('I would put a chair on it', "I'd put a chair on it."), 'right');
  assert.equal(verdict('She would succeed', "She'd succeed."), 'right');
  assert.equal(verdict('We had agreed on it', "We'd agreed on it."), 'right');
});

test('a question with \'s can stand for "has" when a participle comes later', () => {
  assert.equal(verdict('What has he done?', "What's he done?"), 'right');
  assert.equal(verdict("Where's she gone?", 'Where has she gone?'), 'right');
  assert.equal(verdict('What has he doing?', "What's he doing?"), 'wrong');
});

test('times, abbreviations and round hours can be written either way', () => {
  assert.equal(verdict('The bus leaves at 7:10', 'The bus leaves at seven ten.'), 'right');
  assert.equal(verdict('it opens at nine-thirty', 'It opens at 9:30.'), 'right');
  assert.equal(verdict('At 3 am', 'At three a.m.'), 'right');
  assert.equal(verdict('At 3 A.M.', 'At 3 a.m.'), 'right');
  assert.equal(verdict('She lives in the US', 'She lives in the U.S.'), 'right');
  assert.equal(verdict('at 7', "At seven o'clock."), 'right');
  assert.equal(verdict('at 7:00', 'At seven.'), 'right');
  assert.equal(verdict('I was born on May 9', 'I was born on May 9th.'), 'right');
  assert.equal(verdict('at 7:10', 'At 7:20.'), 'wrong');
  assert.equal(verdict('three hundred', '300'), 'right');
  assert.equal(verdict('in nineteen ninety-five', 'In 1995.'), 'right');
  assert.equal(verdict('two thousand eight', '2008'), 'right');
  assert.equal(verdict('two thousand and nine', '2008'), 'wrong');
  assert.equal(verdict('She was born in 1996', 'She was born in 1995.'), 'wrong', 'a wrong number is never a typo');
  assert.equal(verdict('It costs $2 million', 'It costs two million dollars.'), 'right');
  assert.equal(verdict('It opens at seven oh five', 'It opens at 7:05.'), 'right');
  assert.equal(verdict('a hundred people', 'One hundred people.'), 'right');
  assert.equal(verdict('She lives on the 21st floor', 'She lives on the twenty-first floor.'), 'right');
  assert.equal(verdict('I was born on July seventh', 'I was born on July 7.'), 'right');
  assert.equal(verdict('I have 1 brother', 'I have one brother.'), 'right');
  assert.equal(verdict('Rates rose 0.25%', 'Rates rose zero point two five percent.'), 'right');
  assert.equal(verdict('Give me the red one', 'Give me the red one.'), 'right');
  assert.equal(verdict('Six hundred eleven', '611.'), 'right');
  assert.equal(verdict('I have two', 'I have too.'), 'wrong');
});

test('an affirmative contraction cannot close a sentence', () => {
  assert.equal(verdict("Yes, it's.", 'Yes, it is.'), 'wrong');
  assert.equal(verdict("Yes, I'm", 'Yes, I am.'), 'wrong');
  assert.equal(verdict("No, it's not", "No, it isn't."), 'right');
  assert.equal(verdict("It is my brother's", "It's my brother's."), 'right');
});

test('accepts any registered alternative', () => {
  assert.equal(verdict('Are you cold?', ['Are you cold?', 'Do you feel cold?']), 'right');
  assert.equal(verdict('do you feel cold', ['Are you cold?', 'Do you feel cold?']), 'right');
});

test('demands the contraction when the exercise is about contractions', () => {
  assert.equal(verdict('It is cold', "It's cold.", { strictContractions: true }), 'wrong');
  assert.equal(verdict("it's cold", "It's cold.", { strictContractions: true }), 'right');
});

test('calls a misspelled non-word a typo and shows the right spelling', () => {
  const r = checkAnswer('I recieve boots', ['I receive boots.'], { isWord });
  assert.equal(r.verdict, 'typo');
  assert.deepEqual(r.typos, [{ got: 'recieve', want: 'receive' }]);
});

test('never excuses a grammar mistake as a typo', () => {
  assert.equal(verdict('He work here', 'He works here.'), 'wrong');
  assert.equal(verdict('There boots', 'Their boots'), 'wrong');
  assert.equal(verdict('He was here', 'He is here'), 'wrong');
});

test('an inflection is grammar even when the word list does not know it', () => {
  const nothing = () => false;
  assert.equal(checkAnswer('She climb here', ['She climbs here.'], { isWord: nothing }).verdict, 'wrong');
  assert.equal(checkAnswer('She climbs here yesterday', ['She climbed here yesterday.'], { isWord: nothing }).verdict, 'wrong');
  assert.equal(checkAnswer('She is runing', ['She is running.'], { isWord: nothing }).verdict, 'typo');
});

test('a spelling exercise wants exact spelling', () => {
  assert.equal(checkAnswer('runing', ['running'], { isWord: () => false, exactSpelling: true }).verdict, 'wrong');
});

test('accepts British spelling and number words', () => {
  assert.equal(verdict('I like this colour', 'I like this color.'), 'right');
  assert.equal(verdict('I am 22', 'I am twenty-two.'), 'right');
  assert.equal(verdict('It is twenty dollars', "It's $20."), 'right');
});

test('an empty answer is its own verdict', () => {
  assert.equal(verdict('   ', 'Yes'), 'empty');
});

test('says "close" when only one word separates the answer from the target', () => {
  const r = checkAnswer('I am in work', ['I am at work.'], { isWord });
  assert.equal(r.verdict, 'wrong');
  assert.equal(r.close, true);
  assert.equal(checkAnswer('boots', ['I am at work.'], { isWord }).close, false);
});

test('diffs word by word against the nearest accepted answer', () => {
  assert.deepEqual(diffWords('She work here now', 'She works here'), [
    { op: 'same', a: 'She', b: 'She' },
    { op: 'changed', a: 'work', b: 'works' },
    { op: 'same', a: 'here', b: 'here' },
    { op: 'extra', a: 'now' },
  ]);
  assert.deepEqual(diffWords('I tired', "I am tired"), [
    { op: 'same', a: 'I', b: 'I' },
    { op: 'missing', b: 'am' },
    { op: 'same', a: 'tired', b: 'tired' },
  ]);
});

test('the second hint keeps what is right and masks the rest', () => {
  assert.equal(maskHint('She work here', 'She works here.'), 'She w____ here');
  assert.equal(maskHint('', "It's cold."), "I_'_ c___");
});
