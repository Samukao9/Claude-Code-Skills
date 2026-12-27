import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { marker, parseTongues, setApart, dictionaryOf } from '../tools/tongue.mjs';
import { tonguesIn, unmarked, capital } from '../app/js/core/markup.js';
import { VOWELS, GLIDES, CONSONANTS } from '../app/js/core/ipa.js';

// A small dictionary: what the build takes from CMUdict and from the course.
const EN = new Set(`dj be you are am is i he she they we it not don't doesn't would will should can could must had have has been do does did the an of in on at to for from with by like look wait want help tell said told give call friend mine tired trip children tag name dog book car chance happy money friends one since until after before this that these those who what why when where how tall if as so some any many much few little lot said to soon long well good same such like maya dev lake time late case live tv hospital plural singular normal formal decide use no me come a and or but shoe store ten-dollar bill three hour meeting problem has arisen know where her him them us my mr stop here window something reason point fight bench chair park plan hope promise resume data shows perfect present past simple continuous tom go went gone aren't isn't i'm it's he'll getting doing sleeping waiting ing pay thank care speak english general real sorry looking because picture work way dishes yoga every other day prefer music coffee tastes warm nobody none whom bus fewer better besides also there buy being pick up ex anime se 3rd day mrs title s z x`.split(/\s+/));
const { errors, ...words } = parseTongues(fs.readFileSync(new URL('../content/tongues.txt', import.meta.url), 'utf8'));
const mark = marker({ isEnglish: w => EN.has(w), ...words });
const same = (...lines) => { for (const s of lines) assert.equal(mark(s.replace(/\*/g, '')), s); };

test('English words, sentences and endings are set apart, with their own punctuation', () => {
  same(
    'O *be* vai para a frente e funciona como sinal de pergunta. *You are* passa a *are you*, e mais nada se mexe.',
    'Por que *How tall are you?*, se eu quero saber a altura?',
    'Por que *Who are you waiting for?* termina com *for*?',
    'O *-ing* mostra a ação aberta, e o *-ed* fecha.',
    'Depois de *\'s* vem o nome.',
    'Sem *go, went, gone* não há como.',
    'É a diferença entre *do/does* e *did*.',
    '*You\'re* = *you are*.',
    '*I\'m tired.*',
  );
});

test('a verb of Portuguese stays Portuguese after the course says "in the USA"', () => {
  const mark = marker({ isEnglish: w => EN.has(w) || w === 'usa', ...words });
  for (const s of ['O português usa "tem", e o inglês usa *do* e *did*.', 'Quando a pergunta com *who* não usa *do*?', 'Com *be* não se usa *do*.']) assert.equal(mark(s.replace(/\*/g, '')), s);
});

test('a word that the course says in the two languages has to be in a list', () => {
  const { isEnglish, undecided } = dictionaryOf({ course: w => ['usa', 'home'].includes(w), english: w => ['usa', 'home', 'sale', 'owl'].includes(w), portuguese: new Set(['usa', 'sale']) });
  assert.deepEqual(['home', 'owl', 'sale', 'casa'].map(isEnglish), [true, true, false, false]);
  assert.deepEqual([...undecided], []);
  assert.equal(isEnglish('usa'), true);
  assert.deepEqual([...undecided], ['usa']);
});

test('a word of both languages is English beside English, unless the grammar of Portuguese says otherwise', () => {
  same(
    '*Give me the book* e *call me*.',
    'Vale para *a book, a ten-dollar bill* e *a friend of mine*.',
    '*A problem has arisen.*',
    'Isso corresponde a *on*, e *one* não.',
    'Responde a *how tall*, igual a *here*.',
    'Vem antes do *to*, depois do *have* e no *-ing*.',
    'Fica no *simple past*.',
    '*Do you know where he is?* O *do* carrega o tempo.',
    'Sem *do, does* ou *did*.',
    '*What do you do?* tem dois *do*.',
    '"O que você *do*" não existe, e *so I do* existe.',
    'Quem *do the dishes* e *do yoga*? O lugar do *the* é outro, e depois do não vem a vida.',
    '*Do not wait*, e não *do something*. O *to* do infinitivo e o *-s* do nome.',
    '*To do* no lugar do *be*.',
    '*be* no passado, e *had to* no meio.',
    'Não existe *no money* sem *no*.',
    '*As soon as* e *as long as* são blocos.',
    'O *the same as* aceita as duas.',
    '*Hope, plan, decide, promise* pedem *to*. Quem decide é você.',
    '*In case* é *in case*, no plural ou no singular.',
    '*The hospital* é o prédio, e o hospital é o hospital.',
    'O tom formal pede *would*.',
    'Se for possível, use *for*. *Look for* pede *for*.',
    'Falta uma ação, *come*, e o *do* fica no lugar dela.',
  );
});

test('the preposition and the article, the verb and the pronoun', () => {
  same(
    'Prestes a: falta pouco. Acostumado a. Igual a *here*. O artigo é *a*, e sem *a* não dá.',
    'O português põe "as", "os" e "a", e o *as* do inglês compara.',
    '*I work for a hotel in Chicago*. Prefira *a warm coffee, in a ... way*.',
    'Tudo está no *a*. A família *some-, any-, no-*. O auxiliar se move, e o *do* pergunta.',
    'O *as* e o *as ... as*, ou *as...as*, são um par.',
    '*Some* serve para o que não se conta. Oferta: *some*. Uso *some, any* e *much*.',
    'O *of* some na fala. *Because* some junto com o sujeito. A frase some.',
    'Uso *no* para negar o nome: *there are no coffee*. O resto fica no passado, no *if* e no *perfect*.',
    'Vem com *for* ou *since*. Se for o caso, *for* mede.',
    'Quem escreve *use to* esquece uma letra. Só não use *to* ali.',
    '*Buy some*, e ela some.',
    '*Hope, plan, decide*: verbos de futuro.',
    '*Every other day*, no singular. *Tired* é um sopro, some na fala.',
  );
});

test('a question in English keeps its mark, and a question in Portuguese about English keeps its own', () => {
  same(
    '*Who are you waiting for?* termina com *for*.',
    '*Can you help me?* Está perto da pessoa.',
    'Por que não digo *a coffee*?',
    'Digo *I\'m tired*. Depois explico.',
  );
});

test('a word written the way it sounds, and one that no dictionary has, are English too', () => {
  same(
    'Verbo: *AL-ter-nate*.',
    '*SUS-pect; sus-PECT*',
    'Reescreva com *Mr. Dev*, e o Sr. Dev responde.',
    '*de-SSERT; A-pron*, com a força no começo.',
    '*keychain* = chaveiro',
    'Quadro branco = *whiteboard*',
    'Vice-versa, o ex-chefe e o pão-duro ficam.',
  );
});

test('the file of shared words refuses a line it does not know', () => {
  assert.deepEqual(errors, []);
  assert.deepEqual(parseTongues('pt: e com\noutra: x\npt: com\ntrecho: a com | b\ntrecho: b').errors, ['tongues.txt:2: unknown list "outra"', 'tongues.txt:3: "com" is already in the list', 'tongues.txt:5: "b" is already in the list']);
});

test('Portuguese stays Portuguese, quoted or not', () => {
  same(
    'O português não precisa disso, porque "você está pronto" vira pergunta só com a voz.',
    'As duas chaves, no fim do dia, com a mesma forma.',
    'Se a resposta for outra, me diga.',
    'Um dado normal no singular.',
  );
});

test('a stretch that the file names stays Portuguese, and one word alone counts only when it is the whole text', () => {
  const { errors, stretches } = parseTongues('trecho: home; | fazer home call | eu, me, mim | um time | timer\n');
  assert.deepEqual(errors, []);
  const mark = marker({ isEnglish: w => EN.has(w) || ['home', 'timer'].includes(w), ...words, stretches });
  const same = (...lines) => { for (const s of lines) assert.equal(mark(s.replace(/\*/g, '')), s); };
  same('home; *home* é a casa', 'fazer home call; *a home call* é outra coisa', 'eu, me, mim', '*call me* e *me*', 'em um time bom', 'um *timer*', 'timer');
});

test('the notes of the sounds set their English apart', () => {
  const mark = marker({ isEnglish: w => EN.has(w) || ['pen', 'ben', 'hot', 'tree', 'team', 'deep'].includes(w), ...words });
  for (const x of [...VOWELS, ...GLIDES, ...CONSONANTS.flatMap(c => c.items)]) assert.equal(x.at(-1), mark(x.at(-1)));
});

test('what the writer marked stays as it is, and the rest is still found', () => {
  assert.equal(mark('O particípio perdeu o *e* do -en, e o n colou no r.'), 'O particípio perdeu o *e* do *-en*, e o *n* colou no *r*.');
  assert.equal(mark('A forma *some* cai depois de do, e the fica.'), 'A forma *some* cai depois de *do*, e *the* fica.');
  assert.equal(mark(''), '');
  assert.equal(mark(undefined), undefined);
});

test('the build marks what a page explains, and leaves alone what is said, typed, compared or translated', () => {
  const at = setApart(mark);
  const q = { k: 'gap', instr: 'Reescreva com if', stem: [['am'], ' I?'], hint: 'O verbo é o be.', why: 'Com I vai am.' };
  const marks = { instr: 'Reescreva com *if*', hint: 'O verbo é o *be*.', why: 'Com *I* vai *am*.' };
  const why = { core: ['O be liga.'], uses: [{ form: 'am', when: 'falo do be', why: 'Sem be não há frase.', ex: 'I {am} here.', pt: 'Eu estou no be.' }], asks: [{ q: 'Por que are?', a: 'O are é de you.' }], draw: [{ cap: 'O be.', kind: 'x' }], tip: 'Tem be?' };
  const told = { core: ['O *be* liga.'], uses: [{ form: 'am', when: 'falo do *be*', why: 'Sem *be* não há frase.', ex: 'I {am} here.', pt: 'Eu estou no be.' }], asks: [{ q: 'Por que *are*?', a: 'O *are* é de *you*.' }], draw: [{ cap: 'O *be*.', kind: 'x' }], tip: 'Tem *be*?' };
  const unit = { id: 'g001', title: 'Am, is, are', pt: 'o be', goal: 'Use be.', why, teach: [{ en: 'Use be.', pt: 'Use be.', qs: [q] }], talk: { title: 'Be', lines: [['Dev', 'I am.']], qs: [q] }, read: { title: 'Be', text: ['I am.'], qs: [q] }, test: { qs: [q], open: 'Use be.' },
    watch: [{ wrong: 'I is.', right: ['I am.'], why: 'Com I vai am.' }], words: [{ w: 'be', pt: 'ser do be', more: 'vem de being' }], say: [{ en: 'I am.', pt: 'Eu sou do be.' }], covers: [{ pt: 'o be', at: ['x 1A'], in: ['t1'] }], usuk: 'Use be.' };
  assert.deepEqual(at.unit(unit), { ...unit, pt: 'o *be*', why: told, teach: [{ en: 'Use be.', pt: 'Use *be*.', qs: [{ ...q, ...marks }] }], talk: { ...unit.talk, qs: [{ ...q, ...marks }] }, read: { ...unit.read, qs: [{ ...q, ...marks }] }, test: { qs: [{ ...q, ...marks }], open: 'Use be.' },
    watch: [{ wrong: 'I is.', right: ['I am.'], why: 'Com *I* vai *am*.' }], words: [{ w: 'be', pt: 'ser do be', more: 'vem de *being*' }], covers: [{ pt: 'o *be*', at: ['x 1A'], in: ['t1'] }] });
  assert.deepEqual(at.unit({ ...unit, why: undefined, covers: undefined }).covers, undefined, 'a unit without the two parts stays without them');
  assert.deepEqual(at.family({ name: 'Com be', why: 'O be.', verbs: [{ b: 'be', p: 'was', pp: 'been', pt: 'ser, o be' }] }), { name: 'Com *be*', why: 'O *be*.', verbs: [{ b: 'be', p: 'was', pp: 'been', pt: 'ser, o *be*' }] });
  assert.deepEqual(at.place({ w: 'at', pt: 'no be', ex: 'I am {at} home.', tr: 'Eu sou do be.' }), { w: 'at', pt: 'no *be*', ex: 'I am {at} home.', tr: 'Eu sou do be.' });
  assert.deepEqual(at.list({ key: 'k', name: 'Com be', lead: 'O be.', groups: [{ name: 'Só be', why: 'O be.', items: [{ en: 'be', pt: 'ser; o be', ex: 'I {am}.', tr: 'Eu sou do be.' }] }] }), { key: 'k', name: 'Com *be*', lead: 'O *be*.', groups: [{ name: 'Só *be*', why: 'O *be*.', items: [{ en: 'be', pt: 'ser; o *be*', ex: 'I {am}.', tr: 'Eu sou do be.' }] }] });
});

test('the page takes the marks apart, and what is copied goes without them', () => {
  assert.deepEqual(tonguesIn('O *be* some, e *do* fica.'), ['O ', ['be'], ' some, e ', ['do'], ' fica.']);
  assert.deepEqual(tonguesIn('*I am.*'), [['I am.']]);
  assert.deepEqual(tonguesIn('Nada.'), ['Nada.']);
  assert.equal(unmarked('O *be* some, e *do* fica. 2 * 3'), 'O be some, e do fica. 2 * 3');
  assert.deepEqual(['*present perfect* e outros', 'o be', '*-ing* e *-ed*'].map(capital), ['*Present perfect* e outros', 'O be', '*-ing* e *-ed*']);
});

test('letters, sounds and pieces of words are set apart like the words, unless quotes already do it', () => {
  same(
    'A letra *i* do particípio é a do verbo, e o *n* encosta.',
    'O *ie* vira *y*, e o *gh* ficou na escrita. Depois de *s, z, sh, ch, x*, entra uma vogal.',
    'Nada de "i" depois. Um som parecido com o "ch" do alemão, e o "u" do português.',
    '*ɪ* é curto, *i* é longo. Virou */ɛ/*, e *to* = *tə*. Uma sílaba extra *ɪz*.',
    'O *in-* que não nega. O *-rr-* no passado.',
    '*pick‿it‿up* vira "pi-ki-tup".',
    '*DD* no meio. O *D* e o *Y* se juntam num "dj". *SC* com som de *S*, e *CI* com som de *SH*.',
  );
});

test('hours, abbreviations and the question at the end of a sentence', () => {
  same(
    'A lista fica completa. *I.e.* é "isto é", e *e.g.* é "por exemplo".',
    'Às 10h: aberto. A 1ª e o 2º. Mas *the 3rd day*.',
    'O relógio tem doze horas, e *a.m.* ou *p.m.* completa: *12 a.m.* confunde.',
    'Funciona como título, igual a *Mr.* ou *Mrs.* antes do nome.',
    '*Where is it?* vira *Do you know where it is?*',
    'Por que se diz *you are*? Por que se diz *Don\'t be late*? E posso dizer *Do you like*?',
    'O desenho é o de *Are you waiting for him?*',
  );
});

test('a hyphen does not make a Portuguese word English', () => {
  same('*pay* = anime-se, e *a ten-dollar bill*.');
});
