import test from 'node:test';
import assert from 'node:assert/strict';
import { checkAnswer, diffWords, diffMarks, maskHint } from '../app/js/core/check.js';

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

const known = w => isWord(w) || ['ill', 'id', 'lets', 'well', 'shell', 'shed', 'its', 'every', 'day', 'wipe', 'out', 'may', 'maybe', 'some', 'time', 'note', 'book'].includes(w);
const slips = (answer, target, opts = {}) => { const r = checkAnswer(answer, [target], { isWord: known, ...opts }); return [r.verdict, ...(r.typos ?? []).map(t => `${t.got} > ${t.want}`)]; };

test('a contraction without its apostrophe is a slip, even when the letters left make another word', () => {
  assert.deepEqual(slips('Im cold', "I'm cold."), ['typo', "Im > I'm"]);
  assert.deepEqual(slips('Ill go', "I'll go."), ['typo', "Ill > I'll"]);
  assert.deepEqual(slips('well', "we'll"), ['typo', "well > we'll"]);
  assert.deepEqual(slips('Lets go', "Let's go."), ['typo', "Lets > Let's"]);
  assert.deepEqual(slips('Id like boots', "I'd like boots."), ['typo', "Id > I'd"]);
  assert.deepEqual(slips('Im cold, she isnt here and I dont work', "I'm cold, she isn't here and I don't work."), ['typo', "Im > I'm", "isnt > isn't", "dont > don't"], 'any number of them');
});

test('its for it\'s, were for we\'re and a possessive without its mark stay mistakes', () => {
  assert.deepEqual(slips('Its cold', "It's cold."), ['wrong']);
  assert.deepEqual(slips('Were cold', "We're cold."), ['wrong']);
  assert.deepEqual(slips('My friends boots', "My friend's boots"), ['wrong']);
  assert.deepEqual(slips('Lets go', "Let's go.", { exactSpelling: true }), ['wrong']);
});

test('a word written apart or together is a slip', () => {
  assert.deepEqual(slips('wipe out', 'wipeout'), ['typo', 'wipe out > wipeout']);
  assert.deepEqual(slips('He is twentyone', 'He is twenty-one.'), ['typo', 'twentyone > twenty-one']);
  assert.deepEqual(slips('I work everyday here', 'I work every day here.'), ['typo', 'everyday > every day']);
  assert.deepEqual(slips('May be he is here', 'Maybe he is here.'), ['typo', 'May be > Maybe']);
  assert.deepEqual(slips('Im here everyday', "I'm here every day."), ['typo', "Im > I'm", 'everyday > every day'], 'together with a missing apostrophe');
  assert.deepEqual(slips('wipe out', 'wipeout', { exactSpelling: true }), ['wrong']);
  assert.deepEqual(slips('He is at work every day', 'He works every day.')[0], 'wrong');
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

test('a right answer says which words English writes with a capital letter', () => {
  const caps = (answer, target, opts = {}) => checkAnswer(answer, [target], { isWord, ...opts }).caps;
  assert.deepEqual(caps('i speak english on mondays', 'I speak English on Mondays.'), ['I', 'English', 'Mondays']);
  assert.equal(caps('I speak English on Mondays', 'I speak English on Mondays.'), undefined);
  assert.equal(caps('the shop is open. come in!', 'The shop is open. Come in!'), undefined, 'the start of a sentence takes one in Portuguese too');
  assert.equal(caps('she said, "come in."', 'She said, "Come in."'), undefined);
  assert.deepEqual(caps("i'm ready and i'll go", 'I am ready and I will go.'), ["I'm", "I'll"], 'as the learner wrote it');
  assert.deepEqual(caps('i know that i can', 'I know that I can.'), ['I'], 'once is enough');
  assert.equal(caps('I SPEAK ENGLISH', 'I speak English.'), undefined);
  assert.equal(caps('i speaks english', 'I speak English.'), undefined, 'a wrong answer has something else to look at');
  assert.deepEqual(caps('english', 'English', { inside: true }), ['English'], 'the piece of a sentence that goes in a gap');
  assert.equal(caps('are', 'Are'), undefined);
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

test('the -one and -body words are the same answer', () => {
  assert.equal(verdict('I need someone to help me', 'I need somebody to help me.'), 'right');
  assert.equal(verdict('No one called', 'Nobody called.'), 'right');
  assert.equal(verdict("There isn't anyone home", "There isn't anybody home."), 'right');
  assert.equal(verdict("Everybody's here", "Everyone's here."), 'right');
  assert.equal(verdict("Somebody's phone", "Someone's phone."), 'right');
  assert.equal(verdict('None called', 'Nobody called.'), 'wrong');
  assert.equal(verdict('Every one of us called', 'Everybody of us called.'), 'wrong');
});

test('a time expression can open or close a sentence, never split the verb from its object', () => {
  assert.equal(verdict('Last night we ate pizza.', 'We ate pizza last night.'), 'right');
  assert.equal(verdict('We ate pizza last night', 'Last night, we ate pizza.'), 'right');
  assert.equal(verdict('On Friday they sold the goat at the market', 'They sold the goat at the market on Friday.'), 'right');
  assert.equal(verdict('Every Sunday morning I wash the car', 'I wash the car every Sunday morning.'), 'right');
  assert.equal(verdict('10 minutes ago Tyler left', 'Tyler left ten minutes ago.'), 'right');
  assert.equal(verdict("Tonight I'll probably be late", "I'll probably be late tonight."), 'right');
  assert.equal(verdict('We ate last night pizza', 'We ate pizza last night.'), 'wrong');
  assert.equal(verdict('Last night we eat pizza', 'We ate pizza last night.'), 'wrong');
});

test('a clause with when, if or because can come first or last', () => {
  assert.equal(verdict("I'd help you if I had time", "If I had time, I'd help you."), 'right');
  assert.equal(verdict('When you called, I was sleeping', 'I was sleeping when you called.'), 'right');
  assert.equal(verdict('We went to the beach despite the rain', 'Despite the rain, we went to the beach.'), 'right');
  assert.equal(verdict("If I'd help you, I had time", "If I had time, I'd help you."), 'wrong');
});

test('two sentences keep their order', () => {
  assert.equal(verdict('I was tired last night. We ate', 'Last night I was tired. We ate.'), 'wrong');
  assert.equal(verdict('"Me too." "I am tired."', '"I am tired." "Me too."'), 'wrong');
});

test('a piece of a sentence is not rearranged', () => {
  assert.equal(verdict('is today', 'today is'), 'wrong');
});

test('an extra please is courtesy, a missing one is a missing word', () => {
  assert.equal(verdict('Could you lend me a pen, please?', 'Could you lend me a pen?'), 'right');
  assert.equal(verdict('Please could you lend me a pen?', 'Could you lend me a pen?'), 'right');
  assert.equal(verdict('Could you please lend me a pen?', 'Could you lend me a pen?'), 'right');
  assert.equal(verdict("Please don't be late", "Don't be late, please."), 'right');
  assert.equal(verdict('Two coffees', 'Two coffees, please.'), 'wrong');
  assert.equal(verdict('Could you lend please me a pen?', 'Could you lend me a pen?'), 'wrong');
});

test('the difference is shown against the order the learner chose', () => {
  const r = checkAnswer('Last night we eat pizza', ['We ate pizza last night.'], { isWord });
  assert.equal(r.target, 'Last night we ate pizza.');
  assert.equal(r.close, true);
  assert.equal(checkAnswer('If I have time, I would help you', ["I would help you if I had time."], { isWord }).target, 'If I had time, I would help you.');
});

test('the reordered sentence is written as English writes it', () => {
  const target = (answer, accepted) => checkAnswer(answer, [accepted], { isWord }).target;
  assert.equal(target('In case it rains take the umbrella', 'Take an umbrella in case it rains.'), 'In case it rains, take an umbrella.');
  assert.equal(target('We stayed at home as it rained', 'As it was raining, we stayed home.'), 'We stayed home as it was raining.');
  assert.equal(target('When you called Tyler slept', 'Tyler was sleeping when you called.'), 'When you called, Tyler was sleeping.');
  assert.equal(target('When you called I slept', 'I was sleeping when you called.'), 'When you called, I was sleeping.');
});

test('a preposition or a comparison never loses what it holds', () => {
  assert.equal(verdict("Yesterday it's been snowing since", "It's been snowing since yesterday."), 'wrong');
  assert.equal(verdict("If it's going to rain it looks as", "It looks as if it's going to rain."), 'wrong');
  assert.equal(verdict("Since yesterday it's been snowing", "It's been snowing since yesterday."), 'right');
});

test('two ways to write the same words show where they differ, marks and capitals included', () => {
  assert.deepEqual(diffMarks('The english class is on Monday.', 'The English class is on Monday.'), [['The', false], ['english', true], ['class is on Monday.', false]]);
  assert.deepEqual(diffMarks('It was late so, we left.', 'It was late, so we left.'), [['It was', false], ['late so,', true], ['we left.', false]], 'neighbors make one mark');
  assert.deepEqual(diffMarks("It's a ten minute walk.", "It's a ten-minute walk."), [["It's a", false], ['ten minute', true], ['walk.', false]]);
  assert.deepEqual(diffMarks("She's twentyone.", "She's twenty-one."), [["She's", false], ['twentyone.', true]]);
});

test('the British way to write a word is the same answer', () => {
  const pairs = `apologises>apologizes apologising>apologizing cancelling>canceling cosy>cozy criticise>criticize favour>favor honoured>honored humour>humor marvellous>marvelous
    moustache>mustache neighbourhood>neighborhood offence>offense practising>practicing recognise>recognize rumour>rumor snowploughs>snowplows specialises>specializes yoghurt>yogurt
    burnt>burned dreamt>dreamed spelt>spelled spoilt>spoiled leapt>leaped leant>leaned smelt>smelled towards>toward afterwards>afterward backwards>backward whilst>while amongst>among
    kerb>curb pyjamas>pajamas flavour>flavor harbour>harbor woollen>woolen skilful>skillful storeys>stories plough>plow mould>mold defence>defense analyse>analyze jeweller>jeweler maths>math`.split(/\s+/).map(p => p.split('>'));
  for (const [british, american] of pairs) {
    assert.equal(checkAnswer(`I said ${british} twice.`, [`I said ${american} twice.`]).verdict, 'right', british);
    assert.equal(checkAnswer(`I said ${american} twice.`, [`I said ${british} twice.`]).verdict, 'right', american);
  }
});

test('an answer marked with "~" is right English that is not what is asked: it is told apart from a mistake', () => {
  const accepted = ['have sold', '~sold'];
  assert.equal(checkAnswer("'ve sold", accepted, { after: ' the house' }).verdict, 'right');
  assert.equal(checkAnswer('sold', accepted).verdict, 'aside');
  assert.equal(checkAnswer('sold', accepted).target, 'have sold');
  const wrong = checkAnswer('selled', accepted, { isWord: w => w !== 'selled' });
  assert.equal(wrong.verdict, 'wrong');
  assert.equal(wrong.target, 'have sold', 'what is wrong is compared with the form in training');
});
