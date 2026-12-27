import test from 'node:test';
import assert from 'node:assert/strict';
import { parseVerbs, parsePlaces, parseTopics, parseTenses, parseLists, parseShelves } from '../tools/lists.mjs';

test('verbs come in families, each with its reason', () => {
  const { groups, errors } = parseVerbs('// note\n= Nada muda | O verbo já terminava em t.\nput put put | pôr\nget got gotten/got | conseguir, ficar\n');
  assert.deepEqual(errors, []);
  assert.deepEqual(groups, [{ name: 'Nada muda', why: 'O verbo já terminava em t.', verbs: [{ b: 'put', p: 'put', pp: 'put', pt: 'pôr' }, { b: 'get', p: 'got', pp: 'gotten/got', pt: 'conseguir, ficar' }] }]);
});

test('a form said with the second reading of its word is marked with ~', () => {
  const { groups, errors } = parseVerbs('= A | b\nread read~ read~ | ler\ndive dove~/dived dived | mergulhar\nput put put | pôr\n');
  assert.deepEqual(errors, []);
  assert.deepEqual(groups[0].verbs, [{ b: 'read', p: 'read', pp: 'read', pt: 'ler', second: ['p:read', 'pp:read'] }, { b: 'dive', p: 'dove/dived', pp: 'dived', pt: 'mergulhar', second: ['p:dove'] }, { b: 'put', p: 'put', pp: 'put', pt: 'pôr' }]);
});

test('a verb without its three forms, twice in the list, or outside a family is refused', () => {
  assert.match(parseVerbs('put put | pôr').errors.join(), /verbs\.txt:1/);
  assert.match(parseVerbs('= A | b\nput put | pôr').errors.join(), /three forms/);
  assert.match(parseVerbs('= A | b\nput put put | pôr\nput put put | pôr').errors.join(), /twice/);
});

test('places have a sentence with the word marked, and its translation', () => {
  const { places, errors } = parsePlaces('in | dentro de | The boots are {in} the box. | As botas estão na caixa.\n');
  assert.deepEqual(errors, []);
  assert.deepEqual(places, [{ w: 'in', pt: 'dentro de', ex: 'The boots are {in} the box.', tr: 'As botas estão na caixa.' }]);
  assert.match(parsePlaces('in | dentro de | The boots are in the box. | x').errors.join(), /mark/);
});

test('subjects open their ranges, and every unit is in exactly one', () => {
  const ids = ['g001', 'g002', 'g003', 'b001'];
  const { topics, errors } = parseTopics('be | Be | ser e estar | g001-g003 b001', ids);
  assert.deepEqual(errors, []);
  assert.deepEqual(topics, [{ key: 'be', pt: 'Be', about: 'ser e estar', units: ids }]);
  assert.equal(parseTopics('be | Be | ser e estar | g001-g003 b001 | verbo to be, there is', ids).topics[0].also, 'verbo to be, there is', 'the names that other books give it');
  assert.match(parseTopics('be | Be | x | g001 g002 b001', ids).errors.join(), /g003/);
  assert.match(parseTopics('be | Be | x | g001-g003 b001 g002', ids).errors.join(), /g002.*twice/);
  assert.match(parseTopics('be | Be | x | g001-g003 b001 b009', ids).errors.join(), /b009/);
});

test('a tense needs its moment, its reason, its drawing and units that exist', () => {
  const good = '# past-simple | passado simples | g001\nwhen: acabou\nwhy: porque sim\ndraw: Lá atrás :: dot -3 then ; now\nex: I went. | Eu fui.\n';
  const { tenses, errors } = parseTenses(good, ['g001']);
  assert.deepEqual(errors, []);
  assert.deepEqual(tenses['past-simple'].ex, [{ en: 'I went.', pt: 'Eu fui.' }]);
  assert.match(parseTenses(good, ['g002']).errors.join(), /g001/);
  assert.match(parseTenses(good.replace('why: porque sim\n', ''), ['g001']).errors.join(), /missing why/);
});

const LIST = '# plurais | Plurais que fogem da regra | Restos de um inglês antigo | g065\n= A vogal de dentro muda | O plural antigo mexia na vogal.\nfoot, {feet} | pé | My {feet} hurt. | Meus pés doem.\ntooth, {teeth} | dente\n= Iguais nos dois | O grupo vale mais que o bicho.\ndeer | veado\n';

test('a list has groups with a reason, and items with or without a sentence', () => {
  const { lists, errors } = parseLists(LIST, 'plurals.txt', ['g065']);
  assert.deepEqual(errors, []);
  assert.deepEqual(lists, [{ key: 'plurais', name: 'Plurais que fogem da regra', lead: 'Restos de um inglês antigo', units: ['g065'], groups: [
    { name: 'A vogal de dentro muda', why: 'O plural antigo mexia na vogal.', items: [{ en: 'foot, {feet}', pt: 'pé', ex: 'My {feet} hurt.', tr: 'Meus pés doem.' }, { en: 'tooth, {teeth}', pt: 'dente' }] },
    { name: 'Iguais nos dois', why: 'O grupo vale mais que o bicho.', items: [{ en: 'deer', pt: 'veado' }] }] }]);
});

test('a list refuses what the learner could not use', () => {
  const wrong = (from, to) => parseLists(LIST.replace(from, to), 'plurals.txt', ['g065']).errors.join();
  assert.match(wrong('g065', 'g999'), /plurals\.txt:1 .*g999/);
  assert.match(wrong(' | O plural antigo mexia na vogal.', ''), /plurals\.txt:2/);
  assert.match(wrong(' | Meus pés doem.', ''), /plurals\.txt:3 .*translation/);
  assert.match(wrong('My {feet} hurt.', 'My feet hurt.'), /plurals\.txt:3 .*mark/);
  assert.match(wrong('tooth, {teeth} | dente', 'foot, {feet} | pé'), /plurals\.txt:4 .*twice/);
  assert.match(wrong('My {feet} hurt.', 'My favourite {feet} hurt.'), /favourite/);
  assert.match(wrong('deer | veado\n', ''), /Iguais nos dois.*empty/);
  assert.match(parseLists('deer | veado\n', 'plurals.txt', []).errors.join(), /outside/);
});

test('a list says when its clues are in Portuguese', () => {
  const head = LIST.split('\n')[0];
  const { lists, errors } = parseLists(LIST.replace(head, `${head} | pt`), 'plurals.txt', ['g065']);
  assert.deepEqual(errors, []);
  assert.equal(lists[0].clue, 'pt');
  assert.match(parseLists(LIST.replace(head, `${head} | x`), 'plurals.txt', ['g065']).errors.join(), /plurals\.txt:1 .*pt/);
});

test('an item can bring the wrong ways to write its sentence: the same words, with other marks or capitals', () => {
  const list = more => parseLists(`# pontuacao | Pontuação | Marcas | g065\n= Dia e mês | São nomes próprios.\nMonday | segunda-feira | We close on {Monday}. | Fechamos na segunda.${more}\n`, 'x.txt', ['g065']);
  const { lists, errors } = list(' | We close on monday. / We close on, Monday.');
  assert.deepEqual(errors, []);
  assert.deepEqual(lists[0].groups[0].items, [{ en: 'Monday', pt: 'segunda-feira', ex: 'We close on {Monday}.', tr: 'Fechamos na segunda.', not: ['We close on monday.', 'We close on, Monday.'] }]);
  assert.match(list(' | We close in monday.').errors.join(), /x\.txt:3 .*same words/);
  assert.match(list(' | We close on Monday.').errors.join(), /x\.txt:3 .*right one/);
  assert.match(list(' | We close on monday. / We close on monday.').errors.join(), /x\.txt:3 .*twice/);
  assert.match(list(' | We close on monday. | and more').errors.join(), /x\.txt:3 .*expected/);
});

test('shelves say the order of the lists, and every list is on exactly one', () => {
  const keys = ['plurais', 'phrasal', 'frases'];
  const { shelves, errors } = parseShelves('// note\nFalando com as pessoas | frases\nO que anda junto | phrasal plurais\n', keys);
  assert.deepEqual(errors, []);
  assert.deepEqual(shelves, [{ name: 'Falando com as pessoas', lists: ['frases'] }, { name: 'O que anda junto', lists: ['phrasal', 'plurais'] }]);
  assert.match(parseShelves('A | frases phrasal', keys).errors.join(), /plurais/);
  assert.match(parseShelves('A | frases phrasal plurais\nB | frases', keys).errors.join(), /shelves\.txt:2 .*frases.*twice/);
  assert.match(parseShelves('A | frases phrasal plurais outra', keys).errors.join(), /shelves\.txt:1 .*outra/);
  assert.match(parseShelves('frases phrasal plurais', keys).errors.join(), /expected/);
});

test('a list whose matter is the spelling says so', () => {
  const { lists, errors } = parseLists('# escrita | Escrita | Letras. | g001\n~exact\n= Um | Porque sim.\nstop | stopped | It {stopped}. | Parou.', 'x.txt', ['g001']);
  assert.deepEqual([errors, lists[0].exact], [[], true]);
  assert.match(parseLists('~exact', 'x.txt', []).errors.join(), /x\.txt:1 .*list/);
});

test('a British word can be one more answer, and never the one that is taught', () => {
  const list = ex => parseLists(`# casa | Casa | Palavras. | g001\n= Um | Porque sim.\nroommate | quem divide a casa | ${ex} | Quem mora comigo.`, 'x.txt', ['g001']).errors.join();
  assert.equal(list('My {roommate|flatmate}.'), '');
  assert.match(list('My {flatmate|roommate}.'), /flatmate/);
  assert.match(list('My favourite {roommate}.'), /favourite/);
});

test('the gaps of a list follow the rules of the other gaps', () => {
  const list = ex => parseLists(`# casa | Casa | Palavras. | g001\n= Um | Porque sim.\nlook at | olhar | ${ex} | Olhe.`, 'x.txt', ['g001']).errors.join();
  assert.match(list('Look {at|at the} the door.'), /repeats "the"/);
  assert.match(list('Look {at|} the door.'), /empty gap/);
});

test('the sentence of a list is well written without its clue too', () => {
  const list = ex => parseLists(`# casa | Casa | Palavras. | g001\n= Um | Porque sim.\np.m. | da noite | ${ex} | Fechamos às nove.`, 'x.txt', ['g001']).errors.join();
  assert.match(list('We close at nine {p.m.|at night} (da noite).'), /two periods/);
  assert.equal(list('We close at nine {p.m.|at night} (da noite) on Fridays.'), '');
});

test('a list says the other names that it has in books and classes', () => {
  const { lists, errors } = parseLists('# falsos | Falsos amigos | Cara de português. | g001\n~also falsos cognatos, false friends\n\n= Um | Porque sim.\npretend | fingir | I {pretend}. | Eu finjo.', 'x.txt', ['g001']);
  assert.deepEqual([errors, lists[0].also, lists[0].groups.length], [[], 'falsos cognatos, false friends', 1]);
  assert.match(parseLists('~also x', 'x.txt', []).errors.join(), /x\.txt:1 .*list/);
});
