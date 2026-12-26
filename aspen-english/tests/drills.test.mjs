import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { verbDrill, wordDrill, soundDrill, tenseDrill, causeDrill, listDrill } from '../app/js/core/drills.js';
import { checkAnswer } from '../app/js/core/check.js';
import { startAttempt, submit } from '../app/js/core/attempt.js';
import { parseUnits } from '../tools/parse.mjs';

const groups = [{ name: 'Nada muda', why: 'Já terminava em t.', verbs: [{ b: 'put', p: 'put', pp: 'put', pt: 'pôr' }] }, { name: 'Pedaços', why: 'Vêm de verbos diferentes.', verbs: [{ b: 'go', p: 'went', pp: 'gone', pt: 'ir' }, { b: 'get', p: 'got', pp: 'gotten/got', pt: 'conseguir' }, { b: 'be', p: 'was/were', pp: 'been', pt: 'ser' }] }];
const units = parseUnits(fs.readFileSync(new URL('../content/green/01-present.txt', import.meta.url), 'utf8')).units;

test('verbs ask for the two past forms, accept both when there are two, and say why', () => {
  const acts = verbDrill(groups, {}, 1), of = v => acts.find(a => a.mem === `verb:${v}`);
  assert.equal(acts.length, 4);
  assert.deepEqual(of('go').q.stem, ['go, ', ['went'], ', ', ['gone']]);
  assert.deepEqual(of('get').q.stem[3], ['gotten', 'got']);
  assert.deepEqual(of('be').q.stem[1], ['was', 'were', 'was/were', 'was, were']);
  assert.equal(of('go').q.why, 'Vêm de verbos diferentes.');
  assert.equal(of('go').say, 'go, went, gone');
  assert.equal(of('be').say, 'be, was, were, been');
  assert.equal(of('go').label, 'Passado e particípio de *go*: ir');
});

test('what is weak or was never seen comes first, and another round changes the order', () => {
  const many = [{ name: 'x', why: 'y', verbs: Array.from({ length: 30 }, (_, i) => ({ b: `v${i}`, p: 'a', pp: 'b', pt: 'c' })) }];
  const mem = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`verb:v${i}`, { s: 4, at: 1 }]));
  const seen = round => verbDrill(many, mem, round, 10).map(a => +a.mem.slice(6));
  assert.ok(seen(1).every(i => i >= 20));
  assert.notDeepEqual(verbDrill(many, {}, 1, 10).map(a => a.mem), verbDrill(many, {}, 2, 10).map(a => a.mem));
});

test('words come from the units, and stay tied to what the lesson remembers', () => {
  const acts = wordDrill(units.slice(0, 1), {}, 1, 5);
  assert.equal(acts.length, 5);
  for (const a of acts) assert.match(a.mem, /^g001:w:/);
  assert.equal(new Set(acts.map(a => a.id)).size, 5);
});

test('pairs of sounds play one of the two words', () => {
  const acts = soundDrill([{ id: 'h', name: 'H', pairs: [['hear', 'ear'], ['hat', 'at']] }, { id: 'x', name: 'X' }], 1);
  assert.equal(acts.length, 2);
  for (const a of acts) { assert.equal(a.kind, 'pair'); assert.ok(a.answer === 0 || a.answer === 1); }
});

test('a tense drill asks for a sentence the checker accepts, contracted or not', () => {
  const irregular = { go: ['went', 'gone'], write: ['wrote', 'written'], drive: ['drove', 'driven'], take: ['took', 'taken'] };
  for (let round = 0; round < 8; round++) {
    for (const a of tenseDrill(['present-perfect', 'past-simple', 'future-continuous', 'used-to'], { 'present-perfect': { pt: 'present perfect' } }, irregular, round)) {
      const [full] = a.q.answers, short = full.replace(/(\w+) not /, (_, w) => (w === 'will' ? "won't " : `${w}n't `)).replace(/^(\w+) have /, "$1've ");
      assert.match(full, /^[A-Z].*[.?]$/);
      for (const said of [full, short]) assert.equal(checkAnswer(said, a.q.answers).verdict, 'right', said);
    }
  }
});

test('the reasons of any group of units can be asked together', () => {
  const acts = causeDrill(units.slice(0, 1), {}, 1);
  assert.ok(acts.length >= 3);
  for (const a of acts) { assert.match(a.mem, /^g001:c\d$/); assert.ok(a.q.options.length >= 2); }
});

test('each answer counts where it belongs: in the unit that taught it, or in the guide', () => {
  const [u] = units, home = acts => [...new Set(acts.map(a => `${a.unit} ${a.step}`))];
  assert.deepEqual(home(wordDrill([u], {}, 1)), ['g001 vocab']);
  assert.deepEqual(home(causeDrill([u], {}, 1)), ['g001 grammar']);
  assert.deepEqual(home(verbDrill(groups, {}, 1)), ['guia grammar']);
  assert.deepEqual(home(tenseDrill(['past-simple'], {}, {}, 1)), ['guia grammar']);
  assert.deepEqual(home(soundDrill([{ id: 'h', name: 'H', pairs: [['hear', 'ear']] }], 1)), ['guia pron']);
});

const list = { key: 'plurais', groups: [{ name: 'A vogal muda', why: 'O plural antigo mexia na vogal.', items: [{ en: 'foot, {feet}', pt: 'pé', ex: 'My {feet} hurt.', tr: 'Meus pés doem.' }, { en: 'tooth, {teeth}', pt: 'dente' }] }, { name: 'Iguais', why: 'O grupo vale mais.', items: [{ en: 'deer', pt: 'veado' }] }] };

test('a list asks for the marked part of the sentence, or of the item when it has no sentence', () => {
  const acts = listDrill(list, list.groups, {}, 1), of = en => acts.find(a => a.mem === `list:plurais:${en}`);
  assert.equal(acts.length, 2, 'what has nothing marked is only to read');
  assert.deepEqual(of('foot, feet').q.stem, ['My ', ['feet'], ' hurt.']);
  assert.equal(of('foot, feet').say, 'My feet hurt.');
  assert.equal(of('foot, feet').ctx.pt, 'Meus pés doem.', 'the meaning is there from the start: a sentence with a hole can take several words');
  assert.equal(of('foot, feet').q.hint, undefined, 'and the first hint is the letters');
  assert.deepEqual(of('tooth, teeth').q.stem, ['tooth, ', ['teeth']]);
  assert.equal(of('tooth, teeth').ctx.pt, 'dente');
  for (const a of acts) { assert.equal(a.q.why, 'O plural antigo mexia na vogal.'); assert.equal(a.unit, 'guia'); }
});

test('a list brings first what is weak, from the groups that were asked for', () => {
  const mem = { 'list:plurais:foot, feet': { s: 4, at: 1 } };
  assert.equal(listDrill(list, list.groups, mem, 1, 1)[0].mem, 'list:plurais:tooth, teeth');
  assert.equal(listDrill(list, [list.groups[1]], {}, 1).length, 0);
});

test('a sentence of a list is read without its clue', () => {
  const list = { key: 'x', groups: [{ name: 'a', why: 'b', items: [{ en: 'I, me', pt: 'eu', ex: 'Come with {me} (I).', tr: 'Venha comigo.' }] }] };
  const [a] = listDrill(list, list.groups, {}, 1);
  assert.equal(a.say, 'Come with me.');
  assert.deepEqual(a.q.stem, ['Come with ', ['me'], ' (I).'], 'and shown with it');
});

test('where the clue is the long form, only the short one is the answer', () => {
  const group = { name: 'a', why: 'b', items: [{ en: "I'm", pt: 'I am', ex: "{I'm} (I am) from Recife.", tr: 'Sou de Recife.' }, { en: 'go', pt: 'ir', ex: "They {didn't go} (not / go) home.", tr: 'Eles não foram para casa.' }] };
  const acts = listDrill({ key: 'x', groups: [group] }, [group], {}, 1), of = en => acts.find(a => a.mem === `list:x:${en}`);
  const says = (en, answer) => submit(startAttempt(of(en).q), [answer]).last.verdict;
  assert.equal(says("I'm", "I'm"), 'right');
  assert.notEqual(says("I'm", 'I am'), 'right');
  assert.equal(says('go', 'did not go'), 'right', 'in the others both forms are the same answer');
  assert.deepEqual([of("I'm").label, of('go').label], ['Complete com a forma curta', 'Complete'], 'and the page says so before the answer');
});

test('where the spelling is the matter, a slip is not an answer', () => {
  const group = { name: 'a', why: 'b', items: [{ en: 'wife, {wives}', pt: 'esposa', ex: 'Two {wives}.', tr: 'Duas esposas.' }] };
  const [exact] = listDrill({ key: 'x', exact: true, groups: [group] }, [group], {}, 1), [other] = listDrill({ key: 'x', groups: [group] }, [group], {}, 1);
  const says = a => submit(startAttempt(a.q, { isWord: () => false }), ['wifes']).last.verdict;
  assert.deepEqual([says(exact), says(other)], ['wrong', 'typo']);
  assert.equal(exact.label, 'Complete com a grafia certa');
});

test('after the answer a list says what its item means', () => {
  const acts = listDrill(list, list.groups, {}, 1);
  assert.deepEqual(acts.find(a => a.mem.endsWith('foot, feet')).ctx.item, { en: 'foot, feet', pt: 'pé' });
  const [pick] = listDrill({ key: 'x', groups: [{ name: 'a', why: 'b', items: [{ en: 'Monday', pt: 'segunda', ex: 'On {Monday}.', tr: 'Na segunda.', not: ['On monday.'] }] }] }, [{ name: 'a', why: 'b', items: [{ en: 'Monday', pt: 'segunda', ex: 'On {Monday}.', tr: 'Na segunda.', not: ['On monday.'] }] }], {}, 1);
  assert.equal(pick.ctx.pt, undefined, 'where the translation is the question, it is not there twice');
});

test('a list may have its clues in Portuguese, and asks in words for a number shown in digits', () => {
  const list = { key: 'x', clue: 'pt', groups: [{ name: 'a', why: 'b', items: [
    { en: 'thirteen', pt: 'treze', ex: 'We need {thirteen} (13) helmets.', tr: 'Precisamos de treze capacetes.' },
    { en: 'pretend', pt: 'fingir', ex: 'He {pretends} (fingir) to sleep.', tr: 'Ele finge que dorme.' }] }] };
  const acts = listDrill(list, list.groups, {}, 1), of = en => acts.find(a => a.mem === `list:x:${en}`);
  assert.equal(of('thirteen').q.inWords, true);
  assert.equal(of('pretend').q.inWords, undefined);
  assert.equal(of('pretend').clueLang, 'pt');
});

test('an item with wrong ways to write its sentence is practised by choosing the right one', () => {
  const list = { key: 'x', groups: [{ name: 'Dia e mês com maiúscula', why: 'São nomes próprios.', items: [
    { en: 'Monday', pt: 'segunda-feira', ex: 'We close on {Monday}.', tr: 'Fechamos na segunda.', not: ['We close on monday.', 'We close on, Monday.'] }] }] };
  const [a] = listDrill(list, list.groups, {}, 1);
  assert.equal(a.q.k, 'pick');
  assert.equal(a.q.stem, 'Fechamos na segunda.');
  assert.equal(a.stemLang, 'pt');
  assert.deepEqual(a.q.options, ['We close on Monday.', 'We close on monday.', 'We close on, Monday.'], 'the right one is the first in the data; the page shuffles them');
  assert.equal(a.q.hint, 'Dia e mês com maiúscula.');
  assert.equal(a.q.why, 'São nomes próprios.');
  assert.equal(a.mem, 'list:x:Monday');
  assert.equal(a.say, 'We close on Monday.');
  assert.deepEqual(a.ctx.item, { en: 'Monday', pt: 'segunda-feira' });
});
