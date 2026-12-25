// One question, from the first try to the explanation. States: open -> right | revealed (learn), open -> answered (test).
import { checkAnswer, maskHint } from './check.js';

const accepted = q => (q.k === 'pick' ? [q.options[0]] : q.k === 'gap' ? null : q.answers);
const gapsOf = q => q.stem.filter(Array.isArray);
/** What a gap is read with: the words right after it, or nothing when a comma or the end of the sentence closes it. */
const afterGaps = q => q.stem.flatMap((p, i) => (Array.isArray(p) ? [/^\s+[\p{L}\p{N}]/u.test(q.stem[i + 1] ?? '') ? q.stem[i + 1] : ''] : []));

export function solutionOf(q) {
  return q.k === 'gap' ? q.stem.map(p => (Array.isArray(p) ? p[0] : p)).join('').trim() : accepted(q)[0];
}

export function startAttempt(q, { mode = 'learn', isWord } = {}) {
  return { q, mode, isWord, status: 'open', tries: 0, helped: false, hints: [], ruledOut: [], last: null };
}

const nextHint = (a, answer) => {
  if (a.hints.length === 0 && a.q.hint) return a.q.hint;
  if (a.q.k === 'pick') return null;
  if (a.q.k === 'gap') return gapsOf(a.q).filter((_, i) => a.gaps?.[i] !== 'right').map(g => maskHint('', g[0])).join('   ');
  return maskHint(answer ?? '', a.q.answers[0]);
};

const withHint = (a, answer) => {
  const hint = nextHint(a, answer);
  return hint && !a.hints.includes(hint) ? { ...a, hints: [...a.hints, hint] } : a;
};

const close = a => ({ ...a, status: 'revealed', solution: solutionOf(a.q) });

function judge(a, answer) {
  const { q } = a;
  if (q.inWords && answer.some(s => /\d/.test(s))) return { last: { verdict: 'digits', diff: [] } };
  const opts = { strictContractions: q.strict, exactSpelling: q.spell, isWord: a.isWord };
  if (q.k === 'pick') return { last: { verdict: answer ? (answer === q.options[0] ? 'right' : 'wrong') : 'empty', target: q.options[0], diff: [] } };
  if (q.k !== 'gap') return { last: checkAnswer(answer, q.answers, opts) };
  const after = afterGaps(q), results = gapsOf(q).map((g, i) => checkAnswer(answer[i], g, { ...opts, after: after[i] }));
  const all = v => results.every(r => r.verdict === v);
  const good = r => r.verdict === 'right' || r.verdict === 'typo';
  const typos = results.flatMap(r => r.typos ?? []);
  const verdict = results.some(r => r.verdict === 'empty') ? 'empty' : all('right') ? 'right' : results.every(good) ? 'typo' : 'wrong';
  return { gaps: results.map(r => (good(r) ? 'right' : r.verdict)), last: { verdict, diff: [], ...(typos.length && { typos }) } };
}

/** @param {string|string[]} answer an array when the question has gaps */
export function submit(a, answer) {
  if (a.status !== 'open') return a;
  const judged = { ...a, ...judge(a, answer), answer };
  const { verdict } = judged.last;
  if (verdict === 'empty' || verdict === 'digits') return judged;
  const tried = { ...judged, tries: a.tries + 1 };
  const ok = verdict === 'right' || verdict === 'typo';
  if (a.mode === 'test') return { ...tried, status: 'answered', ok };
  if (ok) return { ...tried, status: 'right', solution: solutionOf(a.q) };
  if (a.q.k === 'pick') {
    const ruledOut = [...a.ruledOut, answer];
    return ruledOut.length >= a.q.options.length - 1 ? close({ ...tried, ruledOut }) : withHint({ ...tried, ruledOut }, answer);
  }
  return tried.tries >= 3 ? close(tried) : withHint(tried, answer);
}

export function askHint(a) {
  if (a.mode === 'test') throw new Error('No teste não há pista.');
  return { ...withHint(a, typeof a.answer === 'string' ? a.answer : ''), helped: true };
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
