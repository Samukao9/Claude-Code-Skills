// Builds a sentence in any tense, piece by piece, so that the screen can show what each piece does.

const VOWEL = /[aeiou]/, HARD = /(s|x|z|ch|sh|o)$/;
/** Short verbs that end in consonant, vowel, consonant double the last letter. So do these longer ones, strong at the end. */
const doubles = v => (/^[^aeiou]*[aeiou][^aeiouwxy]$/.test(v) || /^(begin|forget|prefer|occur|admit|commit|permit|refer|regret|control|upset|babysit)$/.test(v));

export const sOf = v => (v === 'have' ? 'has' : v === 'be' ? 'is' : HARD.test(v) ? `${v}es` : /[^aeiou]y$/.test(v) ? `${v.slice(0, -1)}ies` : `${v}s`);
export const ingOf = v => (/ie$/.test(v) ? `${v.slice(0, -2)}ying` : v !== 'be' && /[^eoy]e$/.test(v) ? `${v.slice(0, -1)}ing` : doubles(v) ? `${v}${v.at(-1)}ing` : `${v}ing`);
export const edOf = v => (/e$/.test(v) ? `${v}d` : /[^aeiou]y$/.test(v) ? `${v.slice(0, -1)}ied` : doubles(v) ? `${v}${v.at(-1)}ed` : `${v}ed`);

/** name in English and Portuguese, the time it talks about, and the helpers before the verb: "+" marks the one that changes with the subject. */
export const TENSES = {
  'present-simple': { en: 'simple present', time: 'present', look: 'simple' },
  'present-continuous': { en: 'present continuous', time: 'present', look: 'continuous', aux: ['be'], end: 'ing' },
  'present-perfect': { en: 'present perfect', time: 'present', look: 'perfect', aux: ['have'], end: 'pp' },
  'present-perfect-continuous': { en: 'present perfect continuous', time: 'present', look: 'both', aux: ['have', 'been'], end: 'ing' },
  'past-simple': { en: 'simple past', time: 'past', look: 'simple' },
  'past-continuous': { en: 'past continuous', time: 'past', look: 'continuous', aux: ['were'], end: 'ing' },
  'past-perfect': { en: 'past perfect', time: 'past', look: 'perfect', aux: ['had'], end: 'pp' },
  'past-perfect-continuous': { en: 'past perfect continuous', time: 'past', look: 'both', aux: ['had', 'been'], end: 'ing' },
  'future-simple': { en: 'simple future', time: 'future', look: 'simple', aux: ['will'], end: 'base' },
  'future-continuous': { en: 'future continuous', time: 'future', look: 'continuous', aux: ['will', 'be'], end: 'ing' },
  'future-perfect': { en: 'future perfect', time: 'future', look: 'perfect', aux: ['will', 'have'], end: 'pp' },
  'future-perfect-continuous': { en: 'future perfect continuous', time: 'future', look: 'both', aux: ['will', 'have', 'been'], end: 'ing' },
  'going-to': { en: 'be going to', time: 'other', aux: ['be', 'going to'], end: 'base' },
  'used-to': { en: 'used to', time: 'other' },
  would: { en: 'would', time: 'other', aux: ['would'], end: 'base' },
  'would-have': { en: 'would have', time: 'other', aux: ['would', 'have'], end: 'pp' },
};

const one = s => /^(he|she|it)$/i.test(s);
/** The helper that agrees with the subject. */
const agree = (aux, s) => ({ be: /^i$/i.test(s) ? 'am' : one(s) ? 'is' : 'are', were: one(s) || /^i$/i.test(s) ? 'was' : 'were', have: one(s) ? 'has' : 'have' })[aux] ?? aux;

const pieceOf = (verb, text) => {
  const tail = /(ing|ied|ed|ies|es|s|d)$/.exec(text)?.[0] ?? '';
  return { k: 'verb', text, ...(text !== verb && tail && text.slice(0, -tail.length).startsWith(verb.slice(0, Math.max(1, verb.length - 2))) && { end: tail.length }) };
};

/**
 * `rest` is what comes after the verb: "home", "an email".
 * @param {{tense: string, subject: string, verb: string, form: '+'|'-'|'?', rest?: string, irregular: Record<string, [string, string]>}} what
 * @returns {{k: 'subject'|'aux'|'not'|'verb'|'rest'|'end', text: string, end?: number}[]}
 */
export function conjugate({ tense, subject, verb, form = '+', rest: tail = '', irregular }) {
  const t = TENSES[tense], [past, participle] = irregular[verb]?.map(x => x.split('/')) ?? [[edOf(verb)], [edOf(verb)]];
  const was = past.length > 1 && verb === 'be' ? agree('were', subject) : past[0];
  let aux = t.aux ? t.aux.map((a, i) => (i === 0 ? agree(a, subject) : a)) : [], main;
  if (t.aux) main = { ing: ingOf(verb), pp: participle[0], base: verb }[t.end];
  else if (tense === 'used-to') { main = form === '+' ? verb : `use to ${verb}`; aux = form === '+' ? ['used to'] : ['did']; }
  else if (verb === 'be') { aux = [tense === 'past-simple' ? was : agree('be', subject)]; main = ''; }
  else if (form === '+') main = tense === 'past-simple' ? was : one(subject) ? sOf(verb) : verb;
  else { aux = [tense === 'past-simple' ? 'did' : one(subject) ? 'does' : 'do']; main = verb; }

  const inner = /^i$/i.test(subject) ? 'I' : subject.toLowerCase(), cap = s => s[0].toUpperCase() + s.slice(1);
  const helpers = aux.map(text => ({ k: 'aux', text })), rest = [...(main ? [pieceOf(verb, main)] : []), ...(tail ? [{ k: 'rest', text: tail }] : [])];
  if (form === '?') return [{ k: 'aux', text: cap(helpers[0].text) }, { k: 'subject', text: inner }, ...helpers.slice(1), ...rest, { k: 'end', text: '?' }];
  const [first, ...others] = helpers;
  return [{ k: 'subject', text: cap(inner) }, ...(first ? [first] : []), ...(form === '-' ? [{ k: 'not', text: 'not' }] : []), ...others, ...rest];
}

const TAIL = { am: "'m", is: "'s", are: "'re", has: "'s", have: "'ve", had: "'d", will: "'ll", would: "'d" };
const NOT = { will: "won't", am: null };
/** The way people say it, or null when there is nothing to join. */
export function contracted(pieces) {
  const [who, aux, not, ...rest] = pieces, say = list => list.map(p => p.text ?? p).join(' ');
  if (who.k !== 'subject' || aux?.k !== 'aux') return null;
  if (not?.k === 'not') return aux.text === 'am' ? say([`${who.text}'m`, 'not', ...rest]) : say([who, NOT[aux.text] ?? `${aux.text}n't`, ...rest]);
  return TAIL[aux.text] && pieces.length > 2 ? say([who.text + TAIL[aux.text], ...pieces.slice(2)]) : null;
}
