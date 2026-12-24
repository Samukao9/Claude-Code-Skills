import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseUnits } from '../tools/parse.mjs';
import { STEPS } from '../app/js/core/plan.js';
import { buildStep, fromItem, fromQuestions, reviewItems, extraPractice, optionsOf } from '../app/js/core/steps.js';

const { units } = parseUnits(fs.readFileSync(new URL('../content/green/01-present.txt', import.meta.url), 'utf8'));
const [u1, u2] = units;
const sounds = Object.fromEntries(['contractions', 'th-voiced', 'rising', 'falling', 'final-nasals', 'linking'].map(id => [id, { id, ipa: 'x', name: id, mouth: 'm', trap: 't', words: ['this', 'that', 'they'], pairs: id === 'th-voiced' ? [['they', 'day'], ['then', 'den'], ['those', 'doze']] : [], line: 'They are here.' }]));
const books = { ess: { name: 'Essential', units: { 1: { p: [9, 10], ex: [{ n: 1, items: 6, y0: 0.09, y1: 0.16, key: [[263, 0, 0.1, 0.3, 0.2]] }, { n: 2, items: 9, y0: 0.17, y1: 0.28, key: [[263, 0, 0.2, 0.3, 0.3]] }] } } } };
const env = { sounds, books, units: { g001: u1, g002: u2 }, review: [], errors: [], mine: {} };
const all = u => STEPS.map(s => [s.key, buildStep(u, s.key, env)]);

test('every step of every unit has something to do', () => {
  for (const u of units) for (const [key, list] of all(u)) assert.ok(list.length > 0, `${u.id} ${key}`);
});

test('activity ids are unique and do not change between visits', () => {
  const ids = all(u1).flatMap(([, l]) => l.map(a => a.id));
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(ids, all(u1).flatMap(([, l]) => l.map(a => a.id)));
});

test('grammar shows the idea once, with its question, then mistakes and an own example', () => {
  const g = buildStep(u1, 'grammar', env);
  assert.equal(g[0].ctx.idea.en, u1.teach[0].en);
  assert.ok(g.some(a => a.label === 'Corrija a frase'));
  assert.ok(g.some(a => a.ctx?.table));
  assert.equal(g.at(-1).kind, 'open');
});

test('book exercises keep the original order and numbering, in small blocks', () => {
  const b = buildStep(u1, 'book', env);
  assert.deepEqual(b.map(a => [a.ctx.n, a.ctx.from, a.ctx.to]), [['1.1', 1, 6], ['1.2', 1, 5], ['1.2', 6, 9]]);
  assert.ok(b.every(a => a.origin === 'livro'));
  assert.deepEqual(b[0].ctx.pages, [9, 10]);
});

test('a unit without a mapped book says so instead of pretending', () => {
  const [a] = buildStep({ ...u1, refs: [] }, 'book', env);
  assert.equal(a.kind, 'info');
  assert.equal(a.origin, 'teresa');
});

test('listening hides the transcript until the very last activity', () => {
  const l = buildStep(u1, 'listening', env);
  const transcript = l.findIndex(a => a.kind === 'transcript');
  assert.equal(transcript, l.length - 1);
  assert.ok(l.slice(0, transcript).every(a => a.ctx.audio?.hidden === true));
  assert.ok(l.some(a => a.label.startsWith('Ditado')));
});

test('translation goes both ways, and the way back starts from the learner\'s own Portuguese', () => {
  const t = buildStep(u1, 'translation', { ...env, mine: { 'g001:pt3': 'Minha versão em português' } });
  assert.ok(t.some(a => a.label === 'Traduza para o inglês'));
  assert.ok(t.some(a => a.label === 'Traduza para o português'));
  const back = t.filter(a => a.label.startsWith('Tradução reversa'));
  assert.ok(back.length >= 2);
  assert.ok(back.some(a => a.q.stem === 'Minha versão em português'));
  assert.ok(back.every(a => a.q.answers.length));
});

test('review mixes what is calling from other units with the learner\'s own mistakes', () => {
  const r = buildStep(u1, 'review', { ...env, review: ['g002:s0', 'g002:w:seat', 'g001:t0.0'], errors: [{ tag: 'age', mine: 'I have 22 years', fix: "I'm 22", why: 'Idade usa be.' }] });
  assert.ok(r.some(a => a.mem === 'g002:s0'));
  assert.ok(r.some(a => a.settle === 'age' && a.q.stem === 'I have 22 years'));
  assert.ok(r.length >= 6);
});

test('the same sentence comes back in a different shape', () => {
  const kinds = [0, 1, 2, 3].map(round => fromItem(u1, 's3', round).label);
  assert.equal(new Set(kinds).size, 4);
});

test('the final assessment gives no hints and ends in free production', () => {
  const f = buildStep(u1, 'final', env);
  const questions = f.filter(a => a.kind === 'question');
  assert.ok(questions.length >= 4);
  assert.ok(questions.every(a => a.mode === 'test' && !a.q.hint));
  assert.equal(f.at(-1).kind, 'open');
});

test('extra practice never repeats an id from the lesson', () => {
  const lesson = new Set(all(u1).flatMap(([, l]) => l.map(a => a.id)));
  const extra = extraPractice(u1, 1);
  assert.ok(extra.length >= 5);
  assert.ok(extra.every(a => !lesson.has(a.id)));
  assert.notDeepEqual(extra.map(a => a.id), extraPractice(u1, 2).map(a => a.id));
});

test('options are shuffled the same way every time, and not always with the answer first', () => {
  const picks = units.flatMap(u => all(u).flatMap(([, l]) => l)).filter(a => a.q?.k === 'pick');
  for (const a of picks) assert.deepEqual(optionsOf(a), optionsOf(a));
  const first = picks.filter(a => optionsOf(a)[0] === a.q.options[0]).length;
  assert.ok(first > 0 && first < picks.length * 0.7, `${first}/${picks.length}`);
});

test('the book step uses one book at a time: the preferred one, or the only one there is', () => {
  const two = { ...books, bas: { name: 'Basic', units: { 1: { p: [14, 15], ex: [{ n: 1, items: 6, y0: 0.05, y1: 0.12, key: [[281, 0, 0.1, 0.3, 0.2]] }] } } } };
  const used = pref => [...new Set(buildStep(u1, 'book', { ...env, books: two, bookPref: pref }).map(a => a.ctx.book))];
  assert.deepEqual(used(undefined), ['ess']);
  assert.deepEqual(used('bas'), ['bas']);
  assert.deepEqual(used('int'), ['ess']);
});

test('questions written during the lesson become activities with their own ids', () => {
  const acts = fromQuestions(u1, [{ k: 'full', instr: 'Diga em inglês', lang: 'pt', stem: 'Oi', answers: ['Hi.'] }], 'more1');
  assert.equal(acts[0].id, 'g001:more1:0');
  assert.equal(acts[0].unit, 'g001');
  assert.equal(acts[0].stemLang, 'pt');
  assert.equal(acts[0].kind, 'question');
});

test('REVISAR brings mistakes and weak items without filling up with the current unit', () => {
  const acts = reviewItems({ errors: [{ tag: 'age', mine: 'I have 22 years.', fix: "I'm 22.", natural: "I'm twenty-two.", why: 'x' }], review: ['g002:s1', 'g001:w:line', 'q1:s1'], units: env.units });
  assert.deepEqual(acts.map(a => a.mem), ['e:age', 'g002:s1', 'g001:w:line']);
  assert.deepEqual(acts[0].q.answers, ["I'm 22.", "I'm twenty-two."]);
});

test('speaking starts by taking the place of someone from the conversation just heard', () => {
  const s = buildStep(u1, 'speaking', env);
  assert.deepEqual(s.map(a => a.kind), ['role', 'role']);
  assert.equal(s[0].label, 'Assuma o lugar de Lucia');
  assert.deepEqual(s[0].role.lines, u1.talk.lines.filter(l => l[0] === 'Walt').map(l => l[1]));
  assert.ok(s[0].role.heard.includes('Lucia: She\'s in the back.'));
  const crowd = { ...u1, talk: { ...u1.talk, lines: [...u1.talk.lines, ['Maya', 'Hi!']] } };
  assert.equal(buildStep(crowd, 'speaking', env).length, 1);
});
