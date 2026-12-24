import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseUnits } from '../tools/parse.mjs';
import { validateUnit, collectWords } from '../tools/validate.mjs';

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
});

test('American words that only look British are left alone', () => {
  for (const s of ['A realistic plan needs realism.', 'He sent a telegram to the center.', 'Many organisms live here.']) assert.doesNotMatch(problems(u => { u.role.they = s; }), /British/, s);
  for (const s of ['I realised it late.', 'The organisation grew.', 'She apologises a lot.']) assert.match(problems(u => { u.role.they = s; }), /British/, s);
});

test('collects every English word that needs a pronunciation', () => {
  const words = collectWords(read()[0]);
  for (const w of ['afraid', "they're", 'penguin', 'recife']) assert.ok(words.has(w), w);
  for (const w of ['português', 'não', '22']) assert.ok(!words.has(w), w);
});
