import test from 'node:test';
import assert from 'node:assert/strict';
import { parseUnits, parseQuestion } from '../tools/parse.mjs';

const SAMPLE = `
// comments are ignored
# g001 | A1 | am, is, are
refs: ess 1; bas 1
pt: ser e estar no presente
goal: Say who you are.
scene: First morning at the rental counter.

~teach
English needs a subject in every sentence. || Em português dá para dizer só "está frio".
? {It's|It is} really cold today. || O que ocupa o lugar do sujeito? || Clima sempre leva "it".
"Be" has three forms.
? My boots __ wet. :: are | is | am
? [Negativa] She is late. => She isn't late. | She's not late.

~form
subject | + | -
I | {I'm} late | {I'm not} late

~watch
I have 22 years. => I'm 22. | I'm 22 years old. :: Idade usa "be".

~say
{I'm} not tired, {I'm} just cold. | Não estou cansado, só estou com frio. == I'm not tired, just cold.

~words
boot | noun | a shoe that covers the ankle | bota | These {boots} are too tight. | ski boots, boot up

~talk First day
Maya: Are you the new guy?
You: Yes, I'm on time, right?
? Where are they? :: at work | at home | on a bus
? Is he late? => No, he isn't. | No, he's on time.

~read A cold start
It's seven in the morning.
The shop is empty.

Maya is ready.
? Is the shop full? :: No, it's empty. | Yes, it is.

~sound
use: th-voiced, schwa
words: this, the, brother
line: This is the other brother.

~role
you: the new person at the counter
they: Walt, a regular who loves to talk
goal: Find out his boot size and say yours is ready.
twist: He says the boots are his brother's.
> Morning! Are you new here?
> And where are you from?

~write
Write a message to your roommate.
- three forms of "be"
- one negative sentence

~think
Explain the word "roommate".
Describe the room you are in.

~test
? The gloves {are|'re} in the box.
open: Your boss calls. Explain where you are.

# g002 | A1 | Questions with be
refs: int 2; azar c1 p2-6; azar c2 p12-20 e1-9; azar c2 p26 e17; azar c21 pA18-A20 e18-20
pt: perguntas
goal: Ask.
`;

const { units, errors } = parseUnits(SAMPLE, 'sample.txt');
const [u, second] = units;

test('reads the header', () => {
  assert.deepEqual(errors, []);
  assert.equal(units.length, 2);
  assert.deepEqual([u.id, u.level, u.title, u.pt, u.goal, u.scene], ['g001', 'A1', 'am, is, are', 'ser e estar no presente', 'Say who you are.', 'First morning at the rental counter.']);
  assert.deepEqual(u.refs, [{ book: 'ess', unit: 1 }, { book: 'bas', unit: 1 }]);
  assert.deepEqual(second.refs, [{ book: 'int', unit: 2 }, { book: 'azar', chapter: 1, pages: [2, 6] }, { book: 'azar', chapter: 2, pages: [12, 20], ex: [1, 9] }, { book: 'azar', chapter: 2, pages: [26, 26], ex: [17, 17] }, { book: 'azar', chapter: 21, pages: ['A18', 'A20'], ex: [18, 20] }]);
});

test('groups questions under the idea they practise', () => {
  assert.equal(u.teach.length, 2);
  assert.equal(u.teach[0].en, 'English needs a subject in every sentence.');
  assert.equal(u.teach[0].pt, 'Em português dá para dizer só "está frio".');
  assert.equal(u.teach[0].qs.length, 1);
  assert.equal(u.teach[1].pt, undefined);
  assert.equal(u.teach[1].qs.length, 2);
});

test('reads the three kinds of question', () => {
  assert.deepEqual(parseQuestion("{It's|It is} cold. || pista || porque"), { k: 'gap', stem: [["It's", 'It is'], ' cold.'], hint: 'pista', why: 'porque' });
  assert.deepEqual(parseQuestion('My boots __ wet. :: are | is | am'), { k: 'pick', stem: 'My boots __ wet.', options: ['are', 'is', 'am'] });
  assert.deepEqual(parseQuestion("[Negativa] She is late. => She isn't late. | She's not late."), { k: 'full', instr: 'Negativa', stem: 'She is late.', answers: ["She isn't late.", "She's not late."] });
});

test('knows which prompts are in Portuguese and turns "ponha em ordem" into pieces', () => {
  assert.equal(parseQuestion('[Diga em inglês] Estou com sede. => I am thirsty.').lang, 'pt');
  assert.equal(parseQuestion('[Passe para a negativa] I am cold. => I am not cold.').lang, undefined);
  assert.equal(parseQuestion('[Escreva a forma com -ing] sit => sitting').spell, true);
  assert.deepEqual(parseQuestion('[Ponha em ordem] is / your jacket / where => Where is your jacket?'), { k: 'order', instr: 'Ponha em ordem', stem: '', pieces: ['is', 'your jacket', 'where'], answers: ['Where is your jacket?'], end: '?' });
});

test('reads tables, mistakes, core sentences and words', () => {
  assert.deepEqual(u.form, [['subject', '+', '-'], ['I', "{I'm} late", "{I'm not} late"]]);
  assert.deepEqual(u.watch, [{ wrong: 'I have 22 years.', right: ["I'm 22.", "I'm 22 years old."], why: 'Idade usa "be".' }]);
  assert.deepEqual(u.say, [{ en: "I'm not tired, I'm just cold.", target: "{I'm} not tired, {I'm} just cold.", pt: 'Não estou cansado, só estou com frio.', alt: ["I'm not tired, just cold."] }]);
  assert.deepEqual(u.words, [{ w: 'boot', pos: 'noun', def: 'a shoe that covers the ankle', pt: 'bota', ex: 'These {boots} are too tight.', more: 'ski boots, boot up' }]);
});

test('reads dialogue, reading paragraphs and their questions', () => {
  assert.equal(u.talk.title, 'First day');
  assert.deepEqual(u.talk.lines, [['Maya', 'Are you the new guy?'], ['You', "Yes, I'm on time, right?"]]);
  assert.equal(u.talk.qs.length, 2);
  assert.equal(u.read.title, 'A cold start');
  assert.deepEqual(u.read.text, ["It's seven in the morning. The shop is empty.", 'Maya is ready.']);
  assert.equal(u.read.qs.length, 1);
});

test('reads sound, role, writing, thinking and test', () => {
  assert.deepEqual(u.sound, { use: ['th-voiced', 'schwa'], words: ['this', 'the', 'brother'], line: 'This is the other brother.' });
  assert.deepEqual(u.role, { you: 'the new person at the counter', they: 'Walt, a regular who loves to talk', goal: 'Find out his boot size and say yours is ready.', twist: "He says the boots are his brother's.", lines: ['Morning! Are you new here?', 'And where are you from?'] });
  assert.deepEqual(u.write, { prompt: 'Write a message to your roommate.', checks: ['three forms of "be"', 'one negative sentence'] });
  assert.deepEqual(u.think, ['Explain the word "roommate".', 'Describe the room you are in.']);
  assert.equal(u.test.qs.length, 1);
  assert.equal(u.test.open, 'Your boss calls. Explain where you are.');
});

test('reports the file and line of anything it cannot read', () => {
  const bad = parseUnits('# x1 | A1 | T\n~teach\n? orphan question {a}\n~nothing\nhello\n', 'bad.txt');
  assert.deepEqual(bad.errors.map(e => e.slice(0, 10)), ['bad.txt:3:', 'bad.txt:4:']);
});

test('reads the segment title before the first unit', () => {
  const r = parseUnits('@ The present | O presente\n# g001 | A1 | T\npt: x\n');
  assert.deepEqual(r.segment, { en: 'The present', pt: 'O presente' });
  assert.deepEqual(r.errors, []);
});

test('a speaker may have an accent in the name', () => {
  const src = SAMPLE.replace('Maya: Are you the new guy?', 'Célia: Are you the new guy?');
  assert.notEqual(src, SAMPLE);
  const { units: [u], errors } = parseUnits(src, 'sample.txt');
  assert.deepEqual(errors, []);
  assert.deepEqual(u.talk.lines[0], ['Célia', 'Are you the new guy?']);
});
