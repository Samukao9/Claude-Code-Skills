import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseUnits } from '../tools/parse.mjs';
import { STEPS } from '../app/js/core/plan.js';
import { setApart } from '../tools/tongue.mjs';
import { unclued, cluesIn, tongueOf, filled, partsOf, shownOption } from '../app/js/core/markup.js';
import { startAttempt, submit } from '../app/js/core/attempt.js';
import { buildStep, fromItem, fromQuestions, reviewItems, extraPractice, optionsOf } from '../app/js/core/steps.js';

const { units } = parseUnits(fs.readFileSync(new URL('../content/green/01-present.txt', import.meta.url), 'utf8'));
/** Two units before anyone wrote their reasons. */
const [u1, u2] = units.map(({ why, covers, ...u }) => u);
const sounds = Object.fromEntries(['contractions', 'th-voiced', 'rising', 'falling', 'final-nasals', 'linking'].map(id => [id, { id, ipa: 'x', name: id, mouth: 'm', trap: 't', words: ['this', 'that', 'they'], pairs: id === 'th-voiced' ? [['they', 'day'], ['then', 'den'], ['those', 'doze']] : [], line: 'They are here.' }]));
const books = { ess: { name: 'Essential', units: { 1: { p: [9, 10], ex: [{ n: 1, items: 6, y0: 0.09, y1: 0.16, key: [[263, 0, 0.1, 0.3, 0.2]] }, { n: 2, items: 9, y0: 0.17, y1: 0.28, key: [[263, 0, 0.2, 0.3, 0.3]] }] } } } };
const env = { sounds, books, units: { g001: u1, g002: u2 }, review: [], errors: [], mine: {} };
const all = u => STEPS.map(s => [s.key, buildStep(u, s.key, env)]);

test('every step of every unit has something to do', () => {
  for (const u of units) for (const [key, list] of all(u)) assert.ok(list.length > 0, `${u.id} ${key}`);
});

test('the words out of order come with the Portuguese: the same words can say two things', () => {
  const inGrammar = buildStep(u1, 'grammar', env).filter(a => a.q?.k === 'order' && /:o\d+$/.test(a.id));
  assert.ok(inGrammar.length > 0);
  for (const a of inGrammar) assert.equal(a.ctx.pt, u1.say[+a.id.split(':o')[1]].pt);
  const inReview = [0, 1, 2, 3].flatMap(round => reviewItems({ errors: [], review: ['g001:s0', 'g001:s1', 'g001:s2'], units: { g001: u1 } }, round)).filter(a => a.q?.k === 'order');
  assert.ok(inReview.length > 0);
  for (const a of inReview) assert.equal(a.ctx.pt, u1.say[+a.mem.split(':s')[1]].pt);
});

test('the pieces never come already in order, in none of the orders that are right', () => {
  const words = s => s.replace(/[.!?]$/, '').split(' ').join(' ');
  for (const u of units) for (const [i] of u.say.entries()) for (let round = 0; round < 12; round++) {
    const { q } = fromItem(u, `s${i}`, round);
    if (q.k === 'order') assert.ok(!q.answers.map(words).includes(q.pieces.join(' ')), `${u.id}.s${i}, round ${round}: ${q.pieces.join(' ')}`);
  }
  const two = { ...u1, say: [{ en: 'Sit down.', pt: 'Sente-se.', target: 'Sit down.' }, { en: 'Yes, today.', pt: 'Sim, hoje.', target: 'Yes, today.' }] };
  for (let round = 0; round < 24; round++) for (const item of ['s0', 's1']) { const { q } = fromItem(two, item, round); if (q.k === 'order') assert.notEqual(q.pieces.join(' '), words(q.answers[0])); }
});

test('the way back is judged by the Portuguese of the course, whatever words the learner chose for it', () => {
  const u = { ...u1, say: u1.say.map((s, i) => (i === 3 ? { en: 'The shop is closed.', pt: 'A loja está fechada.', target: 'The {shop} is closed.' } : s)) };
  const [back] = buildStep(u, 'translation', { ...env, mine: { 'g001:pt3': 'O comércio está fechado.' } }).filter(a => a.id.endsWith('back3'));
  assert.equal(back.q.stem, 'O comércio está fechado.');
  assert.equal(submit(startAttempt(back.q), 'The store is closed.').status, 'right');
});

test('the three words to use come the American way, with the comma inside the quotation marks', () => {
  assert.match(buildStep(u1, 'vocab', env).at(-1).prompt, /^Use "[^"]+," "[^"]+," and "[^"]+" in sentences /);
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

const use = (form, when, more) => ({ form, when, why: `porque ${when}`, ex: `It {${form}} so.`, pt: 'x', ...(more && { more }) });
const rooted = { ...u1,
  covers: [{ at: ['ess 1A', 'bas 1A'], pt: 'formas', in: ['t1', 'form'] }, { at: ['ess 1B'], pt: 'it', in: ['t2'] }],
  why: { core: ['A raiz.'], uses: [use('am', 'o sujeito é I', "{I'm} from Recife."), use('is', 'o sujeito é um só', 'The floor {is} wet.'), use('are', 'o sujeito é mais de um'), use('are', 'o sujeito é you', '{Are} you Walt?')], asks: [{ q: 'Por que "are" com "you"?', a: 'Porque nasceu plural.' }, { q: 'Por que it?', a: 'x' }], tip: 'Quem é o sujeito?' },
};

test('grammar opens with the root, asks for the reason of a new sentence and ends with an explanation in the learner\'s words', () => {
  const g = buildStep(rooted, 'grammar', env), kinds = g.map(a => a.id.split(':').at(-1));
  assert.equal(g[0].kind, 'root');
  assert.deepEqual(kinds.filter(k => /^c\d/.test(k)), ['c0', 'c1', 'c3']);
  assert.ok(kinds.indexOf('c0') > kinds.findLastIndex(k => /^t\d/.test(k)));
  const c = g.find(a => a.id.endsWith(':c1'));
  assert.equal(c.q.stem, 'The floor is wet.');
  assert.equal(c.ctx.target, 'is');
  assert.equal(c.q.options[0], 'o sujeito é um só');
  assert.equal(new Set(c.q.options).size, c.q.options.length);
  assert.equal(c.q.hint, 'Quem é o sujeito?');
  assert.equal(c.mem, 'g001:c1');
  const why = g.find(a => a.id.endsWith(':why'));
  assert.deepEqual([why.kind, why.prompt, why.model, why.answerLang, why.reason], ['open', 'Por que "are" com "you"?', 'Porque nasceu plural.', 'pt', true]);
  assert.equal(new Set(g.map(a => a.id)).size, g.length);
});

test('the activities that already existed keep their ids when the root arrives', () => {
  const before = buildStep(u1, 'grammar', env).map(a => a.id), now = buildStep(rooted, 'grammar', env).map(a => a.id);
  assert.deepEqual(now.filter(id => before.includes(id)), before);
});

test('an idea says which part of the book it comes from', () => {
  const g = buildStep(rooted, 'grammar', env);
  assert.deepEqual(g.find(a => a.id.endsWith(':t0.0')).ctx.idea.from, ['ess 1A', 'bas 1A']);
  assert.deepEqual(g.find(a => a.id.endsWith(':t1.0')).ctx.idea.from, ['ess 1B']);
});

test('a reason comes back in a review', () => {
  const a = fromItem(rooted, 'c1', 2);
  assert.equal(a.q.options[0], 'o sujeito é um só');
  assert.equal(a.mem, 'g001:c1');
  assert.equal(fromItem(rooted, 'c2'), null);
  assert.equal(fromItem(u1, 'c0'), null);
});

test('book exercises keep the original order and numbering, in small blocks', () => {
  const b = buildStep(u1, 'book', env);
  assert.deepEqual(b.map(a => [a.ctx.n, a.ctx.from, a.ctx.to]), [['1.1', 1, 6], ['1.2', 1, 5], ['1.2', 6, 9]]);
  assert.ok(b.every(a => a.origin === 'livro'));
  assert.deepEqual(b[0].ctx.pages, [9, 10]);
});

const azar = {
  name: 'Azar', pages: 567, offset: 14, shift: [{ from: 452, offset: 451, prefix: 'A' }], chapters: 20, units: {}, ex: [
    { c: 2, n: 1, items: 4, crop: [[27, 0.4, 0.9]], key: [[484, 0, 0.1, 1, 0.2]] },
    { c: 2, n: 2, items: 11, crop: [[28, 0.5, 0.95], [29, 0.05, 0.6]], key: [], at: [[28, 0.6], [28, 0.65], [28, 0.7], [28, 0.75], [28, 0.8], [28, 0.85], [29, 0.06], [29, 0.1], [29, 0.2], [29, 0.3], [29, 0.4]] },
    { c: 2, n: 3, items: 0, chart: 29, crop: [[30, 0.1, 0.5]], key: [] },
    { c: 2, n: 4, items: 3, crop: [[30, 0.5, 0.9]], key: [] },
    { c: 3, n: 1, items: 3, crop: [[40, 0.5, 0.9]], key: [] },
    { c: 21, n: 18, items: 5, crop: [[470, 0.5, 0.9]], key: [] },
  ],
};
const chapter = (ref, extra = {}) => buildStep({ ...u1, refs: [{ book: 'azar', chapter: 2, pages: [12, 20], ...ref }] }, 'book', { ...env, books: { azar: { ...azar, ...extra } } });

test('a book by chapters gives the exercises of its range, in the order of the book', () => {
  const b = chapter({ ex: [1, 3] });
  assert.deepEqual(b.map(a => [a.label, a.ctx.from, a.ctx.to]), [['Exercício 1 do capítulo 2', 1, 4], ['Exercício 2 do capítulo 2', 1, 5], ['Exercício 2 do capítulo 2', 6, 11], ['Exercício 3 do capítulo 2', 0, 0]]);
  assert.ok(b.every(a => a.origin === 'livro' && a.ctx.pages[0] === 26 && a.ctx.pages.at(-1) === 34));
});

test('a long exercise shows its directions and only the items of the block', () => {
  const [, first, second] = chapter({ ex: [1, 3] });
  assert.deepEqual(first.ctx.pieces, [[28, 0, 0.5, 1, 0.845]]);
  assert.deepEqual(second.ctx.pieces, [[28, 0, 0.5, 1, 0.595], [28, 0, 0.845, 1, 0.95], [29, 0, 0.05, 1, 0.6]]);
});

test('an exercise whose second part counts from 1 again keeps its two parts apart', () => {
  const part = (name, items, y0, y1) => ({ c: 2, n: 1, part: name, items, crop: [[27, y0, y1]], key: [[484, 0, 0.1, 1, 0.2]] });
  const b = chapter({ ex: [1, 1] }, { ex: [part('I', 7, 0.4, 0.6), part('II', 3, 0.6, 0.9)] });
  assert.deepEqual(b.map(a => [a.label, a.ctx.no, a.ctx.from, a.ctx.to]), [['Exercício 1, parte I, do capítulo 2', '1, part I', 1, 5], ['Exercício 1, parte I, do capítulo 2', '1, part I', 6, 7], ['Exercício 1, parte II, do capítulo 2', '1, part II', 1, 3]]);
  assert.equal(new Set(b.map(a => a.id)).size, 3);
  assert.notEqual(b[1].ctx.n, b[2].ctx.n, 'the key comes at the end of each part');
  assert.equal(b[2].ctx.at, 'capítulo 2, exercício 1');
});

test('an exercise says where its explanation and its key are', () => {
  const b = chapter({ ex: [1, 3] });
  assert.deepEqual([b[0].ctx.n, b[0].ctx.no, b[0].ctx.at, b[0].ctx.read], ['1 do capítulo 2', '1', 'capítulo 2, exercício 1', 26]);
  assert.equal(b[3].ctx.read, 29);
  const [x] = chapter({ chapter: 21, pages: ['A18', 'A20'], ex: [18, 20] });
  assert.deepEqual([x.label, x.ctx.at, x.ctx.pages.at(-1)], ['Exercício 18 do apêndice', 'apêndice, exercício 18', 471]);
  const [first] = buildStep(u1, 'book', env);
  assert.deepEqual([first.ctx.n, first.ctx.no, first.ctx.at, first.ctx.read], ['1.1', '1.1', 'unidade 1, exercício 1.1', 9]);
});

test('without an exercise range a chapter is only a reading', () => {
  const [a] = chapter({});
  assert.equal(a.ctx.pieces, undefined);
  assert.deepEqual(a.ctx.pages.slice(0, 2), [26, 27]);
});

const more = {
  ...books.ess,
  appendix: [{ name: 'Apêndice 2, verbos irregulares', pages: [238, 239], after: [1, 9] }, { name: 'Apêndice 7', pages: [245, 245], after: [9] }],
  extra: [{ n: 1, after: 1, items: 8, crop: [[246, 0.5, 0.9]], key: [[291, 0, 0.1, 0.3, 0.2]] }, { n: 2, after: 2, items: 8, crop: [[247, 0.1, 0.3]], key: [] }],
};

test('appendices and additional exercises come in the unit that completes them', () => {
  const b = buildStep(u1, 'book', { ...env, books: { ess: more } });
  assert.deepEqual(b.slice(3).map(a => [a.label, a.ctx.from, a.ctx.to]), [['Apêndice 2, verbos irregulares', undefined, undefined], ['Exercício adicional 1', 1, 5], ['Exercício adicional 1', 6, 8]]);
  assert.deepEqual(b[3].ctx.pages, [238, 239]);
  assert.equal(b[4].ctx.at, 'exercícios adicionais, exercício 1');
  assert.equal(b[3].ctx.look, true);
  assert.equal(new Set(b.map(a => a.id)).size, b.length);
});

test('a unit without a mapped book says so instead of pretending', () => {
  const [a] = buildStep({ ...u1, refs: [] }, 'book', env);
  assert.equal(a.kind, 'info');
  assert.equal(a.origin, 'aspen');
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

test('a gap in a sentence comes with what the sentence means', () => {
  const a = fromItem(u1, 's3', 1);
  assert.equal(a.q.k, 'gap');
  assert.equal(a.ctx.pt, u1.say[3].pt);
  assert.equal(a.q.hint, undefined, 'the first hint is the letters of what is missing');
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
  assert.deepEqual(acts.map(a => a.mem), [undefined, 'g002:s1', 'g001:w:line'], 'a mistake keeps its own count, apart from the memory');
  assert.equal(acts[0].settle, 'age');
  assert.deepEqual(acts[0].q.answers, ["I'm 22.", "I'm twenty-two."]);
});

test('a mistake made in a sentence of the course accepts, in the review, whatever the course accepts for it', () => {
  const u = { ...u1, say: [{ target: '{I am|I feel} tired.', en: 'I am tired.', pt: 'Estou cansado.', alt: ['I need some rest.'] }] };
  const again = tag => reviewItems({ errors: [{ tag, unit: 'g001', mine: 'I have tired.', fix: 'I am tired.', why: 'x' }], review: [], units: { g001: u } })[0].q.answers;
  assert.deepEqual(again('g001:s0'), ['I am tired.', 'I feel tired.', 'I need some rest.']);
  assert.deepEqual(again('g001:x0'), ['I am tired.', ...u.watch[0].right]);
  for (const tag of ['cansaço', 'g001:s9', 'g999:s0', 'g001:w:line']) assert.deepEqual(again(tag), ['I am tired.']);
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

test('the voice reads the finished sentence, without the clue in parentheses', () => {
  const said = units.flatMap(u => all(u)).flatMap(([, list]) => list).filter(a => a.kind === 'question' && a.say);
  assert.ok(said.some(a => /\(/.test(a.q.stem.join?.('') ?? a.q.stem)), 'some of these questions have a clue');
  assert.deepEqual(said.filter(a => /[()]/.test(a.say)).map(a => a.say).slice(0, 5), []);
  assert.equal(unclued('When {did} you last {see} him? (see)'), 'When {did} you last {see} him?');
  assert.equal(unclued('Come with {me} (I).'), 'Come with {me}.');
  assert.equal(unclued('(You decide as you speak.) "Oh, I forgot!"'), '"Oh, I forgot!"');
  assert.deepEqual(cluesIn(' (wait / not) for me.'), [' ', ['wait / not'], ' for me.']);
  assert.deepEqual(cluesIn('No clue.'), ['No clue.']);
  assert.deepEqual([tongueOf('na verdade', 'pt'), tongueOf('do / make', 'pt'), tongueOf('wait / not')], ['pt-BR', null, null], 'a choice between English words is in English in every list');
});

test('a choice with two blanks fills both, and a blank that takes no word stays empty', () => {
  assert.equal(filled("There's __ cow in __ elevator. Yes, ours.", 'a, the'), "There's a cow in the elevator. Yes, ours.");
  assert.equal(filled("I heard it on __ radio, but I didn't see it on __ TV.", 'the, -'), "I heard it on the radio, but I didn't see it on TV.");
  assert.equal(filled('__ cows are patient, but __ patience has limits.', '-, -'), 'Cows are patient, but patience has limits.');
  assert.equal(filled('What did you have for __ breakfast?', '-'), 'What did you have for breakfast?');
  assert.equal(filled('"__," he said.', 'Of course, sir'), '"Of course, sir," he said.', 'with one blank the comma belongs to the answer');
  assert.deepEqual(partsOf('the, -', 2), ['the', '']);
  assert.deepEqual(['-', 'the, -', 'a well-known man'].map(shownOption), ['(nada)', 'the, (nada)', 'a well-known man']);
});

test('the English that the build marks only goes to places that draw it', () => {
  const DRAWN = ['info.label', 'info.sound.name', 'info.sound.mouth', 'info.sound.trap', 'open.prompt', 'open.model',
    'question.label', 'question.ctx.idea.pt', 'question.after.word.more', 'question.q.instr', 'question.q.hint', 'question.q.why', 'question.q.options'];
  const mark = setApart(s => `*${s}*`), seen = new Set();
  const see = (v, at, a) => {
    if (Array.isArray(v)) v.forEach(x => see(x, at, a));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) see(x, `${at}.${k}`, a);
    else if (typeof v === 'string' && v.includes('*')) {
      seen.add(at);
      assert.ok(DRAWN.includes(at), `${a.id}: ${at} has "${v}"`);
      if (at.endsWith('.options')) assert.equal(a.q.optLang, 'pt', a.id);
      if (at.startsWith('open.')) assert.ok(a.reason, a.id);
    }
  };
  const marked = { ...env, sounds: Object.fromEntries(Object.entries(sounds).map(([k, x]) => [k, mark.sound(x)])), units: Object.fromEntries(units.map(u => [u.id, mark.unit(u)])) };
  for (const u of Object.values(marked.units)) for (const { key } of STEPS) for (const a of buildStep(u, key, marked)) see(a, a.kind, a);
  assert.deepEqual([...seen].sort(), [...DRAWN].sort());
});

test('what a gap accepts is accepted in the whole sentence too', () => {
  const u = { ...u1, say: u1.say.map(s => ({ ...s, target: '{Somebody|A man} {has eaten|~ate} my lunch.', en: 'Somebody has eaten my lunch.', pt: 'Alguém comeu o meu almoço.', alt: ['My lunch {was|has been} eaten.'] })) };
  const t = buildStep(u, 'translation', env).filter(a => a.kind === 'question');
  assert.ok(t.length >= 4);
  for (const a of t) {
    assert.deepEqual(a.q.answers, ['Somebody has eaten my lunch.', 'Somebody ate my lunch.', 'A man has eaten my lunch.', 'A man ate my lunch.', 'My lunch was eaten.', 'My lunch has been eaten.']);
    assert.equal(a.q.lang, 'pt', 'the question says that it is a translation');
  }
});
