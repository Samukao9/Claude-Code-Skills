import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { marker, parseTongues } from '../tools/tongue.mjs';
import { unmarked } from '../app/js/core/markup.js';
import { VERBS, WHO, HELPERS, helpersFor, helpersOnPage, sentence, written, spoken, answering, benchDrill, helpersOf } from '../app/js/core/helpers.js';
import { checkAnswer } from '../app/js/core/check.js';

const make = (helper, form = '+', who = 'She', verb = 'work') => sentence({ helper, form, who, verb });
const text = (...x) => written(make(...x).en);
const pt = (...x) => make(...x).pt.map(p => [].concat(p)[0]).join('');

test('the -s of works goes to does, and the mark of the past goes to did: the verb is left bare', () => {
  assert.deepEqual(make('present').en, [{ k: 'who', t: 'She' }, { k: 'verb', t: 'work', end: 's' }, { k: 'rest', t: 'here' }, { k: 'stop', t: '.' }]);
  assert.deepEqual(make('present', '-').en, [{ k: 'who', t: 'She' }, { k: 'aux', t: 'doe', end: 's' }, { k: 'not', t: 'not' }, { k: 'verb', t: 'work' }, { k: 'rest', t: 'here' }, { k: 'stop', t: '.' }]);
  assert.equal(text('present', '?'), 'Does she work here?');
  assert.equal(text('past'), 'She worked here.');
  assert.equal(text('past', '-'), 'She did not work here.');
  assert.deepEqual(make('past', '?').en[0], { k: 'aux', t: 'Di', end: 'd' });
  assert.equal(text('past', '+', 'She', 'eat'), 'She ate here.');
  assert.equal(text('past', '?', 'She', 'eat'), 'Did she eat here?');
  assert.equal(text('present', '-', 'I'), 'I do not work here.');
  assert.equal(text('present', '+', 'I'), 'I work here.');
});

test('a helper that is already there does everything by itself', () => {
  for (const [helper, yes, no, ask] of [
    ['now', 'She is working here.', 'She is not working here.', 'Is she working here?'],
    ['then', 'She was working here.', 'She was not working here.', 'Was she working here?'],
    ['have', 'She has worked here.', 'She has not worked here.', 'Has she worked here?'],
    ['had', 'She had worked here.', 'She had not worked here.', 'Had she worked here?'],
    ['will', 'She will work here.', 'She will not work here.', 'Will she work here?'],
    ['would', 'She would work here.', 'She would not work here.', 'Would she work here?'],
    ['can', 'She can work here.', 'She cannot work here.', 'Can she work here?'],
    ['could', 'She could work here.', 'She could not work here.', 'Could she work here?'],
    ['may', 'She may work here.', 'She may not work here.', 'May she work here?'],
    ['might', 'She might work here.', 'She might not work here.', 'Might she work here?'],
    ['must', 'She must work here.', 'She must not work here.', 'Must she work here?'],
    ['should', 'She should work here.', 'She should not work here.', 'Should she work here?'],
    ['going', 'She is going to work here.', 'She is not going to work here.', 'Is she going to work here?'],
    ['have-to', 'She has to work here.', 'She does not have to work here.', 'Does she have to work here?'],
    ['used-to', 'She used to work here.', 'She did not use to work here.', 'Did she use to work here?'],
  ]) assert.deepEqual([text(helper), text(helper, '-'), text(helper, '?')], [yes, no, ask]);
  assert.equal(text('now', '+', 'I'), 'I am working here.');
  assert.equal(text('then', '?', 'They'), 'Were they working here?');
  assert.equal(text('have', '+', 'We', 'eat'), 'We have eaten here.');
  assert.equal(text('now', '+', 'They', 'eat'), 'They are eating here.');
});

test('be calls nobody: it asks and denies by itself, and has no progressive here', () => {
  assert.equal(text('present', '+', 'She', 'be'), 'She is here.');
  assert.equal(text('present', '-', 'I', 'be'), 'I am not here.');
  assert.equal(text('past', '?', 'They', 'be'), 'Were they here?');
  assert.equal(text('will', '+', 'She', 'be'), 'She will be here.');
  assert.equal(text('have', '?', 'She', 'be'), 'Has she been here?');
  assert.equal(text('have-to', '-', 'She', 'be'), 'She does not have to be here.');
  assert.equal(make('now', '+', 'She', 'be'), null);
  assert.equal(make('then', '+', 'She', 'be'), null);
});

test('the answer is the helper alone, and the one who answers is the one who was asked', () => {
  const short = (...x) => { const { ask, yes, no } = make(...x); return [ask, yes, no]; };
  assert.deepEqual(short('present', 'a'), ['Does she work here?', 'Yes, she does.', "No, she doesn't."]);
  assert.deepEqual(short('present', 'a', 'I'), ['Do you work here?', 'Yes, I do.', "No, I don't."]);
  assert.deepEqual(short('present', 'a', 'You'), ['Do I work here?', 'Yes, you do.', "No, you don't."]);
  assert.deepEqual(short('now', 'a', 'I'), ['Are you working here?', 'Yes, I am.', "No, I'm not."]);
  assert.deepEqual(short('will', 'a', 'We'), ['Will you work here?', 'Yes, we will.', "No, we won't."]);
  assert.deepEqual(short('have-to', 'a'), ['Does she have to work here?', 'Yes, she does.', "No, she doesn't."]);
  assert.deepEqual(short('used-to', 'a'), ['Did she use to work here?', 'Yes, she did.', "No, she didn't."]);
  assert.deepEqual(short('might', 'a'), ['Is she going to work here?', 'She might.', 'She might not.'], 'nobody asks with might: it answers');
  assert.deepEqual(short('may', 'a', 'I', 'be'), ['Are you going to be here?', 'I may be.', 'I may not be.']);
  assert.deepEqual(short('must', 'a'), ['Does she work here?', 'She must.', 'She must not.'], 'a conclusion about somebody else');
  assert.deepEqual(short('must', 'a', 'I'), ['Do you have to work here?', 'Yes, I must.', "No, I don't have to."], 'about oneself it is a duty, and the way out of a duty is have to');
});

test('in a short answer the helper stands out, joined or not', () => {
  const lit = (...x) => { const { yes, no } = make(...x); return [answering(yes), answering(no)]; };
  assert.deepEqual(lit('present', 'a'), ['Yes, she {does}.', "No, she {doesn't}."]);
  assert.deepEqual(lit('now', 'a', 'I'), ['Yes, I {am}.', "No, I{'m not}."]);
  assert.deepEqual(lit('will', 'a'), ['Yes, she {will}.', "No, she {won't}."]);
  assert.deepEqual(lit('can', 'a'), ['Yes, she {can}.', "No, she {can't}."]);
  assert.deepEqual(lit('may', 'a', 'I', 'be'), ['I {may} be.', 'I {may not} be.']);
  assert.deepEqual(lit('must', 'a', 'I'), ['Yes, I {must}.', "No, I {don't} have to."]);
  for (const verb of Object.keys(VERBS)) for (const who of WHO) for (const { key } of helpersFor(verb)) for (const x of lit(key, 'a', who, verb)) assert.match(x, /^[^{}]*\{[^{}]+\}[^{}]*$/, x);
});

test('each page has its own chairs, and the ones that would be alone bring the one they are compared with', () => {
  const on = (page, verb = 'work') => helpersOnPage(page, verb).map(x => x.name);
  assert.deepEqual(on('do'), ['do, does', 'did']);
  assert.deepEqual(on('be'), ['am, is, are', 'was, were']);
  assert.deepEqual(on('be', 'be'), ['am, is, are', 'was, were']);
  assert.deepEqual(on('to'), ['going to', 'used to']);
  assert.deepEqual(on('will'), ['will', 'would']);
  assert.deepEqual(on('could'), ['could', 'can']);
  assert.deepEqual(on('must'), ['must', 'have to']);
  assert.deepEqual(on('should'), ['should', 'must', 'have to']);
  for (const { page } of HELPERS) assert.ok(on(page).length > 1, page);
});

test('to insist, the voice falls on the helper, and do comes in just for that', () => {
  assert.equal(text('present', '!'), 'She does work here!');
  assert.equal(text('past', '!'), 'She did work here!');
  assert.equal(text('will', '!'), 'She will work here!');
  assert.equal(text('have-to', '!'), 'She does have to work here!');
  assert.equal(text('used-to', '!'), 'She did use to work here!');
  assert.equal(text('present', '!', 'She', 'be'), 'She is here!');
  assert.deepEqual(make('will', '!').en.find(p => p.k === 'aux'), { k: 'aux', t: 'will', strong: true });
});

test('what people really say: joined where English joins, and whole where it does not', () => {
  const said = (...x) => spoken(make(...x));
  assert.equal(said('present', '-'), "She doesn't work here.");
  assert.equal(said('now', '-', 'I'), "I'm not working here.");
  assert.equal(said('will'), "She'll work here.");
  assert.equal(said('will', '-'), "She won't work here.");
  assert.equal(said('have'), "She's worked here.");
  assert.equal(said('would', '+', 'I'), "I'd work here.");
  assert.equal(said('going', '+', 'They'), "They're going to work here.");
  assert.equal(said('can', '-'), "She can't work here.");
  assert.equal(said('should', '-'), "She shouldn't work here.");
  assert.equal(said('past', '-', 'She', 'be'), "She wasn't here.");
  for (const whole of [['may', '-'], ['might', '-'], ['must', '-'], ['present'], ['have-to'], ['used-to'], ['will', '!'], ['now', '?']]) assert.equal(said(...whole), null, whole.join(' '));
});

test('the Portuguese shows where our language keeps the same information', () => {
  assert.deepEqual(make('would', '+', 'We').pt, ['Nós trabalh', ['aríamos'], ' aqui.']);
  assert.equal(pt('present'), 'Ela trabalha aqui.');
  assert.equal(pt('present', '-'), 'Ela não trabalha aqui.');
  assert.equal(pt('past', '?', 'They'), 'Eles trabalharam aqui?');
  assert.equal(pt('now'), 'Ela está trabalhando aqui.');
  assert.equal(pt('have', '-'), 'Ela ainda não trabalhou aqui.');
  assert.equal(pt('had', '+', 'We', 'eat'), 'Nós já tínhamos comido aqui.');
  assert.equal(pt('will', '+', 'I'), 'Eu vou trabalhar aqui.');
  assert.equal(pt('may'), 'Talvez ela trabalhe aqui.');
  assert.equal(pt('might', '-', 'I', 'eat'), 'Pode ser que eu não coma aqui.');
  assert.equal(pt('must', '+', 'She', 'be'), 'Ela deve estar aqui.');
  assert.equal(pt('have-to', '-'), 'Ela não precisa trabalhar aqui.');
  assert.equal(pt('used-to', '+', 'We'), 'Nós trabalhávamos aqui.');
  assert.equal(pt('used-to', '+', 'She', 'be'), 'Ela costumava estar aqui.');
  assert.equal(pt('present', '!'), 'Ela trabalha aqui, sim!');
  assert.deepEqual(['yesPt', 'noPt'].map(k => make('present', 'a')[k]), ['Trabalha.', 'Não.']);
});

test('every sentence of the bench is whole, and every one says what happened', () => {
  let n = 0;
  for (const verb of Object.keys(VERBS)) for (const who of WHO) for (const { key } of HELPERS) for (const form of ['+', '-', '?', 'a', '!']) {
    const s = sentence({ helper: key, form, who, verb });
    if (!s) { assert.ok(verb === 'be' && ['now', 'then'].includes(key)); continue; }
    n++;
    const said = form === 'a' ? `${s.ask} ${s.yes} ${s.no} ${s.askPt} ${s.yesPt} ${s.noPt}` : `${s.en.map(p => p.t + (p.end ?? '')).join(' ')} ${s.pt.flat().join('')}`;
    assert.doesNotMatch(said, /undefined|null|NaN| {2}|\[object/, `${key} ${form} ${who} ${verb}`);
    assert.ok(s.note.length > 20 && /[.?!]\*?$/.test(s.note), `${key} ${form} ${who} ${verb}: ${s.note}`);
    if (form !== 'a') assert.ok(s.pt.some(Array.isArray), 'something stands out in the Portuguese');
    // Only one piece of a sentence carries the person and the time.
    if (form !== 'a') assert.ok(s.en.filter(p => p.end && p.end !== 'ing').length <= 1, said);
  }
  assert.equal(n, (15 + 17 * 2) * 5 * 5);
});

test('the English inside what the bench explains is marked, as the build marks it in the course', () => {
  const said = new Set(), english = new Set(['cannot', 'use', 'think']);
  for (const verb of Object.keys(VERBS)) for (const who of WHO) for (const { key } of HELPERS) for (const form of ['+', '-', '?', 'a', '!']) {
    const s = sentence({ helper: key, form, who, verb });
    if (!s) continue;
    said.add(s.note);
    for (const line of s.en ? [written(s.en), ...(spoken(s) ? [spoken(s)] : [])] : [s.ask, s.yes, s.no]) for (const w of line.toLowerCase().match(/[a-z']+/g)) english.add(w);
  }
  for (const { q, label } of Array.from({ length: 40 }, (_, r) => benchDrill({}, r)).flat()) said.add(q.hint).add(label);
  const { errors, ...lists } = parseTongues(fs.readFileSync(new URL('../content/tongues.txt', import.meta.url), 'utf8')), mark = marker({ isEnglish: w => english.has(w), ...lists });
  assert.ok(said.size > 200);
  // "Use" is Portuguese too, so in "use to" only a hand can tell. What stands in quotes here is Portuguese: "come", "deve".
  for (const s of said) {
    const bare = s.replace(/"[^"]*"/g, '""').replace('*d*: *use to*', '*d*: use *to*');
    assert.equal(bare, mark(unmarked(bare)));
  }
});

test('practice made from the bench: it goes both ways, and every natural answer counts', () => {
  const all = Array.from({ length: 40 }, (_, r) => benchDrill({}, r)).flat(), of = instr => all.filter(a => a.q.instr === instr);
  assert.ok(all.every(a => a.kind === 'question' && a.q.k === 'full' && a.q.answers.length && a.unit === 'guia' && a.mem && a.say));
  for (const instr of ['Diga em inglês', 'Passe para a negativa', 'Faça a pergunta']) assert.ok(of(instr).length > 40, instr);
  assert.ok(of('Diga em inglês').every(a => a.q.lang === 'pt'));
  assert.ok(all.every(a => !a.q.answers.includes(a.q.stem)));
  for (const a of all) assert.notEqual(checkAnswer(a.q.stem, a.q.answers).verdict, 'right', a.q.stem);
  const right = (stem, tries) => { const found = of('Diga em inglês').find(a => a.q.stem === stem); assert.ok(found, stem); for (const t of tries) assert.equal(checkAnswer(t, found.q.answers).verdict, 'right', t); };
  const seen = of('Diga em inglês').map(a => a.q.stem), some = re => seen.find(s => re.test(s));
  const vai = some(/^El[ae]s? v(ai|ão) /), ja = some(/^Ela já trabalhou|^Ela já comeu/);
  if (vai) right(vai, [vai].map(s => { const who = /^Eles/.test(s) ? 'They' : 'She', v = /comer/.test(s) ? 'eat' : /estar/.test(s) ? 'be' : 'work'; return [`${who} will ${v} here.`, `${who === 'They' ? "They're" : "She's"} going to ${v} here.`]; }).flat());
  if (ja) right(ja, /comeu/.test(ja) ? ['She has eaten here.', "She's already eaten here."] : ['She has worked here.', "She's already worked here."]);
  assert.ok(vai || ja, 'the sample has one of the two');
  const pode = some(/^Ela pode trabalhar aqui\.$|^Eu posso comer aqui\.$/);
  if (pode) right(pode, /^Ela/.test(pode) ? ['She can work here.', 'She may work here.', "She's allowed to work here."] : ['I can eat here.', 'I may eat here.', "I'm allowed to eat here."]);
  assert.equal(new Set(benchDrill({}, 3).map(a => a.id)).size, benchDrill({}, 3).length);
});

test('when the Portuguese of the bench can be read in two ways, or English has more than one, all of them count', () => {
  const asked = new Map();
  for (let r = 0; r < 1500; r++) for (const a of benchDrill({}, r, 15)) if (a.q.lang === 'pt') asked.set(`${a.label.replace('Diga em inglês', '').replace(', ', '')}|${a.q.stem}`, a.q);
  const verdict = (name, typed) => { const q = asked.get(name); assert.ok(q, name); return checkAnswer(typed, q.answers, { from: q.stem }).verdict; };
  // "Trabalhamos" and "comemos" are the present and the past. Where the request does not name one, both are right.
  assert.equal(verdict('|Nós trabalhamos aqui.', 'We work here.'), 'right');
  assert.equal(verdict('|Nós trabalhamos aqui.', 'We worked here.'), 'right');
  assert.equal(verdict('|Nós comemos aqui?', 'Did we eat here?'), 'right');
  assert.equal(verdict('no passado simples|Nós comemos aqui.', 'We eat here.'), 'wrong');
  assert.equal(verdict('no passado simples|Nós comemos aqui.', 'We ate here.'), 'right');
  assert.equal(verdict('|Eles podem trabalhar aqui?', 'Are they allowed to work here?'), 'right');
  assert.equal(verdict('|Eles podem trabalhar aqui?', 'May they work here?'), 'right');
  assert.equal(verdict('|Eu posso comer aqui?', 'Am I able to eat here?'), 'right');
  assert.equal(verdict('|Você pode comer aqui?', 'May you eat here?'), 'wrong', 'nobody asks the other person for their own permission');
  assert.equal(verdict('com *had*|Ela ainda não tinha trabalhado aqui.', "She still hadn't worked here."), 'right');
  assert.equal(verdict('com *have*|Eles ainda não comeram aqui.', "They haven't eaten here so far."), 'right');
});

test('the practice of a page stays with the helpers of that page, and be is practised with the verb be too', () => {
  const of = page => Array.from({ length: 30 }, (_, r) => benchDrill({}, r, 8, page)).flat();
  for (const a of of('be')) for (const s of a.q.answers) assert.match(s, /\b(am|is|are|was|were)\b/i);
  assert.ok(of('be').some(a => a.q.answers.includes('She is not here.')) && of('be').some(a => a.q.answers.includes('Is she working here?')));
  for (const a of of('do')) for (const s of a.q.answers) assert.doesNotMatch(s, /\b(am|is|are|was|were|be)\b/i);
  assert.ok(of('must').every(a => /^bench:(must|have-to)$/.test(a.mem)));
  assert.equal(benchDrill({}, 4, 8, 'do').length, 6, 'two helpers and three ways to ask');
  assert.equal(new Set(benchDrill({}, 4, 8, 'be').map(a => a.id)).size, 8);
});

test('a unit knows which helpers it uses', () => {
  const words = [{ key: 'be', units: ['g001', 'b001'] }, { key: 'to', units: ['b001'] }];
  assert.deepEqual(helpersOf(words, 'b001').map(w => w.key), ['be', 'to']);
  assert.deepEqual(helpersOf(words, 'k009'), []);
});
