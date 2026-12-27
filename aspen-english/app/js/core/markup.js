// "{It's|It is} cold." marks what the learner fills in. The first option is the best one. "~" opens an option that is right English and is not the form in training: "They {have sold|~sold} it."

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

/** An option after what comes before it: "There " + "'ll" is one word, "I" + "forgot" are two, "did" + "n't" is one. */
const joined = (before, o) => (/^['’]/.test(o) ? before.trimEnd() : /\p{L}$/u.test(before) && /^(?!n['’]t)\p{L}/u.test(o) ? `${before} ` : before) + o;
/** Every sentence that the marks stand for, the best one first: "{It's|It is} {cold|~freezing}." -> It's cold. It's freezing. It is cold. It is freezing. */
export const spread = s => gapsIn(s).reduce((all, p) => all.flatMap(before => (Array.isArray(p) ? p.map(o => joined(before, o.replace(/^~/, ''))) : [before + p])), ['']);
/** The sentence with one text in each of its gaps. */
export function inPlace(stem, texts) { let i = 0; return stem.reduce((before, p) => (Array.isArray(p) ? joined(before, texts[i++]) : before + p), ''); }

/** Without what is in parentheses, which is a clue for the gap and not a part of the sentence: "Come with {me} (I)." -> "Come with {me}." */
export const unclued = s => s.replace(/\s*\([^()]*\)/g, '').trim();

/** What goes in each blank of a choice: one part for each, "a, the". A blank that takes no word is written "-", and here it is ''. */
export const partsOf = (option, blanks) => (blanks > 1 ? option.split(', ') : [option]).map(p => (p === '-' ? '' : p));
/** The sentence of a choice with its blanks filled, the way it is said. */
export function filled(stem, option) {
  const pieces = stem.split('__'), parts = partsOf(option, pieces.length - 1);
  const s = pieces.reduce((done, p, i) => (parts[i - 1] ? done + parts[i - 1] : done.trimEnd()) + p).trim();
  return stem.startsWith('__') ? capital(s) : s;
}
export const NOTHING = '(nada)';
/** An option the way the learner reads it. */
export const shownOption = o => o.split(', ').map(p => (p === '-' ? NOTHING : p)).join(', ');

/** The clues apart from the sentence: " (wait / not) for me." -> [" ", ["wait / not"], " for me."] */
export const cluesIn = s => s.split(/\(([^()]*)\)/).map((p, i) => (i % 2 ? [p] : p)).filter(p => p !== '');
/** The language of a clue: a list can say that its clues are in Portuguese, and a choice between English words stays in English. */
export const tongueOf = (clue, lang) => (lang === 'pt' && !clue.includes(' / ') ? 'pt-BR' : null);

/** English set apart inside Portuguese, with the marks that the build writes: "O *be* some." -> ["O ", ["be"], " some."] */
export const tonguesIn = s => s.split(/\*([^*]+)\*/).map((p, i) => (i % 2 ? [p] : p)).filter(p => p !== '');
/** The same text without the marks, for what is copied, compared or sent to Claude. */
export const unmarked = s => s.replace(/\*([^*]+)\*/g, '$1');
/** The sentences of a text. The period of "Mr." or of an initial does not end one. */
export const sentences = text => text.split(/(?<=[.!?]["')]?)(?<!\b(?:Mr|Mrs|Ms|Dr|St|[A-Z])\.) (?=["'(]?[A-Z])/);
/** The sentence that is at one place of a text, counted in letters. */
export function sentenceAt(text, place) { let end = 0; return sentences(text).find(s => (end += s.length + 1) > place) ?? text; }

/** With a capital at the beginning, whether the text begins with a mark or not. */
export const capital = s => s.replace(/^\*?\p{Ll}/u, c => c.toUpperCase());
