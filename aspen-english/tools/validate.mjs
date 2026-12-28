// Content rules. Every message names the unit and the place, so a writer can fix it without reading code.
import { pageOf, printed } from '../app/js/core/books.js';
import { checkAnswer, tokens } from '../app/js/core/check.js';
import { bare, gapsIn, spread } from '../app/js/core/markup.js';

const LEVELS = new Set(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
const POS = new Set(['noun', 'verb', 'adjective', 'adverb', 'preposition', 'phrase', 'phrasal verb', 'idiom', 'conjunction', 'pronoun']);
const BRITISH = /\b(colou?rs?|favou?rites?|neighbou?rs?|centre|theatre|travell(?:ing|ed|er)|cancelled|(?<!Earl )grey|(?:organ|real|apolog|recogn|critic|emphas|special|priorit)is(?:e|es|ed|er|ers|ing|ation|ations)|cheque|tyres?|mum|behaviou?r|labour|honour|jewellery|metres?|litres?|programme|whilst|flat ?mate)\b/i;
const BRITISH_ONLY = w => /our|re\b|ll|grey|is|que|yr|mum|mme|whilst|flat/i.test(w) && !/^(color|colors|favorite|favorites|neighbor|neighbors|behavior)$/i.test(w);
const FANCY = /[\u2013\u2014\u201C\u201D\u2018\u2019]/;
const COUNT = '(?:an?|one|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|thirty|forty|fifty|sixty|ninety|\\d+)';
/** A request that times the learner: "Give a two-minute speech", "You have ten minutes to...", "Tell it in five minutes". Nothing in the course runs against a clock. */
const CLOCK = new RegExp(`\\b(?:you have|you've got|you only have)(?: only| just| exactly)? ${COUNT}[ -](?:seconds?|minutes?)\\b|\\b(?:talk|speak|write|answer|tell|explain|describe|say|give|present)\\b[^.?!;:]*\\b(?:for|in|under|within) ${COUNT} (?:seconds?|minutes?)\\b|\\b${COUNT}-(?:second|minute) (?:speech|talk|story|answer|summary|pitch)\\b`, 'i');
const LEAST = { teach: 3, watch: 2, say: 6, words: 5, think: 2 };

/** Every English string of a unit, with a name for its place. The US/UK note may show British spelling on purpose. */
function* english(u) {
  yield ['title', u.title];
  yield ['goal', u.goal];
  yield ['scene', u.scene];
  for (const [i, t] of u.teach.entries()) {
    yield [`teach ${i + 1}`, t.en];
    for (const q of t.qs) yield* questionText(`teach ${i + 1}`, q);
  }
  for (const r of u.form) for (const c of r) yield ['form', bare(c)];
  for (const [i, x] of (u.why?.uses ?? []).entries()) for (const s of [x.ex, x.more]) if (s) yield [`why use ${i + 1}`, bare(s)];
  for (const [i, x] of u.watch.entries()) for (const s of x.right) yield [`watch ${i + 1}`, s];
  for (const [i, s] of u.say.entries()) for (const t of [s.en, ...(s.alt ?? []).flatMap(spread)]) yield [`say ${i + 1}`, t];
  for (const w of u.words) for (const s of [w.w, w.def, bare(w.ex)]) yield [`words ${w.w}`, s];
  for (const [, line] of u.talk?.lines ?? []) yield ['talk', line];
  for (const q of u.talk?.qs ?? []) yield* questionText('talk', q);
  for (const p of [u.talk?.title, u.read?.title, ...(u.read?.text ?? [])]) if (p) yield ['read', p];
  for (const q of u.read?.qs ?? []) yield* questionText('read', q);
  for (const s of [...(u.sound?.words ?? []), u.sound?.line]) if (s) yield ['sound', s];
  for (const s of [u.role?.you, u.role?.they, u.role?.goal, u.role?.twist, ...(u.role?.lines ?? [])]) if (s) yield ['role', s];
  if (u.write) yield ['write', u.write.prompt];
  for (const [i, s] of u.think.entries()) yield [`think ${i + 1}`, s];
  for (const q of u.test?.qs ?? []) yield* questionText('test', q);
  if (u.test?.open) yield ['test', u.test.open];
}

export function* questionText(where, q) {
  if (q.k === 'gap') yield [where, q.stem.map(p => (Array.isArray(p) ? p[0] : p)).join('')];
  else if (q.k === 'pick') { yield [where, q.stem]; for (const [i, o] of q.options.entries()) yield [where, o, i > 0]; } else {
    if (q.stem && q.lang !== 'pt') yield [where, q.stem];
    for (const a of q.answers) yield [where, a.replace(/^~/, '')];
  }
}

/** What the unit asks the learner to say or write in their own words. */
function* requests(u) {
  for (const s of [u.role?.you, u.role?.goal, u.role?.twist, ...(u.role?.lines ?? [])]) yield ['role', s];
  for (const s of [u.write?.prompt, ...(u.write?.checks ?? [])]) yield ['write', s];
  for (const [i, s] of u.think.entries()) yield [`think ${i + 1}`, s];
  yield ['test', u.test?.open];
}

/** Lowercase English words that need a pronunciation. */
export function collectWords(u) {
  const out = new Set();
  for (const [, s] of english(u)) for (const w of tokens(s)) if (!/\d/.test(w)) out.add(w.toLowerCase());
  return out;
}

/** The punctuation of a keyboard, in the two languages. */
export const markProblem = (s = '') => (FANCY.test(s) ? `use plain quotes and no dashes: "${s.slice(0, 50)}"` : '');
/** In American English the period and the comma go inside the quotation marks, and no sentence ends with two periods. */
const stopProblem = (s = '') => (/"[.,](?!\.)/.test(s) ? `the period and the comma go inside the quotation marks: "${s.slice(0, 80)}"` : /(?<!\.)\.\.(?!\.)/.test(s) ? `two periods: "${s.slice(0, 80)}"` : '');
/** What is wrong with an English text the learner will read, or ''. The course is in American English. `wrong` is for an option that is not the answer: it may have its periods in the wrong place. */
export function textProblem(s = '', wrong = false) {
  const british = BRITISH.exec(s)?.[0];
  return british && BRITISH_ONLY(british) ? `British spelling "${british}"` : markProblem(s) || (wrong ? '' : stopProblem(s));
}

/** Words that an answer shares with the text right beside its gap: "have to be" before " be to drive". */
function echoes(answer, before, after) {
  const first = /^[\w']+/.exec(answer)?.[0].toLowerCase(), last = /[\w']+$/.exec(answer)?.[0].toLowerCase();
  const left = typeof before === 'string' && /([\w']+) $/.exec(before)?.[1].toLowerCase();
  const right = typeof after === 'string' && /^ ([\w']+)/.exec(after)?.[1].toLowerCase();
  return [first === left && left, last === right && right].filter(w => w && w !== 'had' && w !== 'that');
}

/** Every whole sentence that a unit accepts as an answer. */
function* answers(u) {
  const asked = [...u.teach.flatMap((t, i) => t.qs.map(q => [`teach ${i + 1}`, q])), ...[['talk', u.talk?.qs], ['read', u.read?.qs], ['test', u.test?.qs]].flatMap(([name, qs]) => (qs ?? []).map(q => [name, q]))];
  // In "Ponha em ordem" the order is what is trained: another one that is right English has the mark, and it is never the first.
  for (const [where, q] of asked) for (const [i, s] of (q.answers ?? []).entries()) yield [where, q.k === 'order' && i ? s.replace(/^~/, '') : s];
  for (const [i, x] of u.watch.entries()) for (const s of x.right) yield [`watch ${i + 1}`, s];
  for (const [i, x] of u.say.entries()) for (const s of x.alt ?? []) yield [`say ${i + 1}`, s];
}

/** What is wrong with a question: two options alike, an answer that is already on the screen, a gap that repeats the word beside it. */
export function questionProblems(q) {
  const out = [];
  if (q.k === 'pick') {
    if (q.options.length < 2) out.push('a choice needs two options');
    if (new Set(q.options.map(o => o.toLowerCase())).size < q.options.length) out.push(`repeated option in "${q.stem}"`);
    const blanks = q.stem.split('__').length - 1;
    if (blanks > 1) q.options.filter(o => o.split(', ').length !== blanks).forEach(o => out.push(`"${o}" does not fill the ${blanks} blanks of "${q.stem}"`));
    if (blanks && q.options.some(o => /\bno (?:article|word|preposition)\b|\(nothing\)/i.test(o))) out.push(`write "-" for a blank that takes no word, in "${q.stem}"`);
  } else if (q.k === 'full' && q.lang !== 'pt' && checkAnswer(q.stem, q.answers).verdict === 'right') out.push(`answer is the same as the prompt: "${q.stem}"`);
  else if (q.k === 'order') {
    const sorted = s => tokens(s).map(w => w.toLowerCase()).sort().join(' ');
    if (sorted(q.pieces.join(' ')) !== sorted(q.answers[0])) out.push(`pieces do not build "${q.answers[0]}"`);
    const line = s => tokens(s).join(' ').toLowerCase();
    if (q.answers.some(a => line(a.replace(/^~/, '')) === line(q.pieces.join(' ')))) out.push(`the pieces are already in order: "${q.pieces.join(' / ')}"`);
    q.pieces.filter(p => /[.!?]$/.test(p)).forEach(p => out.push(`the mark at the end of the sentence is not in the pieces: "${p}"`));
  } else if (q.k === 'gap') {
    if (q.stem.some(p => Array.isArray(p) && p.some(a => !a))) out.push('empty gap');
    if (q.stem.some(p => p.includes('__'))) out.push('stray blank: use {answer} or __, not both');
    q.stem.forEach((p, i) => {
      if (!Array.isArray(p)) return;
      if (p[0][0] === '~') out.push(`a gap begins with "~": the first answer is the form in training, in "${p.join('|')}"`);
      const trained = p.filter(a => a[0] !== '~'), after = typeof q.stem[i + 1] === 'string' ? q.stem[i + 1] : '';
      if (trained.length) p.filter(a => a[0] === '~' && checkAnswer(a.slice(1), trained, { after }).verdict === 'right').forEach(a => out.push(`"${a}" is already accepted as the form in training`));
    });
    q.stem.forEach((p, i) => { if (Array.isArray(p)) for (const a of p.map(x => x.replace(/^~/, ''))) for (const w of echoes(a, q.stem[i - 1], q.stem[i + 1])) out.push(`the answer "${a}" repeats "${w}", which is already beside the gap`); });
  }
  return out;
}

/** A mistake has to be one, and the checker has to see it. */
export const watchProblem = x => (x.wrong.includes('|') ? `one mistake at a time: "${x.wrong}"` : checkAnswer(x.wrong, x.right).verdict === 'right' ? `the checker accepts "${x.wrong}"` : '');

export function validateUnit(u, { sounds }) {
  const out = [];
  const bad = (where, why) => out.push(`${u.id} ${where}: ${why}`);
  if (!/^[gbkd]\d{3}$/.test(u.id)) bad('header', 'id must be g, b, k or d plus three digits');
  if (!LEVELS.has(u.level)) bad('header', `unknown level "${u.level}"`);
  for (const f of ['title', 'pt', 'goal', 'scene']) if (!u[f]) bad('header', `missing "${f}"`);
  for (const [k, n] of Object.entries(LEAST)) if (u[k].length < n) bad(k, `needs at least ${n}, has ${u[k].length}`);
  if ((u.talk?.lines.length ?? 0) < 5 || (u.talk?.qs.length ?? 0) < 2) bad('talk', 'needs 5 lines and 2 questions');
  if (!u.read?.text.length || u.read.qs.length < 2) bad('read', 'needs a text and 2 questions');
  if (!u.sound?.use?.length || !u.sound.line) bad('sound', 'needs "use" and "line"');
  for (const s of u.sound?.use ?? []) if (!sounds.has(s)) bad('sound', `unknown sound "${s}"`);
  if (!u.role?.you || !u.role.they || !u.role.goal || !u.role.twist || u.role.lines.length < 3) bad('role', 'needs you, they, goal, twist and 3 lines');
  if (!u.write?.prompt || u.write.checks.length < 2) bad('write', 'needs a task and 2 criteria');
  if ((u.test?.qs.length ?? 0) < 3 || !u.test?.open) bad('test', 'needs 3 questions and an open task');

  if (u.why) checkWhy(u, bad);
  for (const c of u.covers ?? []) for (const p of c.in) if (!has(u, p)) bad(`covers "${c.pt}"`, `there is no ${p}`);

  const checkQuestion = (where, q) => questionProblems(q).forEach(p => bad(where, p));
  u.teach.forEach((t, i) => t.qs.forEach(q => checkQuestion(`teach ${i + 1}`, q)));
  if (!u.teach.every(t => t.qs.length)) bad('teach', 'every idea needs a question');
  u.teach.forEach((t, i) => { const j = u.teach.findIndex(x => x.en === t.en); if (j < i) bad(`teach ${j + 1} and ${i + 1}`, 'same idea'); });
  const asked = new Set();
  u.teach.forEach((t, i) => t.qs.forEach(q => { const k = JSON.stringify(q); if (asked.has(k)) bad(`teach ${i + 1}`, 'the unit already asks one of these questions'); asked.add(k); }));
  for (const [name, qs] of [['talk', u.talk?.qs], ['read', u.read?.qs], ['test', u.test?.qs]]) (qs ?? []).forEach(q => checkQuestion(name, q));
  u.watch.forEach((x, i) => { const problem = watchProblem(x); if (problem) bad(`watch ${i + 1}`, problem); });
  u.say.forEach((s, i) => { if (!s.target.includes('{')) bad(`say ${i + 1}`, 'no {target}'); });
  for (const w of u.words) {
    if (!POS.has(w.pos)) bad(`words ${w.w}`, `unknown class "${w.pos}"`);
    if (gapsIn(w.ex).filter(Array.isArray).length !== 1) bad(`words ${w.w}`, 'the example needs exactly one {word}');
  }
  for (const [where, s] of answers(u)) if (s[0] === '~') bad(where, `"~" outside the braces, in "${s}"`);
  for (const [where, s] of requests(u)) if (CLOCK.test(s ?? '')) bad(where, `no clock on the learner: "${s.slice(0, 60)}"`);
  if (stopProblem(u.usuk)) bad('usuk', stopProblem(u.usuk));
  for (const [where, s, wrong] of english(u)) {
    const problem = textProblem(s, wrong);
    if (problem) bad(where, problem);
    if (/[{}|]| =>| ::/.test(s ?? '')) bad(where, `stray mark in "${s.slice(0, 60)}"`);
  }
  return out;
}

/** The reasons: the idea, the uses, the "why" questions and what to ask yourself. */
export function checkWhy(u, bad) {
  const w = u.why, texts = [...w.core, w.tip, ...w.uses.flatMap(x => [x.form, x.when, x.why, x.pt]), ...w.asks.flatMap(x => [x.q, x.a])];
  if (!w.core.length) bad('why', 'needs the idea behind the unit');
  if (w.uses.length < 2) bad('why', 'needs at least 2 uses');
  if (w.asks.length < 2) bad('why', 'needs at least 2 questions');
  if (!w.tip) bad('why', 'needs "!", the question to ask yourself');
  w.uses.forEach((x, i) => {
    if (w.uses.findIndex(y => y.when === x.when) !== i) bad(`why use ${i + 1}`, 'same situation as another use');
    for (const s of [x.ex, x.more]) if (s && !/\{[^}]+\}/.test(s)) bad(`why use ${i + 1}`, 'mark the form with {}');
  });
  w.asks.forEach((x, i) => { if (!x.q.endsWith('?')) bad(`why question ${i + 1}`, 'must be a question'); });
  for (const s of texts) { const problem = markProblem(s); if (problem) bad('why', problem); }
}

/** Places of a unit that `~covers` can point at. */
const PLACES = {
  t: u => u.teach.length, x: u => u.watch.length, w: u => u.why?.uses.length ?? 0, q: u => u.why?.asks.length ?? 0,
  form: u => u.form.length, usuk: u => (u.usuk ? 1 : 0), words: u => u.words.length, talk: u => (u.talk ? 1 : 0), read: u => (u.read ? 1 : 0), say: u => u.say.length,
  pdf: u => u.refs.filter(r => r.unit || r.ex).length,
};
const has = (u, place) => { const m = /^([txwq])(\d+)$/.exec(place); return m ? +m[2] >= 1 && +m[2] <= PLACES[m[1]](u) : place in PLACES && place.length > 1 && PLACES[place](u) > 0; };

/** Checks what each unit says it teaches from the books. `loose` lists the sections and charts that no unit has yet. */
export function checkCovers(units, books) {
  const all = new Set(Object.entries(books).flatMap(([k, b]) => [
    ...Object.entries(b.units ?? {}).flatMap(([n, x]) => (x.s ?? []).map((_, i) => `${k} ${n}${String.fromCharCode(65 + i)}`)),
    ...(b.charts ?? []).map(([id]) => `${k} ${id}`),
  ]));
  const errors = [], seen = new Set();
  for (const u of units) for (const at of (u.covers ?? []).flatMap(c => c.at)) {
    const [book, name] = at.split(' '), n = /^(\d+)[A-H]$/.exec(name)?.[1];
    if (!all.has(at)) errors.push(`${u.at} ${u.id}: ${book} has no section ${name}`);
    else if (!u.refs.some(r => r.book === book && (r.unit ? String(r.unit) === n : true))) errors.push(`${u.at} ${u.id}: ${at} is not in the unit's refs`);
    seen.add(at);
  }
  return { errors, loose: [...all].filter(x => !seen.has(x)) };
}

/** Checks what the units take from the books. `loose` lists the units and exercises of the books that nobody has yet. */
export function checkBooks(units, books) {
  const errors = [], owner = new Map(), used = new Set();
  for (const u of units) for (const r of u.refs) {
    const book = books[r.book], say = text => errors.push(`${u.at} ${u.id}: ${text}`);
    if (r.unit) { if (!book?.units[r.unit]) say(`${r.book} has no unit ${r.unit}`); used.add(`${r.book} ${r.unit}`); continue; }
    const [from, to] = r.pages.map(p => pageOf(book, p));
    if (!from || !to) { say(`${r.book} has no page ${r.pages[from ? 1 : 0]}`); continue; }
    if (!r.ex) continue;
    if (!book.ex.some(e => e.c === r.chapter && e.n === r.ex[1])) say(`${r.book} has no exercise ${r.chapter}.${r.ex[1]}`);
    for (const e of book.ex.filter(e => e.c === r.chapter && e.n >= r.ex[0] && e.n <= r.ex[1])) {
      const n = `${e.c}.${e.n}`, page = e.crop[0][0];
      if (e.part && e.part !== 'I') continue; // it goes with the first part
      if (owner.has(n)) say(`${n} is already in ${owner.get(n)}`);
      if (page < from || page > to) say(`${n} is on page ${printed(book, page)}, outside pages ${r.pages.join(' to ')}`);
      owner.set(n, u.id);
    }
  }
  const loose = [
    ...Object.entries(books).flatMap(([k, b]) => Object.keys(b.units).map(n => `${k} ${n}`)).filter(n => !used.has(n)),
    ...Object.values(books).flatMap(b => b.ex ?? []).map(e => `${e.c}.${e.n}`).filter(n => !owner.has(n)),
  ];
  return { errors, loose };
}
