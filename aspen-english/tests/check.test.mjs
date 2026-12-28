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

/** The course's sentence with a contraction, what else it can be in full, and what it never is. */
const IN_FULL = [
  ["She's been sick since Tuesday.", ['She has been sick since Tuesday.'], ['She is been sick since Tuesday.']],
  ["He's had breakfast.", ['He has had breakfast.'], ['He is had breakfast.']],
  ["He's lost his keys.", ['He has lost his keys.'], ['He is lost his keys.']],
  ["He's lost.", ['He is lost.', 'He has lost.'], []],
  ["He's opened three companies.", ['He has opened three companies.'], ['He is opened three companies.']],
  ["She's become famous.", ['She has become famous.'], ['She is become famous.']],
  ["It's rained all day.", ['It has rained all day.'], ['It is rained all day.']],
  ["What's happened?", ['What has happened?'], ['What is happened?']],
  ["He's gone home.", ['He has gone home.'], ['He is gone home.']],
  ["The cake's gone, so we eat the candles.", ['The cake is gone, so we eat the candles.', 'The cake has gone, so we eat the candles.'], []],
  ["He's finished the job.", ['He has finished the job.'], ['He is finished the job.']],
  ["He's almost finished.", ['He is almost finished.', 'He has almost finished.'], []],
  ["She's just left.", ['She has just left.'], ['She is just left.']],
  ["What's left?", ['What is left?'], []],
  ["The cable's come off a wheel.", ['The cable has come off a wheel.'], ['The cable is come off a wheel.']],
  ["You're the best thing that's ever interrupted me.", ["You are the best thing that has ever interrupted me."], ['You are the best thing that is ever interrupted me.']],
  ["He's told me.", ['He has told me.'], ['He is told me.']],
  ["She's changed a lot.", ['She has changed a lot.'], ['She is changed a lot.']],
  ["He's moved to Chicago.", ['He has moved to Chicago.'], ['He is moved to Chicago.']],
  ["It's used a lot.", ['It is used a lot.'], ['It has used a lot.']],
  ["He's used to driving on the left.", ['He is used to driving on the left.'], ['He has used to driving on the left.']],
  ["He's used my pen.", ['He has used my pen.'], ['He is used my pen.']],
  ["It's forbidden to feed the bears.", ['It is forbidden to feed the bears.'], ['It has forbidden to feed the bears.']],
  ["It's made in Wisconsin.", ['It is made in Wisconsin.'], ['It has made in Wisconsin.']],
  ["He's supposed to be here.", ['He is supposed to be here.'], ['He has supposed to be here.']],
  ["It's said that he ate nine eggs.", ['It is said that he ate nine eggs.'], ['It has said that he ate nine eggs.']],
  ["He's said to have eaten nine eggs.", ['He is said to have eaten nine eggs.'], ['He has said to have eaten nine eggs.']],
  ["He's said that he's sorry.", ["He has said that he's sorry."], ["He is said that he's sorry."]],
  ["She's known for being late.", ['She is known for being late.'], ['She has known for being late.']],
  ["He's terrified.", ['He is terrified.'], ['He has terrified.']],
  ["She's married a doctor.", ['She has married a doctor.'], ['She is married a doctor.']],
  ["She's married to a doctor.", ['She is married to a doctor.'], ['She has married to a doctor.']],
  ["He'd married a doctor.", ['He had married a doctor.'], ['He would married a doctor.']],
  ["The cake she's made is good.", ['The cake she has made is good.'], []],
];
test('what a contraction stands for depends on what comes after it', () => {
  const off = [];
  for (const [short, right, wrong] of IN_FULL) {
    for (const full of right) for (const [a, b] of [[full, short], [short, full]]) if (verdict(a, b) !== 'right') off.push(`${verdict(a, b)}: ${a}  (${b})`);
    for (const full of wrong) if (verdict(full, short) !== 'wrong') off.push(`${verdict(full, short)}: ${full}  (${short})`);
  }
  assert.deepEqual(off, []);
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

test('the wrong ending is a mistake of grammar, whatever happens to the letters before it', () => {
  for (const [answer, right] of [["I didn't haved time.", "I didn't have time."], ["He didn't comed.", "He didn't come."], ["Happiness didn't writed.", "Happiness didn't write."], ['How much luggages do you have?', 'How much luggage do you have?'],
    ['He studie at night.', 'He studies at night.'], ['three trie', 'three tries'], ['She is prettyer.', 'She is pretty.'], ['two wive', 'two wives'], ['two childrens', 'two children']]) assert.equal(verdict(answer, right), 'wrong', answer);
  // The right ending with a letter too many or too few is still a slip, and so is a last letter that was not typed.
  for (const [answer, right] of [['He stoped here.', 'He stopped here.'], ["I'm writting.", "I'm writing."], ['I am comeing.', 'I am coming.'], ['She studys at night.', 'She studies at night.'], ['two citys', 'two cities'], ['He studyed here.', 'He studied here.'], ['the prettyest girl', 'the prettiest girl'], ["I've forgoten.", "I've forgotten."], ['prettyer than you', 'prettier than you'], ['two childre', 'two children']]) assert.equal(verdict(answer, right), 'typo', answer);
});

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

test('each sentence, and each clause after a comma, can move its own time expression', () => {
  const ready = "I'll be ready in five minutes. I said that at six.", bye = "They said goodbye at nine, and by eleven they'd reached the car.";
  for (const [mine, theirs] of [
    ["In five minutes I'll be ready. I said that at six", ready], ["I'll be ready in five minutes. At six I said that", ready], ["In five minutes I'll be ready. At six I said that", ready],
    ["They said goodbye at nine, and they'd reached the car by eleven", bye], ["At nine they said goodbye, and by eleven they'd reached the car", bye],
    ['Prices usually fall in spring, but they are rising this year', 'Prices usually fall in spring, but this year they are rising.'],
    ['This year the company is losing money, so they are closing two offices', 'The company is losing money this year, so they are closing two offices.'],
    ['Yesterday Mr. Shaw called, and he was angry', 'Mr. Shaw called yesterday, and he was angry.'],
    ['Last night I was tired. We ate', 'I was tired last night. We ate.'],
    ["One conclusion: we're broke in May", "One conclusion: in May we're broke."], ['The shop is empty; tomorrow everybody comes back', 'The shop is empty; everybody comes back tomorrow.'],
    ['Sales rose, and by lunch the word "record" appeared', 'Sales rose, and the word "record" appeared by lunch.'], ['Yesterday he said "no"', 'He said "no" yesterday.'],
  ]) assert.equal(verdict(mine, theirs), 'right', mine);
  // Only the first word of a sentence takes the capital, also in the order that the learner chose.
  assert.equal(checkAnswer("one conclusion: we're broke in May", ["One conclusion: in May we're broke."]).target, "One conclusion: we're broke in May.");
  assert.equal(checkAnswer('The shop is empty; tomorrow we open', ['The shop is empty; we open tomorrow.']).target, 'The shop is empty; tomorrow we open.');
  for (const [mine, theirs] of [
    ["They said goodbye by eleven, and at nine they'd reached the car", bye], ["By eleven they said goodbye, and they'd reached the car at nine", bye],
    ["At six I'll be ready. I said that in five minutes", ready], ["In May: one conclusion, we're broke", "One conclusion: in May we're broke."], ['"Yesterday no", he said', 'He said "no" yesterday.'], ['We ate. Last night I was tired', 'Last night I was tired. We ate.'], ['I was tired. We ate last night', 'Last night I was tired. We ate.'],
  ]) assert.equal(verdict(mine, theirs), 'wrong', mine);
});

test('the expressions of time that open or close a sentence', () => {
  for (const [first, last] of [
    ["For ten years I've known her", "I've known her for ten years."], ['For a long time they looked at each other', 'They looked at each other for a long time.'],
    ["Sooner or later we'll have to tell her", "We'll have to tell her sooner or later."], ['Every other day I call my mother', 'I call my mother every other day.'],
    ["Twice I've had to change my number", "I've had to change my number twice."], ['At forty she ran away', 'She ran away at forty.'], ['At nine thirty the market opens', 'The market opens at nine thirty.'],
    ['During the trip I learned a lot', 'I learned a lot during the trip.'], ['At the end of the movie everybody was crying', 'Everybody was crying at the end of the movie.'],
    ['In seconds the money disappears', 'The money disappears in seconds.'], ['Two weeks later it was gone', 'It was gone two weeks later.'], ["This time the bank is right", 'The bank is right this time.'],
    ["All my life I've lived here", "I've lived here all my life."], ["So far this year it's gained seven percent", "It's gained seven percent so far this year."], ['Overnight they moved the money', 'They moved the money overnight.'],
    ['At first I was afraid of her', 'I was afraid of her at first.'], ['On a Sunday they closed the hill', 'They closed the hill on a Sunday.'], ['By lunch the word was out', 'The word was out by lunch.'],
    ["Lately you haven't come at all", "You haven't come at all lately."], ['Until Friday you are rich', 'You are rich until Friday.'], ['Next time call me first', 'Call me first next time.'],
    ["Since Thursday he's been at the dentist's", "He's been at the dentist's since Thursday."], ['By now even the cake knows', 'Even the cake knows by now.'],
  ]) { assert.equal(verdict(first, last), 'right', first); assert.equal(verdict(last, `${first}.`), 'right', last); }
  assert.equal(verdict('Suddenly nothing happened', 'Nothing happened suddenly.'), 'wrong', 'the other order says something else');
  assert.equal(verdict('We moved at nine the sofa', 'We moved the sofa at nine.'), 'wrong');
});

test('two sentences keep their order', () => {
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
  for (const s of ["Unless you're the pilot, sit down, please", "Unless you're the pilot please sit down", "Please, unless you're the pilot, sit down"]) assert.equal(verdict(s, "Unless you're the pilot, please sit down."), 'right', s);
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

const free = (answer, accepted, from = 'Uma frase.') => checkAnswer(answer, [].concat(accepted), { from }).verdict;

test('a sentence put into English: "that" may stay or go before a subject', () => {
  for (const [mine, theirs] of [
    ['I think he is right', 'I think that he is right.'], ['I hope that you like it', 'I hope you like it.'], ['The movie that we saw was long', 'The movie we saw was long.'],
    ['Tell her I called', 'Tell her that I called.'], ["I'm glad that the snow is back", "I'm glad the snow is back."], ["The people I work with are funny", 'The people who I work with are funny.'],
    ['He ran so fast nobody saw him', 'He ran so fast that nobody saw him.'],
  ]) assert.equal(free(mine, theirs), 'right', mine);
  assert.equal(verdict('I think he is right', 'I think that he is right.'), 'wrong', 'an exercise about the form keeps its words');
  assert.equal(free('The woman works here is my aunt', 'The woman that works here is my aunt.'), 'wrong');
  assert.equal(free('Is you?', 'Is that you?'), 'wrong');
  assert.equal(free('Now you are here we can start', 'Now that you are here, we can start.'), 'wrong');
  assert.equal(free("That's my brother", 'My brother.'), 'wrong');
});

test('a sentence put into English: "that", "who" and "which" change places only where the clause picks somebody out', () => {
  assert.equal(free("I don't trust people that don't like dogs", "I don't trust people who don't like dogs."), 'right');
  assert.equal(free('The key which opens this door is lost', 'The key that opens this door is lost.'), 'right');
  assert.equal(free('I know that did it', 'I know who did it.'), 'wrong');
  assert.equal(free("I don't know that you are", "I don't know who you are."), 'wrong');
  assert.equal(free('The guy to that I spoke left', 'The guy to whom I spoke left.'), 'wrong');
  assert.equal(free('My brother, that lives in Recife, is a cook', 'My brother, who lives in Recife, is a cook.'), 'wrong');
});

test('a sentence put into English: two words for one thing are the same answer', () => {
  for (const [mine, theirs] of [
    ['Thank you for coming', 'Thanks for coming.'], ['The children are asleep', 'The kids are asleep.'], ["My mother's car is old", "My mom's car is old."], ['The film was long', 'The movie was long.'],
    ['Perhaps she will come', 'Maybe she will come.'], ['Someday I will tell you', 'Some day I will tell you.'], ['There are lots of people here', 'There are a lot of people here.'],
    ['All of my socks have holes', 'All my socks have holes.'], ['Half the coffee is cold', 'Half of the coffee is cold.'], ['We love one another', 'We love each other.'], ["I'm scared of dogs", "I'm afraid of dogs."],
    ["I've got two sisters", 'I have two sisters.'], ['We have got to go', 'We have to go.'], ['My cell phone fell', 'My phone fell.'], ['It took around ten days', 'It took about ten days.'],
    ['You do not need to wait', "You don't have to wait."], ['She helped me to carry the skis', 'She helped me carry the skis.'], ['I like it as well', 'I like it too.'], ["It's near the station", "It's close to the station."],
    ['It took an entire week', 'It took a whole week.'], ['I need one hour', 'I need an hour.'], ['I am a bit tired', "I'm a little tired."],
  ]) for (const [a, b] of [[mine, theirs], [theirs, mine]]) assert.equal(free(a, b), 'right', `${a} / ${b}`);
  assert.equal(free('When did the film start?', 'When did the movie begin?'), 'right');
  assert.equal(free('Begin the car', 'Start the car.'), 'wrong', '"begin" does not do everything "start" does');
  assert.equal(free('Each season has its problems', 'Every season has its problems.'), 'right');
  assert.equal(free('I go each two days', 'I go every two days.'), 'wrong');
  assert.equal(free('I have a bit of sugar', 'I have a little of sugar.'), 'wrong');
  assert.equal(free('Thanks you for coming', 'Thank you for coming.'), 'wrong');
});

test('"esse" and "isso" are both "this" and "that"', () => {
  assert.equal(free('How much is that sweater?', 'How much is this sweater?', 'Quanto custa esse suéter?'), 'right');
  assert.equal(free('Whose are those gloves?', 'Whose are these gloves?', 'De quem são essas luvas?'), 'right');
  assert.equal(free('How much is that sweater?', 'How much is this sweater?', 'Quanto custa este suéter?'), 'wrong');
  assert.equal(free('How much is this sweater?', 'How much is that sweater?', 'Quanto custa aquele suéter?'), 'wrong');
  assert.equal(free('That is mine and this is yours', 'This is mine and that is yours.', 'Este é meu e esse é seu.'), 'wrong');
  assert.equal(free('How much is these sweater?', 'How much is this sweater?', 'Quanto custa esse suéter?'), 'wrong');
});

test('"só" is both "only" and "just"', () => {
  const from = 'É só o fim do capítulo.';
  assert.equal(free("It's just the end of the chapter", "It's only the end of the chapter.", from), 'right');
  assert.equal(free("I'm only calling to say hi", "I'm just calling to say hi.", 'Só estou ligando para dizer oi.'), 'right');
  assert.equal(free('There are just two eggs left', 'There are only two eggs left.', 'Só sobraram dois ovos.'), 'right');
  assert.equal(free('Only tell me the time', 'Just tell me the time.', 'Só me diga a hora.'), 'wrong', 'before an order there is only "just"');
  assert.equal(free('Just he knows', 'Only he knows.', 'Só ele sabe.'), 'wrong', 'before the subject there is only "only"');
  assert.equal(free("He's the just one here", "He's the only one here.", 'Só ele está aqui, é o único.'), 'wrong');
  assert.equal(free('I go just if you go', 'I go only if you go.', 'Só vou se você for.'), 'wrong');
  assert.equal(free('She has only left', 'She has just left.', 'Ela acabou de sair.'), 'wrong', 'without "só" they are not the same');
});

test('the twins keep their owners: the kids\' names, the children\'s names', () => {
  assert.equal(free("The kids' names are on the door", "The children's names are on the door."), 'right');
  assert.equal(free("My mom's car is here", "My mother's car is here."), 'right');
  assert.equal(free("The kid's names are on the door", "The children's names are on the door."), 'wrong');
});

test('the spelling of fast speech is right, and the full form is shown', () => {
  const said = (answer, accepted, opts) => { const r = checkAnswer(answer, [].concat(accepted), { isWord, ...opts }); return [r.verdict, (r.typos ?? []).map(t => `${t.got} > ${t.want}`).join(', ')]; };
  assert.deepEqual(said("I'm gonna call her", "I'm going to call her."), ['typo', 'gonna > going to']);
  assert.deepEqual(said('Do you wanna dance?', 'Do you want to dance?'), ['typo', 'wanna > want to']);
  assert.deepEqual(said('I gotta go', "I've got to go."), ['typo', 'gotta > have got to']);
  assert.deepEqual(said("I've gotta go", "I've got to go."), ['typo', 'gotta > got to']);
  assert.deepEqual(said('She gotta go', "She's got to go."), ['typo', 'gotta > has got to']);
  assert.deepEqual(said('gonna', 'going to'), ['typo', 'gonna > going to'], 'in a gap too');
  assert.deepEqual(said("I'm gonna call you", "I'm gonna call you."), ['right', '']);
  assert.equal(checkAnswer("I'm gonna call her", ["I'm going to call her."]).typos[0].spoken, true);
  assert.equal(said("I'm gonna the store", "I'm going to the store.")[0], 'wrong', 'before a place it does not exist');
  assert.equal(said('She gonna call him', 'She is going to call him.')[0], 'wrong');
});

test('after a question word, \'d can be "did"', () => {
  assert.equal(verdict("How'd you do that?", 'How did you do that?'), 'right');
  assert.equal(verdict("What'd she say?", 'What did she say?'), 'right');
  assert.equal(verdict("What'd you do if you were me?", 'What would you do if you were me?'), 'right');
  assert.equal(verdict("He'd you see?", 'He did you see?'), 'wrong');
});

test('a slip of spelling is still a slip when the sentence goes another right way', () => {
  const r = checkAnswer('I hope that the wether is good', ['I hope the weather is good.'], { from: 'Tomara que o tempo esteja bom.', isWord: w => w !== 'wether' });
  assert.equal(r.verdict, 'typo');
  assert.deepEqual(r.typos, [{ got: 'wether', want: 'weather' }]);
});

test('what differs is only what is wrong: another word for the same thing is not marked, and stays in the hint', () => {
  const from = 'As crianças adoram neve.', r = checkAnswer('Kids loves snow', ['Children love snow.'], { from });
  assert.deepEqual(r.diff.map(d => d.op), ['same', 'changed', 'same']);
  assert.equal(maskHint('Kids loves snow', 'Children love snow.', { from }), 'Kids l___ snow');
  assert.equal(checkAnswer('I think the man is a spi', ['I think that the man is a spy.'], { from }).target, 'I think the man is a spy.');
});

test('"vou fazer" is "I\'m going to do" and "I\'ll do", and an arrangement takes both', () => {
  const said = (from, theirs, ...mine) => mine.map(s => free(s, theirs, from));
  assert.deepEqual(said('Você vai adorar ela.', "You'll love her.", "You're going to love her.", 'You will love her', "You're gonna love her", 'You love her.', "You're loving her."), ['right', 'right', 'typo', 'wrong', 'wrong']);
  assert.deepEqual(said('O que você vai fazer no sábado?', 'What are you doing on Saturday?', 'What are you going to do on Saturday?', 'What will you do on Saturday?', 'What do you do on Saturday?'), ['right', 'right', 'wrong']);
  assert.deepEqual(said('Não vou sair hoje à noite.', "I'm not going out tonight.", "I won't go out tonight.", "I'm not going to go out tonight."), ['right', 'right']);
  assert.deepEqual(said('A empresa vai anunciar os resultados na quinta.', 'Is the company going to announce its results on Thursday?', 'Will the company announce its results on Thursday?'), ['right']);
  assert.deepEqual(said('Vai chover.', "It's going to rain.", "It'll rain.", "It's raining."), ['right', 'wrong'], '"it\'s raining" is now');
  assert.deepEqual(said('Eu atendo!', "I'll get it!", "I'm going to get it!"), ['wrong'], 'a decision of this moment');
  assert.deepEqual(said('Vamos ter que contar para ela.', "We'll have to tell her.", "We're going to have to tell her."), ['right']);
  assert.deepEqual(said('Vou à praia amanhã e vou nadar.', "I'm going to the beach tomorrow, and I'm going to swim.", "I'll go to the beach tomorrow, and I'll swim.", "I'm going to go to the beach tomorrow, and I'm going to swim.", "I'm going to the beach tomorrow, and I'm gonna swim."), ['right', 'right', 'typo']);
  assert.deepEqual(said('Os preços cairão em junho.', 'Prices will fall in June.', 'Prices are going to fall in June.'), ['right']);
});

test('the other way to say it has to be right too: the verb agrees with its subject', () => {
  const said = (from, theirs, ...mine) => mine.map(s => free(s, theirs, from));
  assert.deepEqual(said('Os preços vão cair.', 'Prices will fall.', 'Prices are going to fall.', 'Prices is going to fall.'), ['right', 'wrong']);
  assert.deepEqual(said('Eles vão adorar.', "They'll love it.", "They're going to love it.", 'They is going to love it.'), ['right', 'wrong']);
  assert.deepEqual(said('Ele vai ligar.', "He'll call.", "He's going to call.", 'He are going to call.', 'I am going to call.'), ['right', 'wrong', 'wrong']);
  assert.deepEqual(said('A empresa vai publicar?', 'Will the company publish it?', 'Is the company going to publish it?', 'Are the company going to publish it?'), ['right', 'wrong']);
  assert.deepEqual(said('O Tyler e a Grace vão ligar.', 'Tyler and Grace will call.', 'Tyler and Grace are going to call.'), ['right']);
  assert.deepEqual(said('Vai ter uma festa.', 'There will be a party.', "There's going to be a party."), ['right']);
  assert.deepEqual(said('Todo mundo vai rir.', 'Everybody will laugh.', "Everyone's going to laugh.", 'Everyone are going to laugh.'), ['right', 'wrong']);
  assert.deepEqual(said('Meus pais não vão ligar.', "My parents won't call.", "My parents aren't going to call.", "My parents isn't going to call."), ['right', 'wrong']);
});

test('"who" is for people and "which" for things, even where "that" does for both', () => {
  assert.equal(free('The man which lives here is a cook', 'The man who lives here is a cook.'), 'wrong');
  assert.equal(free('The key who opens this door is lost', 'The key that opens this door is lost.'), 'wrong');
  assert.equal(free('The goalie that lives here is a cook', 'The goalie who lives here is a cook.'), 'right');
  assert.equal(free('The guy who lives here is a cook', 'The guy that lives here is a cook.'), 'right');
  assert.equal(free('The car who I bought is red', 'The car I bought is red.'), 'wrong');
  assert.equal(free('The car which I bought is red', 'The car I bought is red.'), 'right');
  assert.equal(free('The people which I know are kind', 'The people I know are kind.'), 'wrong');
});
