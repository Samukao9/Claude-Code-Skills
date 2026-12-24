import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseUnits } from '../tools/parse.mjs';
import { validateUnit, collectWords, checkBooks } from '../tools/validate.mjs';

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

test('a transformation whose answer equals the prompt is reported', () => {
  assert.match(problems(u => { u.test.qs[1] = { k: 'full', stem: 'We are ready.', answers: ["We're ready."] }; }), /same as the prompt/);
});

test('repeated options, British spelling, unknown sounds and stray marks are reported', () => {
  assert.match(problems(u => { u.teach.flatMap(t => t.qs).find(q => q.options).options = ['are', 'is', 'is']; }), /repeated option/);
  assert.match(problems(u => { u.say[0].en = 'My favourite colour is blue.'; }), /British spelling/);
  assert.match(problems(u => { u.sound.use = ['nope']; }), /unknown sound/);
  assert.match(problems(u => { u.words[0].ex = 'I am afraid.'; }), /words afraid/);
  assert.match(problems(u => { u.test.qs[0] = { k: 'gap', stem: ['My phone __ old, but the photos ', ['are'], ' good.'] }; }), /stray blank/);
});

test('American words that only look British are left alone', () => {
  for (const s of ['A realistic plan needs realism.', 'He sent a telegram to the center.', 'Many organisms live here.', 'She only drinks Earl Grey.']) assert.doesNotMatch(problems(u => { u.role.they = s; }), /British/, s);
  for (const s of ['I realised it late.', 'The organisation grew.', 'She apologises a lot.', 'The earl wore a grey hat.']) assert.match(problems(u => { u.role.they = s; }), /British/, s);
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
  assert.match(checkBooks([unit('k001', azar([1, 6]))], books).errors[0], /no exercise 2\.6/);
  assert.match(checkBooks([unit('k001', azar([1, 2], [18, 20]))], books).errors[0], /2\.1 is on page 16/);
  assert.match(checkBooks([unit('g001', { book: 'ess', unit: 9 })], { ess: { units: { 1: {} } } }).errors[0], /ess has no unit 9/);
});

test('a unit of a book that the course forgets is reported', () => {
  const books = { bas: { units: { 1: {}, 2: {}, 3: {} } } }, unit = (id, n) => ({ id, at: 'x:1', refs: [{ book: 'bas', unit: n }] });
  assert.deepEqual(checkBooks([unit('g001', 1), unit('g002', 1)], books).loose, ['bas 2', 'bas 3']);
  assert.deepEqual(checkBooks([unit('g001', 1), unit('g002', 2), unit('g003', 3)], books).loose, []);
});
