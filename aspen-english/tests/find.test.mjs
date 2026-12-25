import test from 'node:test';
import assert from 'node:assert/strict';
import { search, answers, plain, slug } from '../app/js/core/find.js';
import { GUIDE, pageRows, listRows, topicRows } from '../app/js/core/pages.js';

const rows = [
  { k: 'unit', at: 'g001', t: 'am, is, are', s: 'ser e estar no presente' },
  { k: 'unit', at: 'g009', t: 'I have, I\'ve got', s: 'ter' },
  { k: 'ask', at: 'g001', i: 0, t: 'Por que I\'m hungry, e não I have hunger?' },
  { k: 'word', at: 'g003', t: 'hungry', s: 'com fome' },
  { k: 'word', at: 'g004', t: 'rental', s: 'aluguel' },
  { k: 'verb', at: 'have', t: 'have, had, had', s: 'ter' },
  { k: 'free', at: 'loja', t: 'Compras', s: 'aluguel de esqui' },
];
const found = q => search(rows, q).map(r => `${r.k}:${r.at}`);

test('accents, capitals and curly quotes make no difference', () => {
  assert.equal(plain('Você está? I’m'), 'voce esta i\'m');
  assert.deepEqual(found('PRESENTE'), ['unit:g001']);
});

test('the whole word comes before the part of a word, and units before their details', () => {
  assert.deepEqual(found('hungry'), ['word:g003', 'ask:g001']);
  assert.deepEqual(found('have')[0], 'verb:have');
  assert.deepEqual(found('ren'), ['word:g004']);
});

test('every word of the search has to be there, in any order', () => {
  assert.deepEqual(found('hunger por que'), ['ask:g001']);
  assert.deepEqual(found('hungry aluguel'), []);
});

test('nothing asked, nothing found, and the list has an end', () => {
  assert.deepEqual(found('  '), []);
  assert.equal(search(Array.from({ length: 90 }, () => rows[0]), 'am', 20).length, 20);
});

test('a form of a verb brings the verb before the units that use it', () => {
  const more = [{ k: 'unit', at: 'g011', t: 'worked, got, went' }, { k: 'unit', at: 'b006', t: 'the lights went out' }, { k: 'verb', at: 'go', t: 'go, went, gone', s: 'ir' }];
  assert.deepEqual(search(more, 'went').map(r => r.at), ['go', 'g011', 'b006']);
  assert.deepEqual(search(more, 'wen').map(r => r.k), ['unit', 'unit', 'verb'], 'only the whole form counts');
});

test('the address of an item of a list has no spaces, accents or signs', () => {
  assert.equal(slug('foot, feet'), 'foot-feet');
  assert.equal(slug("I'd rather you stay"), "i'd-rather-you-stay");
  assert.equal(slug('Did you eat yet?'), 'did-you-eat-yet');
});

test('an item of a list comes after the unit and the reasons, and before single words', () => {
  const some = [{ k: 'word', at: 'g1', t: 'afraid' }, { k: 'list', at: 'x', t: 'afraid' }, { k: 'unit', at: 'g2', t: 'afraid' }];
  assert.deepEqual(search(some, 'afraid').map(r => r.k), ['unit', 'list', 'word']);
});

test('a plural finds the singular, after what has the plural itself', () => {
  const some = [{ k: 'list', at: 'x', t: 'tooth, teeth', s: 'dente' }, { k: 'word', at: 'g1', t: 'teeth', s: 'dentes' }, { k: 'word', at: 'g2', t: 'bus', s: 'ônibus' }];
  assert.deepEqual(search(some, 'dentes').map(r => r.at), ['g1', 'x']);
  assert.deepEqual(search(some, 'bus').map(r => r.at), ['g2']);
});

test('a conversation comes after what teaches the same word', () => {
  assert.deepEqual(found('aluguel'), ['word:g004', 'free:loja']);
});

test('pages, subjects, lists and their groups are found by name, and by the names that a grammar gives them', () => {
  const lists = [{ key: 'sinais', name: 'Maiúsculas e pontuação', lead: 'O inglês usa sinais.', also: 'ortografia', groups: [{ name: 'A vírgula sozinha não junta', items: [{ en: 'x' }] }] }];
  const topics = [{ key: 'formas', pt: 'Verbo + *-ing* ou *to*', about: 'a forma do segundo verbo', also: 'gerúndio, infinitivo' }, { key: 'be', pt: '*Be*', about: 'ser e estar' }];
  assert.deepEqual(listRows(lists), [
    { k: 'lists', at: 'sinais', t: 'Maiúsculas e pontuação', s: 'O inglês usa sinais.', a: 'ortografia' },
    { k: 'group', at: 'sinais/a-virgula-sozinha-nao-junta', t: 'A vírgula sozinha não junta', s: 'Maiúsculas e pontuação' },
  ]);
  assert.deepEqual(topicRows(topics)[0], { k: 'topic', at: 'formas', t: 'Verbo + *-ing* ou *to*', s: 'a forma do segundo verbo', a: 'gerúndio, infinitivo' });
  const all = [...pageRows(), ...listRows(lists), ...topicRows(topics)], first = q => search(all, q).map(r => `${r.k}:${r.at}`)[0];
  assert.deepEqual(['pontuação', 'vírgula', 'gerundio', 'tempos verbais', 'modo escuro', 'sondagem'].map(first), ['lists:sinais', 'group:sinais/a-virgula-sozinha-nao-junta', 'topic:formas', 'page:guia/tempos', 'page:ajustes', 'page:guia/sondagem']);
});

test('every part of the guide is in the search, and the helpers keep the door they had', () => {
  assert.deepEqual(Object.keys(GUIDE).filter(k => !pageRows().some(r => r.at === `guia/${k}`)), ['auxiliares']);
});

test('who types the beginning of the name of a page, a subject or a list goes there before the questions that have the word', () => {
  const some = [{ k: 'ask', at: 'd018', t: 'Uso isso numa conversa?' }, { k: 'page', at: 'guia/conversas', t: 'Conversas' }, { k: 'unit', at: 'g1', t: 'Conversas e festas' }, { k: 'word', at: 'g2', t: 'talk', s: 'conversa' }];
  assert.deepEqual(search(some, 'conversa').map(r => r.at), ['guia/conversas', 'd018', 'g1', 'g2']);
});

test('a whole question finds what has the words that matter', () => {
  const some = [
    { k: 'unit', at: 'g056', t: 'do and make', s: 'fazer' }, { k: 'unit', at: 'g007', t: 'Do you?', s: 'perguntas no presente' },
    { k: 'ask', at: 'b1', t: 'Quando a vírgula separa?' }, { k: 'list', at: 'x', t: 'make a decision', s: 'tomar uma decisão' }, { k: 'unit', at: 'g9', t: 'I do it', s: 'eu faço' },
  ], found = q => { const { rows, near } = answers(some, q); return [near, ...rows.map(r => r.at)]; };
  assert.deepEqual(search(some, 'qual a diferença entre do e make?'), [], 'no row has all of it');
  assert.deepEqual(found('qual a diferença entre do e make?'), [false, 'g056'], 'without the words of the question, one row has the rest');
  assert.deepEqual(found('como usar a virgula em inglês?'), [false, 'b1']);
  assert.deepEqual(found('do not make'), [true, 'g056', 'x', 'g007', 'g9'], 'when none has the rest, the rare word counts more');
  assert.deepEqual(found('apresentação da virgulas'), [true, 'b1'], 'a word that nobody has is left out');
  assert.deepEqual([found('zzzz'), found('como se diz'), found(' ')], [[true], [true], [true]]);
  const by = [{ k: 'lists', at: 'l', t: '*Phrasal verbs*, o que são', s: 'é isto' }, { k: 'topic', at: 'p', t: '*Phrasal verbs*' }];
  assert.deepEqual(answers(by, 'o que é phrasal verbs').rows.map(r => r.at), ['l', 'p'], 'one row that has the little words too does not hide the others');
});

test('a slip of one letter, or a wrong end, still finds the word', () => {
  const some = [{ k: 'lists', at: 'x', t: 'Maiúsculas, vírgula e apóstrofo' }, { k: 'word', at: 'g1', t: 'apron', s: 'avental' }, { k: 'word', at: 'g2', t: 'receive', s: 'receber' }];
  const first = q => answers(some, q).rows[0]?.at;
  assert.deepEqual(['maisculas', 'maiusculass', 'maiuscuzas', 'recieve', 'apostofro', 'apostrofado'].map(first), ['x', 'x', 'x', 'g2', 'x', 'x']);
  assert.deepEqual([first('aprxxx'), first('aprn')], [undefined, undefined], 'short words are not guessed');
});
