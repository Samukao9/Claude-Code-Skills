// Reads content/helpers.txt: the pages about be, do, have, to and the modals. "@ Title | about" opens the door to them, and
// "# key | name | forms | contractions | meaning | units" a page. The sections ~why, ~form, ~watch and ~usuk are the ones of the units.
import { bare } from '../app/js/core/markup.js';
import { tokens } from '../app/js/core/check.js';
import { SECTIONS, EMPTY, parseQuestion } from './parse.mjs';
import { unitsIn } from './lists.mjs';
import { checkWhy, markProblem, questionProblems, questionText, textProblem, watchProblem } from './validate.mjs';

const clean = s => s.trim().replace(/\s+/g, ' ');
const cells = s => s.split(' | ').map(clean);

const OWN = {
  why: SECTIONS.why, form: SECTIONS.form, watch: SECTIONS.watch, usuk: SECTIONS.usuk,
  /** What the word sounds like in a sentence said at a normal speed. */
  weak(x, line, fail) { const [w, ipa, ex, when] = cells(line); return when ? x.weak.push({ w, ipa, ex, when }) : fail('expected "words | sound | sentence | when"'); },
  quiz(x, line, fail) { const q = line.startsWith('? ') && parseQuestion(line.slice(2)); return q ? x.quiz.push(q) : fail('unreadable question'); },
  /** The second word of a pair is the first one seen from a distance. */
  pairs(x, line, fail) { const [a, b, one, two, why] = cells(line); return why ? x.pairs.push({ a, b, ex: [one, two], why }) : fail('expected "a | b | sentence | sentence | why"'); },
  /** One ending in Portuguese, one word in front in English. `key` is the helper on the bench. */
  bridge(x, line, fail) { const [pt, en, key] = cells(line); return key ? x.bridge.push({ pt, en, key }) : fail('expected "português | English | helper of the bench"'); },
};
const NEW = { why: EMPTY.why, form: () => [], watch: () => [], usuk: () => '', weak: () => [], quiz: () => [], pairs: () => [], bridge: () => [] };

/** @returns {{door: object, words: object[], errors: string[]}} */
export function parseHelpers(text, file) {
  const words = [], errors = [];
  let door = null, x = null, section = null;
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = clean(raw), fail = why => { errors.push(`${file}:${i + 1}: ${why}: ${line.slice(0, 80)}`); };
    if (!line) { if (x?.why) x.why.open = false; return; }
    if (line.startsWith('//')) return;
    if (line.startsWith('@ ')) { const [title, about] = cells(line.slice(2)); x = door = { title, about }; section = null; return; }
    if (line.startsWith('# ')) {
      const [key, name, forms, short, pt, units] = cells(line.slice(2));
      if (!units) return fail('expected "# key | name | forms | contractions | meaning | units"');
      const list = s => (s === '-' ? [] : s.split(',').map(clean));
      words.push(x = { key, name, forms: list(forms), short: list(short), pt, units: unitsIn(units) });
      section = null;
      return;
    }
    if (!x) return fail('text before the first page');
    if (line.startsWith('~')) {
      section = line.slice(1);
      if (!OWN[section]) { fail('unknown section'); section = 'unknown'; return; }
      x[section] = NEW[section]();
      return;
    }
    if (section === 'unknown') return;
    if (section) return void OWN[section](x, line, fail);
    if (line.startsWith('job: ')) x.job = line.slice(5); else fail('unknown header');
  });
  for (const y of [door, ...words]) if (y?.why) delete y.why.open;
  return { door, words, errors };
}

/** Every English sentence of a page, with its place. */
function* english(x) {
  for (const [i, u] of (x.why?.uses ?? []).entries()) for (const s of [u.ex, u.more]) if (s) yield [`why use ${i + 1}`, bare(s)];
  for (const [i, w] of (x.weak ?? []).entries()) yield [`weak ${i + 1}`, bare(w.ex)];
  for (const [i, w] of (x.watch ?? []).entries()) for (const s of w.right) yield [`watch ${i + 1}`, s];
  for (const [i, p] of (x.pairs ?? []).entries()) for (const s of p.ex) yield [`pairs ${i + 1}`, bare(s)];
  for (const [i, q] of (x.quiz ?? []).entries()) yield* questionText(`quiz ${i + 1}`, q);
}

/** Lowercase English words that need a pronunciation. */
export function helperWords({ door, words }) {
  const out = new Set();
  for (const x of [door, ...words]) for (const [, s] of english(x)) for (const w of tokens(s)) if (!/\d/.test(w)) out.add(w.toLowerCase());
  return out;
}

/** @param {string[]} ids every unit of the course @param {string[]} bench the helpers of the bench */
export function validateHelpers({ door, words }, ids, bench) {
  const out = [], keys = new Set();
  for (const x of [door, ...words]) {
    const name = x === door ? 'the door' : x.key, bad = (where, why) => out.push(`helpers ${name}, ${where}: ${why}`);
    const marked = (where, s) => { if (!/\{[^}]+\}/.test(s)) bad(where, 'mark the form with {}'); };
    if (x.why) checkWhy(x, bad); else bad('why', 'missing');
    for (const [where, s, wrong] of english(x)) { const problem = textProblem(s, wrong); if (problem) bad(where, problem); }
    for (const r of (x.form ?? []).slice(1)) for (const c of r) { const problem = textProblem(c); if (problem) bad('form', problem); }
    (x.weak ?? []).forEach((w, i) => marked(`weak ${i + 1}`, w.ex));
    (x.pairs ?? []).forEach((p, i) => p.ex.forEach(s => marked(`pairs ${i + 1}`, s)));
    (x.watch ?? []).forEach((w, i) => { const problem = watchProblem(w); if (problem) bad(`watch ${i + 1}`, problem); });
    (x.quiz ?? []).forEach((q, i) => { questionProblems(q).forEach(p => bad(`quiz ${i + 1}`, p)); if (!q.hint) bad(`quiz ${i + 1}`, 'no hint'); });
    for (const b of x.bridge ?? []) if (!bench.includes(b.key)) bad('bridge', `no helper "${b.key}" on the bench`);
    for (const s of [x.usuk, x.job, x.about, x.pt, ...(x.weak ?? []).map(w => w.when), ...(x.watch ?? []).map(w => w.why), ...(x.pairs ?? []).map(p => p.why), ...(x.quiz ?? []).flatMap(q => [q.hint, q.why])]) { const problem = markProblem(s); if (problem) bad('text', problem); }
    if (x === door) continue;
    if (keys.has(x.key)) bad('header', 'this page is here twice');
    keys.add(x.key);
    if (!x.job) bad('header', 'missing "job"');
    for (const u of x.units) if (!ids.includes(u)) bad('header', `no unit ${u}`);
    for (const need of ['form', 'weak', 'watch', 'quiz']) if (!x[need]?.length) bad(need, 'missing');
  }
  return out;
}

/** What the search finds: the door, the page of each word by any of its forms, and the doubts. */
/** What classes call them. The rest are modals. */
const NAMED = { be: 'verbo *to be*', do: 'verbo *to do*', have: 'verbo *to have*', to: 'marca do infinitivo' };
export function helperRows({ door, words }) {
  const doubts = (x, at) => (x.why?.asks ?? []).map((a, i) => ({ k: 'auxq', at, i, t: a.q }));
  return [
    { k: 'aux', at: '', t: door.title, a: 'auxiliar, ajudante, ajudantes, modal, modais, modal verbs, helping verbs' },
    ...words.map(w => ({ k: 'aux', at: w.key, t: [...new Set([w.key, ...w.forms, ...w.short])].join(', '), s: w.pt, a: NAMED[w.key] ?? 'modal' })),
    ...doubts(door, ''), ...words.flatMap(w => doubts(w, w.key)),
  ];
}
