// Builds a sentence in any tense, piece by piece, so that the screen can show what each piece does.

/** Short verbs that end in consonant, vowel, consonant double the last letter. So do these longer ones, strong at the end. */
const LONG = new Set(('abet abhor abut acquit admit allot annul babysit beget begin beset bootleg commit compel concur confer control debug defer deter dispel eavesdrop embed emit equip ' +
  'excel expel forbid forget format handicap incur infer input kidnap leapfrog occur offset omit outbid outfit outrun outwit overlap overrun patrol permit prefer preset program propel ' +
  'rebel rebut recur refer refit regret remit repel rerun reset sidestep sublet submit transfer transmit typeset undercut underpin unpin unplug unwrap unzip upset zigzag').split(' '));
const SHORT = /^(?:[^aeiou]|qu)*[aeiou][^aeiouwxy]$/;
/** The verb as it stands before -ing and -ed: "stop" -> "stopp", "panic" -> "panick". */
const readied = v => (SHORT.test(v) || LONG.has(v) ? v + v.at(-1) : /ic$/.test(v) ? `${v}k` : v);
const HISSES = v => /(?:s|x|z|(?<!stoma)ch|sh|[^aeiou]o)$/.test(v) && v !== 'solo';

export const sOf = v => (v === 'have' ? 'has' : v === 'be' ? 'is' : HISSES(v) ? `${/z$/.test(v) ? readied(v) : v}es` : /[^aeiou]y$/.test(v) ? `${v.slice(0, -1)}ies` : `${v}s`);
export const ingOf = v => (/ie$/.test(v) ? `${v.slice(0, -2)}ying` : v !== 'be' && /[^eoy]e$/.test(v) ? `${v.slice(0, -1)}ing` : `${readied(v)}ing`);
export const edOf = v => (/e$/.test(v) ? `${v}d` : /[^aeiou]y$/.test(v) ? `${v.slice(0, -1)}ied` : `${readied(v)}ed`);

const PREFIXES = 'be for fore in inter mis out over re sub type un under up with'.split(' ');
/** Verbs that only look like a prefix and a verb of the table. */
const WHOLE = new Set('befit behave belay belie interleave outfit relay'.split(' '));
/** [past forms, participles]. A verb with a prefix changes like the verb inside it: "rewrite" like "write". */
function formsOf(verb, irregular) {
  if (Object.hasOwn(irregular, verb)) return irregular[verb].map(x => x.split('/'));
  const prefix = WHOLE.has(verb) ? undefined : PREFIXES.find(p => verb.startsWith(p) && Object.hasOwn(irregular, verb.slice(p.length)));
  return prefix ? irregular[verb.slice(prefix.length)].map(x => x.split('/').map(w => prefix + w)) : [[edOf(verb)], [edOf(verb)]];
}

/** The verb behind a form that somebody typed: "going" -> "go". What is already a verb of the table, or has no other behind it, stays. */
export function baseVerb(typed, irregular, isWord) {
  if (/^(?:am|is|are)$/.test(typed)) return 'be';
  if (Object.hasOwn(irregular, typed)) return typed;
  const table = Object.keys(irregular), cuts = ['s', 'es', 'd', 'ed', 'ing'].filter(end => typed.endsWith(end)).map(end => typed.slice(0, -end.length));
  const others = [...PREFIXES.filter(p => typed.startsWith(p)).flatMap(p => table.map(v => p + v)), ...cuts.flatMap(c => [c, `${c}e`, c.slice(0, -1), c.replace(/i$/, 'y'), c.replace(/y$/, 'ie')])];
  return [...table, ...others.filter(v => v.length > 2 && isWord(v))].find(v => [sOf(v), ingOf(v), ...formsOf(v, irregular).flat()].includes(typed)) ?? typed;
}

/** Alone, these would be heard as another word: the present of "read", the "tear" of the eye. The voice gets words that sound right. */
const HEARD = { read: 'read, red, red', tear: 'tare, tore, torn', wind: 'wined, wound up, wound up' };
/** The three forms for the voice: the first of each, and was and were together. @param {{b: string, p: string, pp: string}} v */
export const spokenForms = ({ b, p, pp }) => HEARD[b] ?? [b, ...(b === 'be' ? p.split('/') : [p.split('/')[0]]), pp.split('/')[0]].join(', ');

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
  const t = TENSES[tense], [past, participle] = formsOf(verb, irregular);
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
