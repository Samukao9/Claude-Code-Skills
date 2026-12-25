// "{It's|It is} cold." marks what the learner fills in. The first option is the best one.

/** -> [["It's", "It is"], " cold."] */
export function gapsIn(s) {
  const out = [];
  let last = 0;
  for (const m of s.matchAll(/\{([^}]*)\}/g)) {
    if (m.index > last) out.push(s.slice(last, m.index));
    out.push(m[1].split('|').map(x => x.trim()));
    last = m.index + m[0].length;
  }
  return last < s.length ? [...out, s.slice(last)] : out;
}

/** -> "It's cold." */
export const bare = s => s.replace(/\{([^}|]+)(?:\|[^}]*)?\}/g, '$1');

/** Without what is in parentheses, which is a clue for the gap and not a part of the sentence: "Come with {me} (I)." -> "Come with {me}." */
export const unclued = s => s.replace(/\s*\([^()]*\)/g, '').trim();

/** The clues apart from the sentence: " (wait / not) for me." -> [" ", ["wait / not"], " for me."] */
export const cluesIn = s => s.split(/\(([^()]*)\)/).map((p, i) => (i % 2 ? [p] : p)).filter(p => p !== '');
/** The language of a clue: a list can say that its clues are in Portuguese, and a choice between English words stays in English. */
export const tongueOf = (clue, lang) => (lang === 'pt' && !clue.includes(' / ') ? 'pt-BR' : null);

/** English set apart inside Portuguese, with the marks that the build writes: "O *be* some." -> ["O ", ["be"], " some."] */
export const tonguesIn = s => s.split(/\*([^*]+)\*/).map((p, i) => (i % 2 ? [p] : p)).filter(p => p !== '');
/** The same text without the marks, for what is copied, compared or sent to Claude. */
export const unmarked = s => s.replace(/\*([^*]+)\*/g, '$1');
/** With a capital at the beginning, whether the text begins with a mark or not. */
export const capital = s => s.replace(/^\*?\p{Ll}/u, c => c.toUpperCase());
