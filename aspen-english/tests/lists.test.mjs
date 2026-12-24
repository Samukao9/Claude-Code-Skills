import test from 'node:test';
import assert from 'node:assert/strict';
import { parseVerbs, parsePlaces, parseTopics, parseTenses } from '../tools/lists.mjs';

test('verbs come in families, each with its reason', () => {
  const { groups, errors } = parseVerbs('// note\n= Nada muda | O verbo já terminava em t.\nput put put | pôr\nget got gotten/got | conseguir, ficar\n');
  assert.deepEqual(errors, []);
  assert.deepEqual(groups, [{ name: 'Nada muda', why: 'O verbo já terminava em t.', verbs: [{ b: 'put', p: 'put', pp: 'put', pt: 'pôr' }, { b: 'get', p: 'got', pp: 'gotten/got', pt: 'conseguir, ficar' }] }]);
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
