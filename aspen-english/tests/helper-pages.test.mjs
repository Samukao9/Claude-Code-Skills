import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHelpers, validateHelpers, helperWords, helperRows } from '../tools/helpers.mjs';
import { search } from '../app/js/core/find.js';
import { helperDrill } from '../app/js/core/drills.js';

const TEXT = `// a note
@ Verbos auxiliares | A frase em inglês se apoia neles.
~why
O português põe tudo na terminação.
O inglês põe uma palavra na frente.

Quem sabe o ajudante sabe o tempo.
= does | a frase pede alguém para o not | O not não se encosta em works. | She {doesn't} work. | Ela não trabalha.
= would | a frase imagina | Uma palavra faz o trabalho de -ria. | We {would} work. | Nós trabalharíamos.
? Por que o verbo auxiliar do não tem tradução? || Porque o português nunca precisou deste ajudante.
? Por que can não ganha -s? || Porque nasceu de um passado.
! Já existe um ajudante na frase?
~pairs
can | could | I {can} help. | I {could} help. | A segunda é a primeira vista de longe.
~bridge
trabalharíamos | we would work | would

# do | do | do, does, did | don't, doesn't, didn't | fazer, ou sem tradução | g001 g002
job: Carrega o not, a pergunta e a ênfase.
~why
O do segura a frase.
= does | a frase é negativa e fala de she | Ele leva o -s. | She {doesn't} ski. | Ela não esquia. | He {doesn't} drive.
= do | alguém duvidou | A força da voz cai nele. | I {do} like it. | Eu gosto, sim.
? Por que doesn't has está errado? || O -s já está em does.
? Por que Do you be tired não existe? || O be faz tudo sozinho.
! O verbo é be?
~form
Pessoa | Negativa
I, you, we, they | {don't} work
~weak
do you | djə | {Do you} ski? | as duas palavras viram uma
~watch
She doesn't works. => She doesn't work. :: O -s já está em does.
~usuk
Have you a pen? soa antigo nos Estados Unidos.
~quiz
? She {doesn't|does not} ski. (not) || Quem leva o -s? || O -s passa para does.
? [Faça a pergunta] They live here. => Do they live here? || Falta alguém antes do sujeito.
? ___ you tired? :: Are | Do | Does || Tired é adjetivo. || Adjetivo pede be.
`;
const ids = ['g001', 'g002'];
const parsed = () => parseHelpers(TEXT, 'helpers.txt');

test('the first block is the door, and each word brings its own page', () => {
  const { door, words, errors } = parsed();
  assert.deepEqual(errors, []);
  assert.equal(door.title, 'Verbos auxiliares');
  assert.equal(door.why.core.length, 2);
  assert.deepEqual(door.pairs, [{ a: 'can', b: 'could', ex: ['I {can} help.', 'I {could} help.'], why: 'A segunda é a primeira vista de longe.' }]);
  assert.deepEqual(door.bridge, [{ pt: 'trabalharíamos', en: 'we would work', key: 'would' }]);
  const [w] = words;
  assert.deepEqual([w.key, w.name, w.forms, w.short, w.pt, w.units], ['do', 'do', ['do', 'does', 'did'], ["don't", "doesn't", "didn't"], 'fazer, ou sem tradução', ids]);
  assert.equal(w.job, 'Carrega o not, a pergunta e a ênfase.');
  assert.deepEqual(w.weak, [{ w: 'do you', ipa: 'djə', ex: '{Do you} ski?', when: 'as duas palavras viram uma' }]);
  assert.equal(w.why.uses.length, 2);
  assert.equal(w.quiz.length, 3);
  assert.equal(w.watch[0].right[0], "She doesn't work.");
  assert.ok(w.usuk.startsWith('Have you a pen?'));
});

const wrong = (a, b) => { assert.ok(TEXT.includes(a), a); const got = parseHelpers(TEXT.replace(a, b), 'helpers.txt'); return [...got.errors, ...validateHelpers(got, ids, ['would', 'present'])].join('\n'); };
test('the build stops at what would teach something wrong', () => {
  assert.deepEqual(validateHelpers(parsed(), ids, ['would', 'present']), []);
  for (const [a, b, why] of [
    ['g001 g002', 'g001 g999', /no unit g999/],
    ["She doesn't works. =>", "She does not work. =>", /the checker accepts/],
    ['I {do} like it.', 'I do like it.', /mark the form/],
    ['She {doesn\'t} ski. | Ela', 'She {doesn\'t} like grey. | Ela', /British spelling "grey"/],
    ['{Do you} ski?', 'Do you ski?', /mark the form/],
    ['Are | Do | Does ||', 'Are | Are | Does ||', /repeated option/],
    ['|| Falta alguém antes do sujeito.', '', /no hint/],
    ['! O verbo é be?', '', /needs "!"/],
    ['| would\n\n# do', '| wood\n\n# do', /no helper "wood"/],
    ['job: Carrega o not, a pergunta e a ênfase.\n', '', /missing "job"/],
    ['~usuk\nHave', '~usuk\nHave you a pen — ', /plain quotes and no dashes/],
    ['~weak\ndo you | djə | {Do you} ski? | as duas palavras viram uma\n', '~weak\ndo you | djə\n', /expected "words \| sound/],
  ]) assert.match(wrong(a, b), why, b);
  assert.match(wrong('? [Faça a pergunta] They live here. => Do they live here? || Falta alguém antes do sujeito.\n', '? They live here\n'), /unreadable question/);
  // The option that is wrong on purpose may be wrong in its punctuation, and the right one may not.
  assert.equal(wrong('Are | Do | Does ||', 'Are | Say "do". | Does ||'), '');
  assert.match(wrong('Are | Do | Does ||', 'Say "do". | Do | Does ||'), /inside the quotation marks/);
});

test('every English word of the pages is read aloud, so every one needs a pronunciation', () => {
  const words = helperWords(parsed());
  for (const w of ["doesn't", 'ski', 'drive', 'like', 'help', 'live', 'tired', 'would']) assert.ok(words.has(w), w);
  assert.ok(![...words].some(w => /[ãçéíóõ]/.test(w)));
});

test('the practice of a word asks first for what is weak or was never seen, and keeps the reason for the end', () => {
  const { words } = parsed(), first = helperDrill(words, {}, 0, 10);
  assert.equal(first.length, 3);
  assert.ok(first.every(a => a.mem.startsWith('aux:do:') && a.unit === 'guia' && a.q));
  const mem = Object.fromEntries(first.map(a => [a.mem, { s: 4 }]));
  delete mem['aux:do:1'];
  assert.equal(helperDrill(words, mem, 1, 10)[0].mem, 'aux:do:1');
  assert.ok(first.find(a => a.mem === 'aux:do:0').q.why);
});

test('who looks for a helper word lands on its page before anywhere else', () => {
  const others = [{ k: 'place', at: 'to', t: 'to', s: 'para' }, { k: 'unit', at: 'g005', t: 'I do, he does', s: 'fazer' }, { k: 'verb', at: 'do', t: 'do, did, done', s: 'fazer' }, { k: 'word', at: 'g009', t: 'do', s: 'fazer' }, { k: 'unit', at: 'g023', t: 'be, have, do: the helpers', s: 'os três verbos ajudantes' }];
  const more = parseHelpers(`${TEXT}
# must | must, have to | must, have to, had to | mustn't | dever, ter que | g001
# to | to | to, going to | wanna, gonna | a, para | g001`, 'helpers.txt');
  const rows = [...others, ...helperRows(more)], first = q => { const r = search(rows, q)[0]; return `${r.k}:${r.at}`; };
  for (const [q, at] of [['do', 'aux:do'], ['does', 'aux:do'], ["don't", 'aux:do'], ['to', 'aux:to'], ['gonna', 'aux:to'], ['must', 'aux:must'], ['have to', 'aux:must'], ['auxiliares', 'aux:'], ['verbos auxiliares', 'aux:'], ['auxiliar', 'aux:'], ['ajudante', 'aux:'], ['modal', 'aux:'],
    ['verbo to do', 'aux:do'], ['to do', 'aux:do'], ['verbo do', 'aux:do'], ['auxiliar do', 'aux:do'], ['modal must', 'aux:must'], ['verbo must', 'aux:must'], ['verbo dever', 'aux:must'], ['infinitivo', 'aux:to'], ['verbo to', 'aux:to']]) assert.equal(first(q), at, q);
  assert.deepEqual(search(rows, 'não tem tradução').map(r => [r.k, r.at, r.i]), [['auxq', '', 0]], 'a doubt of a page is found by its words');
  assert.equal(first('fazer'), 'unit:g005', 'a meaning in Portuguese follows the usual order');
});
