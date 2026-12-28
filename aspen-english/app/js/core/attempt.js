// One question, from the first try to the explanation. States: open -> right | revealed (learn), open -> answered (test).
import { checkAnswer, maskHint } from './check.js';
import { inPlace } from './markup.js';

/** A sentence that the learner writes. No list has all the right ways to say it, so the app never closes it: the learner asks for the answer. What was dictated and the spelling of a word have only one. */
export const ownWords = q => q.k === 'full' && !!q.stem && !q.spell;
/** Whether the learner puts it into words of their own: the sentence in Portuguese, or `true` for a question about a text. An exercise about a form ("Passe para a negativa") keeps its words, and the sentence to correct is never its own correction. `q.from` is there when the Portuguese on the screen is the learner's own. */
export const fromOf = q => ownWords(q) && (q.lang === 'pt' ? q.from ?? q.stem : !q.instr && checkAnswer(q.stem, q.answers, { from: true }).verdict !== 'right');
const accepted = q => (q.k === 'pick' ? [q.options[0]] : q.k === 'gap' ? null : q.answers);
const gapsOf = q => q.stem.filter(Array.isArray);
/** What a gap is read with: the words right after it and after its clue, or nothing when a comma or the end of the sentence closes it. */
const afterGaps = q => q.stem.flatMap((p, i, all) => {
  if (!Array.isArray(p)) return [];
  const rest = typeof all[i + 1] === 'string' ? all[i + 1].replace(/^(?:\s*\([^()]*\))+/, '') : '';
  return [/^\s+[\p{L}\p{N}]/u.test(rest) ? rest : ''];
});

/** Whether each gap is in the middle of a sentence, and not at its start or at the start of a cell of a table. */
const insideOf = q => q.stem.flatMap((p, i, all) => (Array.isArray(p) ? [typeof all[i - 1] === 'string' && /[^\s.!?:"]\s+$/.test(all[i - 1])] : []));

export function solutionOf(q) {
  return q.k === 'gap' ? q.stem.map(p => (Array.isArray(p) ? p[0] : p)).join('').trim() : accepted(q)[0];
}

/** What comes back without counting as a try: something is missing, it is not in words, or it is right English and not the form in training. */
const SENT_BACK = ['empty', 'digits', 'aside'];

export function startAttempt(q, { mode = 'learn', isWord } = {}) {
  return { q, mode, isWord, status: 'open', tries: 0, helped: false, hints: [], ruledOut: [], last: null };
}

const nextHint = (a, answer) => {
  if (a.hints.length === 0 && a.q.hint) return a.q.hint;
  if (a.q.k === 'pick') return null;
  if (a.q.k === 'gap') { const masks = gapsOf(a.q).map((g, i) => (a.gaps?.[i] === 'right' ? null : maskHint('', g[0]))); return masks.length > 1 ? { masks } : masks[0]; }
  const near = a.last?.diff?.some(d => d.op === 'same') && a.last.target;
  return maskHint(answer ?? '', near || a.q.answers[0], { from: fromOf(a.q) });
};

/** `masks` has the letters of each gap that is not right yet. The new ones take the place of the old ones. */
const withHint = (a, answer) => {
  const hint = nextHint(a, answer);
  if (!hint || a.hints.some(h => String(h.masks ?? h) === String(hint.masks ?? hint))) return a;
  return { ...a, hints: [...a.hints.filter(h => !(h.masks && hint.masks)), hint] };
};

const close = a => ({ ...a, status: 'revealed', solution: solutionOf(a.q) });

/** What is no option of its gap can still make a right sentence: "it never {came}" with "arrived". The Portuguese on the screen says what the sentence has to mean, so there it is right English that is not in training. */
function fitting(q, answer, results, isWord) {
  const wrong = r => r.verdict === 'wrong';
  if (!q.whole || !results.some(wrong)) return results;
  const right = texts => checkAnswer(inPlace(q.stem, texts), q.whole.answers, { isWord, from: q.whole.pt }).verdict === 'right';
  const together = right(answer), first = gapsOf(q).map(g => g[0]);
  return results.map((r, i) => (wrong(r) && (together || right(first.map((x, k) => (k === i ? answer[k] : x)))) ? { verdict: 'aside', diff: [] } : r));
}

function judge(a, answer) {
  const { q } = a;
  if (q.inWords && answer.some(s => /\d/.test(s))) return { last: { verdict: 'digits', diff: [] } };
  const opts = { strictContractions: q.strict, exactSpelling: q.spell, isWord: a.isWord };
  if (q.k === 'pick') return { last: { verdict: answer ? (answer === q.options[0] ? 'right' : 'wrong') : 'empty', target: q.options[0], diff: [] } };
  if (q.k !== 'gap') return { last: checkAnswer(answer, q.answers, { ...opts, from: fromOf(q) }) };
  const after = afterGaps(q), inside = insideOf(q), alone = gapsOf(q).map((g, i) => checkAnswer(answer[i], g, { ...opts, after: after[i], inside: inside[i] }));
  const left = alone.filter(r => r.verdict === 'empty').length, results = left ? alone : fitting(q, answer, alone, a.isWord);
  const all = v => results.every(r => r.verdict === v);
  const good = r => r.verdict === 'right' || r.verdict === 'typo';
  const typos = results.flatMap(r => r.typos ?? []);
  const caps = [...new Set(results.flatMap(r => r.caps ?? []))];
  /** How each gap went. A test does not tell it before the end. */
  const gaps = a.mode !== 'test' && { gaps: results.map(r => (good(r) ? 'right' : r.verdict)) };
  if (left) return { last: { verdict: 'empty', left, diff: [] } };
  if (results.every(r => good(r) || r.verdict === 'aside') && !results.every(good)) return { last: { verdict: 'aside', diff: [] }, ...gaps };
  const verdict = all('right') ? 'right' : results.every(good) ? 'typo' : 'wrong';
  return { ...gaps, last: { verdict, diff: [], ...(typos.length && { typos }), ...(caps.length && verdict !== 'wrong' && { caps }) } };
}

/** @param {string|string[]} answer an array when the question has gaps */
export function submit(a, answer) {
  if (a.status !== 'open') return a;
  const judged = { ...a, ...judge(a, answer) };
  const { verdict } = judged.last;
  if (SENT_BACK.includes(verdict)) return judged;
  const counted = { ...judged, answer, tries: a.tries + 1 };
  const ok = verdict === 'right' || verdict === 'typo';
  if (a.mode === 'test') return { ...counted, status: 'answered', ok };
  if (ok) return { ...counted, status: 'right', solution: solutionOf(a.q) };
  if (a.q.k === 'pick') {
    const ruledOut = [...a.ruledOut, answer];
    return ruledOut.length >= a.q.options.length - 1 ? close({ ...counted, ruledOut }) : withHint({ ...counted, ruledOut }, answer);
  }
  return counted.tries >= 3 && !ownWords(a.q) ? close(counted) : withHint(counted, answer);
}

const tried = a => (typeof a.answer === 'string' ? a.answer : '');
/** Whether asking for a hint would show something new. Two are enough: after that comes the answer. */
export const hintLeft = a => a.mode !== 'test' && a.status === 'open' && a.hints.length < 2 && withHint(a, tried(a)) !== a;

export function askHint(a) {
  if (a.mode === 'test') throw new Error('No teste não há pista.');
  return { ...withHint(a, tried(a)), last: SENT_BACK.includes(a.last?.verdict) ? null : a.last, helped: true };
}

export function reveal(a) {
  if (!a.tries) throw new Error('A resposta só aparece depois de uma tentativa.');
  return close(a);
}

/** '1' first try, '2' with help, '0' not yet, null while open. */
export function evidence(a) {
  if (a.status === 'answered') return a.ok ? '1' : '0';
  if (a.status === 'revealed') return '0';
  if (a.status !== 'right') return null;
  return a.tries === 1 && !a.helped ? '1' : '2';
}
