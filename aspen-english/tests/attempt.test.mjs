import test from 'node:test';
import assert from 'node:assert/strict';
import { startAttempt, submit, askHint, hintLeft, reveal, evidence, ownWords, fromOf } from '../app/js/core/attempt.js';

const full = { k: 'full', stem: 'She is late. (negative)', answers: ["She isn't late.", "She's not late."], hint: 'Use "not".', why: 'O "not" vem depois do be.' };
const pick = { k: 'pick', stem: 'My boots __ wet.', options: ['are', 'is', 'am'], hint: 'Boots é plural.' };
const gap = { k: 'gap', stem: [["I'm"], ' cold and she ', ['is', "'s"], ' tired.'] };

test('a right first answer closes the question as first-try evidence', () => {
  const a = submit(startAttempt(full), "she isn't late");
  assert.equal(a.status, 'right');
  assert.equal(evidence(a), '1');
});

test('a wrong answer shows the hint and keeps the solution hidden', () => {
  const a = submit(startAttempt(full), 'She not late');
  assert.equal(a.status, 'open');
  assert.deepEqual(a.hints, ['Use "not".']);
  assert.equal(a.solution, undefined);
});

test('the second wrong answer adds a masked hint, the third reveals the solution', () => {
  const said = { k: 'full', stem: '', answers: ["She isn't late."], hint: 'Use "not".' };
  let a = submit(startAttempt(said), 'She not late');
  a = submit(a, 'She no late');
  assert.equal(a.status, 'open');
  assert.equal(a.hints.length, 2);
  assert.match(a.hints[1], /She .*_+.* late/);
  a = submit(a, 'She no is late');
  assert.equal(a.status, 'revealed');
  assert.equal(a.solution, "She isn't late.");
  assert.equal(evidence(a), '0');
});

test('a right answer after a hint or a retry counts as helped', () => {
  assert.equal(evidence(submit(askHint(startAttempt(full)), "She isn't late.")), '2');
  assert.equal(evidence(submit(submit(startAttempt(full), 'x y'), "She isn't late.")), '2');
});

test('the solution can only be revealed after one try', () => {
  assert.throws(() => reveal(startAttempt(full)), /tentativa/);
  assert.equal(reveal(submit(startAttempt(full), 'no idea')).status, 'revealed');
});

test('an empty answer is not an attempt', () => {
  const a = submit(startAttempt(full), '  ');
  assert.equal(a.tries, 0);
  assert.equal(a.last.verdict, 'empty');
});

test('a typo is accepted and pointed out', () => {
  const a = submit(startAttempt({ ...full, answers: ['I receive boots.'] }, { isWord: w => w !== 'recieve' }), 'I recieve boots');
  assert.equal(a.status, 'right');
  assert.equal(a.last.typos[0].want, 'receive');
});

test('in a choice, a wrong option is ruled out; the last one standing is a reveal', () => {
  let a = submit(startAttempt(pick), 'is');
  assert.equal(a.status, 'open');
  assert.deepEqual(a.ruledOut, ['is']);
  assert.deepEqual(a.hints, ['Boots é plural.']);
  a = submit(a, 'am');
  assert.equal(a.status, 'revealed');
  assert.equal(a.solution, 'are');
});

test('a contraction typed in a gap counts like its full form, and the other way round', () => {
  const typed = (before, accepted, after, answer) => submit(startAttempt({ k: 'gap', stem: [before, accepted, after] }), [answer]).status;
  assert.equal(typed('We ', ['will be having'], ' dinner.', "'ll be having"), 'right');
  assert.equal(typed('The bus ', ['has left'], '.', "'s left"), 'right');
  assert.equal(typed('It ', ['is snowing'], '.', "'s snowing"), 'right');
  assert.equal(typed('She ', ['had taken'], ' it.', "'d taken"), 'right');
  assert.equal(typed('I ', ['would take'], ' it.', "'d take"), 'right');
  assert.equal(typed('The man ', ["who's"], ' waving is the mayor.', 'who is'), 'right');
  assert.equal(typed('"', ["Here's"], ' what I can do."', 'Here is'), 'right');
  assert.equal(typed('I ', ['will take'], ' it.', "'d take"), 'open');
  assert.equal(typed('It ', ['was snowing'], '.', "'s snowing"), 'open');
  assert.equal(typed('Is he ready? Yes, ', ['he is'], '.', "he's"), 'open');
});

test('a gap says which word takes a capital letter, unless it only opens the sentence', () => {
  const last = (stem, answer) => submit(startAttempt({ k: 'gap', stem }), answer).last;
  assert.deepEqual(last(['Do you speak ', ['English'], '?'], ['english']), { verdict: 'right', diff: [], caps: ['English'] });
  assert.equal(last([['Are'], ' you ready?'], ['are']).caps, undefined);
  assert.equal(last(['We are open. ', ['Come'], ' in!'], ['come']).caps, undefined);
  assert.deepEqual(last(['My brother and ', ['I'], ' met in ', ['May'], '.'], ['i', 'may']).caps, ['I', 'May']);
});

test('each gap is checked on its own', () => {
  let a = submit(startAttempt(gap), ["I'm", 'are']);
  assert.deepEqual(a.gaps, ['right', 'wrong']);
  assert.equal(a.status, 'open');
  a = submit(a, ["I'm", 'is']);
  assert.equal(a.status, 'right');
});

test('with more than one gap, the letters of the hint belong to each gap that is not right yet', () => {
  const q = { k: 'gap', stem: [['have to'], ' go, ', ['must not'], ' touch, ', ["can't"], ' go'] };
  let a = submit(startAttempt(q), ['have to', 'no', 'no']);
  assert.deepEqual(a.hints, [{ masks: [null, 'm___ n__', "c__'_"] }]);
  a = submit(a, ['have to', 'must not', 'no']);
  assert.deepEqual(a.hints, [{ masks: [null, null, "c__'_"] }], 'the letters of a gap leave when it is right');
  assert.deepEqual(askHint(startAttempt({ ...q, stem: [['have to'], ' go'] })).hints, ['h___ t_'], 'a gap alone keeps its letters in the answer');
});

test('a hint is offered only while it has something new to say', () => {
  const alone = { k: 'gap', stem: ['She ', ['is'], ' late.'] };
  assert.equal(hintLeft(startAttempt(alone)), true);
  assert.equal(hintLeft(askHint(startAttempt(alone))), false, 'the same letters again would be a button that does nothing');
  assert.equal(hintLeft(askHint(startAttempt(pick))), false);
  assert.equal(hintLeft(askHint(startAttempt(full))), true, 'after the hint of the author come the letters');
  assert.equal(hintLeft(askHint(askHint(startAttempt(full)))), false);
  assert.equal(hintLeft(startAttempt(full, { mode: 'test' })), false);
});

test('gaps still empty are counted, and nothing is said about the others', () => {
  const a = submit(startAttempt(gap, { mode: 'test' }), ["I'm", '']);
  assert.deepEqual([a.status, a.tries, a.last.verdict, a.last.left], ['open', 0, 'empty', 1]);
  assert.equal(a.gaps, undefined, 'in a test this would tell which answers are right');
  assert.deepEqual(submit(submit(startAttempt(gap), ["I'm", 'are']), ["I'm", '']).gaps, ['right', 'wrong'], 'what the last try showed is still there');
});

test('a hint asked for after an answer was sent back is about the question again', () => {
  const a = askHint(submit(startAttempt(full), ''));
  assert.equal(a.last, null);
  assert.equal(a.hints.length, 1);
  const b = submit(submit(startAttempt(full), 'no idea'), '');
  assert.equal(b.answer, 'no idea', 'an empty field is not the answer that was tried');
  assert.equal(reveal(b).answer, 'no idea');
});

test('in test mode there is one try, no hint and no solution yet', () => {
  const a = submit(startAttempt(full, { mode: 'test' }), 'She not late');
  assert.equal(submit(startAttempt(gap, { mode: 'test' }), ['am', 'is']).gaps, undefined, 'and says nothing of the result of each gap');
  assert.equal(a.status, 'answered');
  assert.deepEqual(a.hints, []);
  assert.equal(a.solution, undefined);
  assert.equal(evidence(a), '0');
  assert.throws(() => askHint(startAttempt(full, { mode: 'test' })), /pista/);
});

test('a number asked for in words and typed in digits is not a try: it is only sent back', () => {
  const q = { k: 'gap', stem: ['We need ', ['thirteen'], ' (13) helmets.'], inWords: true };
  let a = submit(startAttempt(q), ['13']);
  assert.equal(a.last.verdict, 'digits');
  assert.equal(a.tries, 0);
  assert.equal(a.status, 'open');
  a = submit(a, ['thirteen']);
  assert.equal(evidence(a), '1');
  assert.equal(submit(startAttempt({ ...q, inWords: undefined }), ['13']).status, 'right', 'anywhere else digits are fine');
});

test('the clue after a gap does not end the sentence: what comes after it still says how a contraction opens', () => {
  const says = (stem, ...answer) => submit(startAttempt({ k: 'gap', stem }), answer).last.verdict;
  assert.equal(says([["She's"], ' (she / be) ready.'], 'She is'), 'right');
  assert.equal(says(['She ', ['is'], ' (be) ready.'], "'s"), 'right');
  assert.equal(says([["He's"], ' (he / just / arrive) arrived.'], 'He has'), 'right');
  assert.notEqual(says(['Yes, ', ['she is'], ' (she / be).'], "she's"), 'right', 'at the end of the sentence there is no short form');
});

test('right English that is not the form in training comes back without counting as a try', () => {
  const q = { k: 'gap', stem: ['They ', ['have sold', '~sold'], ' the house and ', ["haven't told", "~didn't tell"], ' us.'] };
  let a = submit(startAttempt(q), ['sold', "haven't told"]);
  assert.deepEqual([a.status, a.tries, a.last.verdict], ['open', 0, 'aside']);
  assert.deepEqual(a.gaps, ['aside', 'right'], 'the other gap already shows that it is right');
  assert.deepEqual(a.hints, []);
  a = submit(a, ['have sold', "haven't told"]);
  assert.equal(evidence(a), '1');
  assert.equal(a.solution, "They have sold the house and haven't told us.");

  a = submit(startAttempt(q), ['sold', 'not told']);
  assert.deepEqual([a.status, a.tries, a.last.verdict], ['open', 1, 'wrong'], 'a mistake in the other gap is still a mistake');
  assert.deepEqual(a.gaps, ['aside', 'wrong']);

  const test = submit(startAttempt(q, { mode: 'test' }), ['sold', "haven't told"]);
  assert.deepEqual([test.status, test.last.verdict, test.gaps], ['open', 'aside', undefined], 'in a test nothing is said about the other gaps');
});

test('a gap with the Portuguese of its sentence in sight is never called wrong when the whole sentence is right', () => {
  const q = { k: 'gap', stem: ['She ', ['sent'], ' the money, but it never ', ['came'], '.'], whole: { pt: 'Ela mandou o dinheiro, mas nunca chegou.', answers: ['She sent the money, but it never came.', 'She sent the money, but it never got here.'] } };
  const gaps = (...answer) => submit(startAttempt(q), answer).gaps;
  let a = submit(startAttempt(q), ['sent', 'got here']);
  assert.deepEqual([a.status, a.tries, a.last.verdict], ['open', 0, 'aside']);
  assert.deepEqual(a.gaps, ['right', 'aside']);
  a = submit(a, ['sent', 'came']);
  assert.equal(evidence(a), '1', 'what came back did not count');
  assert.deepEqual(gaps('sent', 'arrived'), ['right', 'aside'], 'the words that the Portuguese opens count too');
  assert.deepEqual(gaps('sent', 'comes'), ['right', 'wrong']);
  assert.deepEqual(gaps('sended', 'arrived'), ['wrong', 'aside'], 'a mistake in one gap does not hide what is right in the other');
  assert.equal(submit(startAttempt(q, { mode: 'test' }), ['sent', 'arrived']).last.verdict, 'aside');
  const we = { k: 'gap', stem: [['You'], ' never know who ', ["you're"], ' sitting next to.'], whole: { pt: 'A gente nunca sabe do lado de quem está sentado.', answers: ["You never know who you're sitting next to.", "We never know who we're sitting next to."] } };
  assert.deepEqual(submit(startAttempt(we), ['We', "we're"]).gaps, ['aside', 'aside'], 'two gaps that only fit together');
  assert.deepEqual(submit(startAttempt(we), ['We', "you're"]).gaps, ['wrong', 'right']);
  const where = { k: 'gap', stem: ['I know where ', ['he is'], '.'], whole: { pt: 'Eu sei onde ele está.', answers: ['I know where he is.'] } };
  assert.deepEqual(submit(startAttempt(where), ["he's"]).gaps, ['wrong'], 'no short form at the end of a sentence');
  const none = { ...q, whole: undefined };
  assert.deepEqual(submit(startAttempt(none), ['sent', 'arrived']).gaps, ['right', 'wrong'], 'without the Portuguese only the options count');
});

test('the letters of the hint come from the right answer nearest to what the learner wrote', () => {
  const q = { k: 'full', lang: 'pt', stem: 'Esqueci a carteira em casa.', answers: ["I've left my wallet at home.", 'I forgot my wallet at home.'] };
  assert.equal(submit(startAttempt(q), 'I forgot my wallet in home.').hints[0], 'I forgot my wallet a_ home');
  assert.equal(submit(startAttempt(q), 'Banana boats sing.').hints[0], "I'__ l___ m_ w_____ a_ h___", 'with nothing in common, the first one');
  assert.equal(askHint(startAttempt(q)).hints[0], "I'__ l___ m_ w_____ a_ h___");
});

test('a sentence of the learner is never closed for them: there is more than one right way to say it', () => {
  const q = { k: 'full', lang: 'pt', stem: 'Ela sentou ao meu lado.', answers: ['She sat next to me.'] };
  const four = q => ['She took the seat by mine.', 'She was sitting with me.', 'She sat in my side.', 'She sat on my side.'].reduce(submit, startAttempt(q));
  assert.deepEqual([four(q).status, four(q).tries], ['open', 4]);
  assert.equal(reveal(four(q)).solution, 'She sat next to me.');
  assert.equal(four({ ...q, lang: undefined, stem: 'Where did she sit?' }).status, 'open', 'an answer to a question');
  assert.equal(four({ ...q, lang: undefined, stem: 'She sat in my side.' }).status, 'open', 'a correction');
  assert.equal(submit(startAttempt(q, { mode: 'test' }), 'She sat with me.').status, 'answered');
  assert.deepEqual([q, { ...q, stem: '' }, { ...q, stem: 'sit', spell: true }, gap].map(ownWords), [true, false, false, false], 'what was dictated and the spelling of a word have one answer');
});

test('a sentence of the learner may use another word for the same thing, unless the exercise is about the words', () => {
  const said = (q, answer) => submit(startAttempt({ k: 'full', ...q }), answer);
  const pt = { lang: 'pt', stem: 'As crianças acham que ele tem razão.', answers: ["The kids think that he's right."] };
  assert.equal(said(pt, 'The children think he is right').status, 'right');
  assert.equal(said(pt, 'The children think he is right').last.alike, true, 'the screen shows the expected sentence too');
  assert.equal(said(pt, "The kids think that he's right").last.alike, undefined);
  assert.equal(said({ stem: 'Who is asleep?', answers: ['The kids are asleep.'] }, 'The children are asleep.').status, 'right', 'an answer to a question');
  assert.equal(said({ instr: 'Reescreva com *that*', stem: 'I think he is right.', answers: ['I think that he is right.'] }, 'I think he is right.').status, 'open');
  assert.equal(said({ stem: 'I saw a film yesterday.', answers: ['I saw a movie yesterday.'] }, 'I saw a film yesterday.').status, 'open', 'the sentence to correct is never its own correction');
  assert.equal(said({ lang: 'pt', stem: 'As crianças adoram neve.', answers: ['Children love snow.'] }, 'Kids loves snow').hints[0], 'Kids l___ snow');
  assert.deepEqual([pt, { stem: 'Who is asleep?', answers: ['The kids.'] }, { ...pt, instr: 'Diga em inglês' }, { ...pt, lang: undefined, instr: 'Passe para a negativa' }, { ...pt, stem: '' }].map(q => !!fromOf({ k: 'full', ...q })), [true, true, true, false, false]);
});

test('only a sentence in Portuguese opens what its words can become, and its own accents never close it', () => {
  const said = (q, answer) => submit(startAttempt({ k: 'full', ...q }), answer).status;
  const papers = { lang: 'pt', stem: 'Os papéis já estão sendo impressos, e ninguém está bravo.', answers: ['The papers are already being printed, and nobody is angry.'] };
  assert.equal(said(papers, 'The papers are already being printed, and nobody is mad.'), 'right', '"papéis" ends in "is"');
  assert.equal(said({ lang: 'pt', stem: 'Ele não está bravo. (comece com He)', answers: ["He isn't angry."] }, "He isn't mad."), 'right', 'the note is in English');
  // "Come" and "me" are words of both languages. A sentence to correct never says what else the words could be.
  assert.equal(fromOf({ k: 'full', lang: 'pt', stem: 'Me ajude.', answers: ['Help me.'] }), 'Me ajude.');
  assert.equal(fromOf({ k: 'full', stem: 'My phone stole yesterday.', answers: ['My phone was stolen yesterday.'] }), true);
  assert.equal(fromOf({ k: 'full', stem: 'I am right.', answers: ['I am right.'] }), false);
});
