import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseUnits } from '../tools/parse.mjs';
import { validateUnit, collectWords, checkBooks, checkCovers } from '../tools/validate.mjs';

const read = () => parseUnits(fs.readFileSync(new URL('../content/green/01-present.txt', import.meta.url), 'utf8')).units;
const sounds = new Set(['contractions', 'th-voiced', 'rising', 'falling', 'final-nasals', 'linking']);
const problems = change => { const u = structuredClone(read()[0]); change(u); return validateUnit(u, { sounds }).join('\n'); };

test('real units pass', () => {
  for (const u of read()) assert.deepEqual(validateUnit(u, { sounds }), []);
});

test('a missing or thin step is reported', () => {
  assert.match(problems(u => { delete u.role; }), /role/);
  assert.match(problems(u => { u.say.length = 3; }), /say/);
  assert.match(problems(u => { u.test.qs.length = 1; }), /test/);
});

test('a "mistake" that the checker would accept is reported', () => {
  assert.match(problems(u => { u.watch[0] = { wrong: 'I am 22.', right: ["I'm 22."], why: 'x' }; }), /watch 1/);
});

test('an answer that repeats the word next to its gap is reported, unless English really doubles it', () => {
  const gap = stem => problems(u => { u.test.qs[0] = { k: 'gap', stem }; });
  assert.match(gap(['How old do you ', ['have to', 'have to be'], ' be to drive here?']), /"have to be" repeats "be"/);
  assert.match(gap(['She walked to ', ['to school'], '.']), /"to school" repeats "to"/);
  assert.equal(gap(['By noon she had ', ['had'], ' enough.']), '');
  assert.equal(gap(['He was late, ', ['late'], ' again.']), '');
});

test('two mistakes written as one sentence are reported, even when only one of them is wrong', () => {
  assert.match(problems(u => { u.watch[0] = { wrong: "I am 22. | I have 22.", right: ["I'm 22."], why: 'x' }; }), /watch 1: one mistake/);
});

test('a transformation whose answer equals the prompt is reported', () => {
  assert.match(problems(u => { u.test.qs[1] = { k: 'full', stem: 'We are ready.', answers: ["We're ready."] }; }), /same as the prompt/);
});

test('words to put in order that already are in one of the right orders are reported', () => {
  const order = (pieces, ...answers) => problems(u => { u.teach[0].qs[0] = { k: 'order', instr: 'Ponha em ordem', stem: '', pieces, answers, end: '.' }; });
  assert.match(order(['I', 'wash', 'the car', 'every Sunday'], 'I wash the car every Sunday.', 'Every Sunday I wash the car.'), /already in order/);
  assert.match(order(['every Sunday', 'I', 'wash', 'the car'], 'I wash the car every Sunday.', 'Every Sunday I wash the car.'), /already in order/);
  assert.doesNotMatch(order(['the car', 'I', 'every Sunday', 'wash'], 'I wash the car every Sunday.', 'Every Sunday I wash the car.'), /in order/);
  assert.match(order(['the car.', 'I', 'every Sunday', 'wash'], 'Every Sunday I wash the car.'), /the mark at the end of the sentence is not in the pieces: "the car\."/);
});

test('repeated options, British spelling, unknown sounds and stray marks are reported', () => {
  assert.match(problems(u => { u.teach.flatMap(t => t.qs).find(q => q.options).options = ['are', 'is', 'is']; }), /repeated option/);
  assert.match(problems(u => { u.say[0].en = 'My favourite colour is blue.'; }), /British spelling/);
  assert.match(problems(u => { u.sound.use = ['nope']; }), /unknown sound/);
  assert.match(problems(u => { u.words[0].ex = 'I am afraid.'; }), /words afraid/);
  assert.match(problems(u => { u.test.qs[0] = { k: 'gap', stem: ['My phone __ old, but the photos ', ['are'], ' good.'] }; }), /stray blank/);
});

test('American English puts the period and the comma inside the quotation marks', () => {
  const said = s => problems(u => { u.scene = s; });
  assert.match(said('The sign says "Room".'), /scene: the period and the comma go inside the quotation marks/);
  assert.match(said('The sign says "Room", and nothing else.'), /inside the quotation marks/);
  assert.equal(said('The sign says "Room," and nothing else. She read "Room."'), '');
  assert.equal(said('Is it "Room"? It is "Room"; it was "Boom": look.'), '');
  assert.match(problems(u => { u.usuk = 'The British say "at the weekend".'; }), /usuk: .*inside the quotation marks/);
  // A wrong option can be wrong in exactly that.
  const pick = options => problems(u => { u.test.qs[0] = { k: 'pick', stem: 'Which one is written the American way? __', options }; });
  assert.equal(pick(['She said, "Come in."', 'She said "come in".']), '');
  assert.match(pick(['She said "come in".', 'She said, "Come in."']), /inside the quotation marks/);
});

test('one period ends a sentence, after a short form too', () => {
  const gap = stem => problems(u => { u.test.qs[0] = { k: 'gap', stem }; });
  assert.match(gap(['The snowplow comes at four ', ['a.m.'], '.']), /two periods: "The snowplow comes at four a\.m\.\."/);
  assert.equal(gap(['The snowplow comes at four ', ['a.m.'], ' every day. Wait...']), '');
  assert.match(problems(u => { u.say[0].alt = ['The bus {leaves|is leaving} at four {in the morning|a.m.}.']; }), /say 1: two periods/);
});

test('a choice with two blanks needs two parts in each option', () => {
  const two = options => problems(u => { u.test.qs[0] = { k: 'pick', stem: 'I need __ information and __ map.', options }; });
  assert.match(two(['some, a', 'some']), /"some" does not fill the 2 blanks/);
  assert.match(two(['some ... a', 'an, a']), /does not fill the 2 blanks/);
  assert.doesNotMatch(two(['some, a', '-, a']), /blanks/);
  assert.match(problems(u => { u.test.qs[0] = { k: 'pick', stem: 'I like __ music.', options: ['no article', 'the'] }; }), /write "-" for a blank that takes no word/);
});

test('an idea or a question that the unit has twice is reported', () => {
  assert.match(problems(u => { u.teach.push(structuredClone(u.teach[0])); }), /teach 1 and \d+: same idea/);
  assert.match(problems(u => { u.teach[1].qs.push(structuredClone(u.teach[0].qs[0])); }), /teach \d+: the unit already asks/);
});

test('American words that only look British are left alone', () => {
  for (const s of ['A realistic plan needs realism.', 'He sent a telegram to the center.', 'Many organisms live here.', 'She only drinks Earl Grey.']) assert.doesNotMatch(problems(u => { u.role.they = s; }), /British/, s);
  for (const s of ['I realised it late.', 'The organisation grew.', 'She apologises a lot.', 'The earl wore a grey hat.']) assert.match(problems(u => { u.role.they = s; }), /British/, s);
});

test('a request that puts the learner against a clock is reported, and a story that mentions one is not', () => {
  for (const s of ['Give a two-minute speech about your street.', 'You have ten minutes to prepare a friend for dinner.', 'Tell the history of a place in five minutes.', 'Keep talking. You have to talk for a minute before they find out who you are.', "You've got sixty seconds. Go."]) {
    assert.match(problems(u => { u.test.open = s; }), /test: no clock/, s);
    assert.match(problems(u => { u.think[0] = s; }), /think 1: no clock/, s);
    assert.match(problems(u => { u.role.goal = s; }), /role: no clock/, s);
    assert.match(problems(u => { u.write.prompt = s; }), /write: no clock/, s);
    assert.match(problems(u => { u.write.checks[0] = s; }), /write: no clock/, s);
  }
  for (const s of ['You are stuck on a lift with a stranger for an hour. Talk about your childhood.', 'What takes one minute, but people never do it?', 'Describe one minute in a city from five windows.', 'What do you do well in the last five minutes before you sleep?']) assert.doesNotMatch(problems(u => { u.test.open = s; }), /clock/, s);
});

test('collects every English word that needs a pronunciation', () => {
  const words = collectWords(read()[0]);
  for (const w of ['afraid', "they're", 'penguin', 'recife']) assert.ok(words.has(w), w);
  for (const w of ['português', 'não', '22']) assert.ok(!words.has(w), w);
});

test('every exercise of a book by chapters belongs to exactly one unit', () => {
  const books = { azar: { pages: 567, offset: 14, chapters: 20, units: {}, ex: [1, 2, 3, 5].map(n => ({ c: 2, n, crop: [[30, 0, 1]] })) } };
  const unit = (id, ...refs) => ({ id, at: `x:${id}`, refs });
  const azar = (ex, pages = [12, 20]) => ({ book: 'azar', chapter: 2, pages, ex });
  assert.deepEqual(checkBooks([unit('k001', azar([1, 5]))], books), { errors: [], loose: [] });
  assert.deepEqual(checkBooks([unit('k001', azar([1, 2]))], books).loose, ['2.3', '2.5']);
  assert.match(checkBooks([unit('k001', azar([1, 3])), unit('k002', azar([3, 5]))], books).errors[0], /2\.3 is already in k001/);
  const parts = { azar: { ...books.azar, ex: ['I', 'II'].map(part => ({ c: 2, n: 1, part, crop: [[30, 0, 1]] })) } };
  assert.deepEqual(checkBooks([unit('k001', azar([1, 1]))], parts), { errors: [], loose: [] }, 'the two parts of an exercise go together');
  assert.match(checkBooks([unit('k001', azar([1, 6]))], books).errors[0], /no exercise 2\.6/);
  assert.match(checkBooks([unit('k001', azar([1, 2], [18, 20]))], books).errors[0], /2\.1 is on page 16/);
  assert.match(checkBooks([unit('g001', { book: 'ess', unit: 9 })], { ess: { units: { 1: {} } } }).errors[0], /ess has no unit 9/);
});

test('a unit of a book that the course forgets is reported', () => {
  const books = { bas: { units: { 1: {}, 2: {}, 3: {} } } }, unit = (id, n) => ({ id, at: 'x:1', refs: [{ book: 'bas', unit: n }] });
  assert.deepEqual(checkBooks([unit('g001', 1), unit('g002', 1)], books).loose, ['bas 2', 'bas 3']);
  assert.deepEqual(checkBooks([unit('g001', 1), unit('g002', 2), unit('g003', 3)], books).loose, []);
});

const WHY = `
~covers
ess 1A | formas | t1 form
ess 1B | it | t2

~why
Be diz o que alguém é e como está.
draw: agora :: bar -2 2 I'm cold ; now
= am | o sujeito é I | Tem um dono só. | {I'm} ready. | Estou pronto. | {I'm} from Recife.
= is | o sujeito é um só | Troque por he, she ou it. | The floor {is} wet. | O chão está molhado. | Maya {is} upstairs.
? Por que "are" com "you"? || Porque nasceu plural.
? Por que o sujeito é obrigatório? || Porque o verbo não mostra quem é.
! Quem é o sujeito?
`;
const rooted = change => { const u = structuredClone(read()[0]); Object.assign(u, (({ why, covers }) => ({ why, covers }))(parseUnits(`# g001 | A1 | x\n${WHY}`).units[0])); change?.(u); return validateUnit(u, { sounds }).join('\n'); };

test('a unit with its reasons passes, and each weak spot is reported', () => {
  assert.equal(rooted(), '');
  assert.match(rooted(u => { u.why.core = []; }), /why: needs the idea/);
  assert.match(rooted(u => { u.why.uses.length = 1; }), /why: needs at least 2 uses/);
  assert.match(rooted(u => { u.why.asks.length = 1; }), /why: needs at least 2 questions/);
  assert.match(rooted(u => { delete u.why.tip; }), /why: needs "!"/);
  assert.match(rooted(u => { u.why.uses[1].when = 'o sujeito é I'; }), /why use 2: same situation as another use/);
  assert.match(rooted(u => { u.why.uses[0].ex = 'I am ready.'; }), /why use 1: mark the form with \{\}/);
  assert.match(rooted(u => { u.why.uses[0].more = 'My favourite {is} blue.'; }), /British spelling "favourite"/);
  assert.match(rooted(u => { u.why.asks[0].q = 'Are com you'; }), /why question 1: must be a question/);
  assert.match(rooted(u => { u.why.asks[0].a = 'Nasceu plural \u2013 e ficou.'; }), /use plain quotes and no dashes/);
});

test('a place that the unit does not have is reported', () => {
  assert.match(rooted(u => { u.covers[0].in = ['t9']; }), /covers "formas": there is no t9/);
  assert.match(rooted(u => { u.covers[0].in = ['usuk']; delete u.usuk; }), /there is no usuk/);
});

test('a section that is only exercises is covered by the book step of a unit that has them', () => {
  const azar = ex => [{ book: 'azar', chapter: 21, pages: ['A26', 'A30'], ...(ex && { ex }) }];
  assert.equal(rooted(u => { u.covers[0].in = ['pdf']; u.refs = azar([28, 30]); }), '');
  assert.equal(rooted(u => { u.covers[0].in = ['pdf']; u.refs = [{ book: 'ess', unit: 1 }]; }), '');
  assert.match(rooted(u => { u.covers[0].in = ['pdf']; u.refs = azar(); }), /covers "formas": there is no pdf/);
});

test('the words of the examples in the reasons get a pronunciation too', () => {
  const u = read()[0];
  u.why = { core: ['x'], uses: [{ form: 'am', when: 'a', why: 'b', ex: "{I'm} upstairs.", pt: 'x', more: '{I\'m} downstairs.' }], asks: [], tip: 'x' };
  const words = collectWords(u);
  assert.ok(words.has('upstairs') && words.has('downstairs'));
});

test('every lettered section and every chart of the books has a unit that teaches it', () => {
  const books = { ess: { units: { 1: { s: [0.1, 0.5] } } }, azar: { units: {}, charts: [['2-1', 27, 0.1], ['2-2', 27, 0.3]] } };
  const unit = (id, refs, ...at) => ({ id, at: `x:${id}`, refs, covers: [{ at, pt: 'x', in: ['t1'] }] });
  const ess = { book: 'ess', unit: 1 }, azar = { book: 'azar', chapter: 2, pages: [13, 14] };
  assert.deepEqual(checkCovers([unit('g001', [ess], 'ess 1A', 'ess 1B'), unit('k001', [azar], 'azar 2-1', 'azar 2-2')], books), { errors: [], loose: [] });
  assert.deepEqual(checkCovers([unit('g001', [ess], 'ess 1A'), unit('k001', [azar], 'azar 2-2')], books).loose, ['ess 1B', 'azar 2-1']);
  assert.match(checkCovers([unit('g001', [ess], 'ess 1C')], books).errors[0], /ess has no section 1C/);
  assert.match(checkCovers([unit('g001', [], 'ess 1A')], books).errors[0], /ess 1A is not in the unit's refs/);
});

test('a gap begins with the form in training, and what is only right English cannot be that same form', () => {
  const gap = stem => problems(u => { u.test.qs[0] = { k: 'gap', stem }; });
  assert.equal(gap(['They ', ['have sold', '~sold'], ' the house.']), '');
  assert.match(gap(['They ', ['~sold', 'have sold'], ' the house.']), /begins with "~"/);
  assert.match(gap(['They ', ['have sold', "~'ve sold"], ' the house.']), /"~'ve sold" is already accepted/);
  assert.match(gap(['They ', ['have sold', '~sold the'], ' the house.']), /"sold the" repeats "the"/);
});

test('outside the braces "~" has no place: a whole sentence is accepted or it is not', () => {
  assert.match(problems(u => { u.test.qs[0] = { k: 'full', stem: 'Eles venderam a casa.', lang: 'pt', answers: ['They have sold the house.', '~They sold the house.'] }; }), /"~" outside the braces/);
  assert.match(problems(u => { u.say[0].alt = ['~They sold the house.']; }), /"~" outside the braces/);
  assert.match(problems(u => { u.watch[0].right = ['She is cold.', '~She feels cold.']; }), /"~" outside the braces/);
});

test('an order that is right English and is not the one in training is marked with "~" in "Ponha em ordem"', () => {
  const order = (...answers) => problems(u => { u.test.qs[0] = { k: 'order', stem: '', instr: 'Ponha em ordem', pieces: ['on Friday', 'at the market', 'They', 'sold it'], answers }; });
  assert.equal(order('They sold it at the market on Friday.', '~They sold it on Friday at the market.'), '');
  assert.match(order('~They sold it on Friday at the market.', 'They sold it at the market on Friday.'), /"~" outside the braces/);
  assert.match(problems(u => { u.test.qs[0] = { k: 'order', stem: '', instr: 'Ponha em ordem', pieces: ['They', 'sold it', 'on Friday', 'at the market'], answers: ['They sold it at the market on Friday.', '~They sold it on Friday at the market.'] }; }), /already in order/);
});
