// The little words of English, whose sound depends on their place in the sentence.

const WEAK = {
  a: 'ə', an: 'ən', the: 'ðə', and: 'ən', or: 'ɚ', but: 'bət', to: 'tə', of: 'əv', for: 'fɚ', from: 'frəm', at: 'ət', in: 'ɪn', on: 'ɑn', by: 'baɪ', with: 'wɪð', as: 'əz', than: 'ðən', that: 'ðət', if: 'ɪf',
  i: 'aɪ', you: 'jə', he: 'i', she: 'ʃi', it: 'ɪt', we: 'wi', they: 'ðeɪ', me: 'mi', him: 'ɪm', her: 'ɚ', us: 'əs', them: 'ðəm', my: 'maɪ', your: 'jɚ', his: 'ɪz', our: 'ɑr', their: 'ðɚ', its: 'ɪts', there: 'ðɚ',
  am: 'əm', is: 'ɪz', are: 'ɚ', was: 'wəz', were: 'wɚ', be: 'bi', been: 'bɪn', do: 'də', does: 'dəz', did: 'dɪd', have: 'əv', has: 'əz', had: 'əd',
  can: 'kən', could: 'kəd', will: 'əl', would: 'wəd', should: 'ʃəd', must: 'məst', might: 'maɪt', may: 'meɪ', some: 'səm', so: 'soʊ',
  "i'm": 'aɪm', "it's": 'ɪts', "you're": 'jɚ', "we're": 'wɪr', "they're": 'ðɚ', "he's": 'iz', "she's": 'ʃiz', "that's": 'ðæts', "there's": 'ðɚz',
  "i'll": 'aɪl', "you'll": 'jəl', "we'll": 'wɪl', "he'll": 'il', "she'll": 'ʃil', "they'll": 'ðeɪl', "it'll": 'ɪɾəl', "i've": 'aɪv', "you've": 'juv', "we've": 'wiv', "they've": 'ðeɪv',
  "i'd": 'aɪd', "you'd": 'jud', "he'd": 'id', "she'd": 'ʃid', "we'd": 'wid', "they'd": 'ðeɪd', let: 'lɛt', "let's": 'lɛts',
};
/** The H is lost only in the middle of a phrase, and "will" needs something before it to lean on. */
const FIRST = { he: 'hi', his: 'hɪz', her: 'hɚ', "he's": 'hiz', "he'll": 'hil', "he'd": 'hid', have: 'həv', has: 'həz', had: 'həd', will: 'wɪl' };
const BEFORE_VOWEL = { the: 'ði', to: 'tu', do: 'du', you: 'ju' };
const HAVE_TO = { have: 'hæf', has: 'hæs', had: 'hæd' };

const set = s => new Set(s.split(' '));
// These are strong when they close a phrase: "Yes, I am." "Who is it for?"
const STRONG_AT_END = set('am is are was were be do does did have has had can could will would should must might may to of for from at in on by with there some');
const HELPER = set('am is are was were have has had do does did can could will would should must might may');
const BE = set('am is are was were be been');
const PRONOUN = set('i you he she it we they');
const NEVER_OBJECT = set('i he she we they');
const DETERMINER = set('the a an my your his her its our their this these those some any no');
const PEOPLE = set('nobody somebody someone everybody everyone anyone anybody nothing something everything there who two three four five six seven eight nine ten most all');
/** After one of these a verb does its own work: "to have lunch", "I'll do it". */
const LEADS = set("to will would can could shall should may might must let's please don't doesn't didn't won't can't couldn't wouldn't shouldn't i'll you'll he'll she'll it'll we'll they'll i'd you'd he'd she'd we'd they'd");
/** The helper trades places with the subject after these, even without a question. The adverbs do it only when they open the phrase. */
const TURNS = set('so neither nor'), TURNS_FIRST = set('never rarely seldom hardly only');
const ASKS = set('what where when why how who which whose long often many much time far old kind well');
const NOT_DOING = set('need seed speed hundred indeed naked');
const DONE = set('been gone done had made said told sold held heard left lost kept slept felt met read led fed set put cut shut hit hurt cost quit come become run begun drunk sung rung sunk swum won found bound stood understood thought ' +
  'bought brought caught taught fought sent spent lent built paid laid meant sat got gotten spun stuck struck hung sworn worn torn born flown grown known shown thrown blown drawn seen eaten beaten written ridden hidden given driven ' +
  'risen taken shaken broken spoken stolen woken chosen frozen fallen forgotten forgiven proven bitten better');
const BETWEEN = /^(?:not|never|ever|always|just|also|even|still|now|once|often|long|all|both|almost|only|already|.{2,}ly)$/;
/** After a noun in the plural these can only be verbs: "banks that lend". */
const VERBS = set('agree lend live work make go come want need have do know look say get keep help take give run sell leave stay buy pay think use like feel see');
const ONE_WITH_S = /(?:ss|us|is|news|gas|lens)$/;

/** Mr., Mrs., Dr.: the point after them closes nothing. */
export const TITLE = /^(?:mr|mrs|ms|dr|st)$/;

const isDone = w => DONE.has(w) || (/.{2,}ed$/.test(w) && !NOT_DOING.has(w));

/**
 * @param {{low: string, w: string, post: string, vowel: boolean}[]} words `vowel`: starts with the sound of a vowel
 * @param {(i: number) => boolean} pauses whether the voice stops after a word
 * @returns {(i: number) => string} the weak sound of a word, or '' for a word that keeps the sound of the dictionary
 */
export function weakForms(words, pauses) {
  const low = i => words[i]?.low ?? '';
  const next = i => (pauses(i) ? '' : low(i + 1)), prev = i => (i === 0 || pauses(i - 1) ? '' : low(i - 1));
  const isQuestion = i => { for (let k = i; k < words.length; k++) { const end = !TITLE.test(low(k)) && /[.?!;]/.exec(words[k].post); if (end) return end[0] === '?'; } return false; };
  const isName = i => !pauses(i) && /^\p{Lu}/u.test(words[i + 1].w);
  /** The helper stands before its subject: "do you", "so have wages", "what time does the bus". */
  const turned = i => {
    const a = prev(i), b = next(i);
    if (!b) return false;
    if (NEVER_OBJECT.has(b) || TURNS.has(a) || (TURNS_FIRST.has(a) && !prev(i - 1) && DETERMINER.has(b) && !LEADS.has(a))) return true;
    if (!isQuestion(i) || (PRONOUN.has(a) && a !== 'it')) return false;
    if (a === 'who') return b === 'you' || (DETERMINER.has(b) && !pauses(i + 1) && !pauses(i + 2) && !/^(?:here|there|today|now|tonight|every|on|in|at|for|with|after|before)$/.test(low(i + 3)));
    return !LEADS.has(a) && (!a || ASKS.has(a) || a === 'and' || a === 'but' || PRONOUN.has(b) || isName(i));
  };
  /** "have" with a participle ahead: "have never seen", "has the bus left". */
  const helpsParticiple = i => {
    let k = i + 1;
    if (turned(i)) { if (TURNS.has(prev(i))) return true; k += 1; if (DETERMINER.has(low(k - 1))) k += 1; }
    while (BETWEEN.test(low(k)) && !pauses(k)) k++;
    return !pauses(i) && isDone(low(k));
  };
  /** "that" between two parts: a person, a thing or a verb of its own comes next. */
  const joins = i => {
    const a = prev(i), b = next(i), bare = b.replace(/'.*$/, '');
    if (!a || !b) return false;
    if (PRONOUN.has(bare) || DETERMINER.has(bare) || PEOPLE.has(bare) || isName(i)) return true;
    if (/^(?:and|but|or|of|for|in|on|at|to|with|not|like|all)$/.test(a)) return false;
    return HELPER.has(b) || /n't$/.test(b) || (/s$/.test(b) && !ONE_WITH_S.test(b)) || (isDone(b) && /ed$/.test(b)) || (VERBS.has(b) && /(?:s|people)$/.test(a));
  };
  // "There is a line" only opens the sentence. "Over there" is a place.
  const opens = i => (!pauses(i) && /^(is|are|was|were|has|have|had|will|would|could|can|might|may|must|should|used|isn't|aren't|wasn't|weren't|won't)$/.test(low(i + 1))) || (i > 0 && !pauses(i) && /^(is|are|was|were|isn't|aren't|wasn't|weren't|will|has|have)$/.test(low(i - 1)));
  const isAsking = w => /^(?:what|where|when|why|how|who)$/.test(w);

  const isStrong = i => {
    const w = low(i), a = prev(i), b = next(i);
    if (i > 0 && STRONG_AT_END.has(w) && pauses(i)) return true;
    // "Are you?" and "How are you?", but "What time is it?"
    if (HELPER.has(w) && PRONOUN.has(b) && pauses(i + 1) && (!a || (BE.has(w) && isAsking(a) && !prev(i - 1)))) return true;
    if (PRONOUN.has(w) && pauses(i) && HELPER.has(a) && TURNS.has(prev(i - 1))) return true;
    switch (w) {
      case 'there': return !opens(i);
      case 'have': case 'has': case 'had': return b !== 'to' && !helpsParticiple(i);
      case 'do': case 'does': case 'did': return b !== 'not' && !turned(i);
      case 'that': return !joins(i);
      case 'some': return b === 'of' || pauses(i);
      case 'let': return b !== 'me';
      default: return false;
    }
  };
  return i => {
    const w = low(i);
    if (!WEAK[w] || isStrong(i)) return '';
    if (HAVE_TO[w] && next(i) === 'to') return HAVE_TO[w];
    if (BEFORE_VOWEL[w] && (pauses(i) || words[i + 1].vowel)) return BEFORE_VOWEL[w];
    return (!prev(i) && FIRST[w]) || WEAK[w];
  };
}

const VERB_AFTER = set("i you we they to will would can could should must may might don't didn't doesn't won't can't i'll you'll we'll they'll let's please");
const NOUN_AFTER = set('a an the no any some much my your his her its our their this that of in into with without for from');
/** What says how a thing is: "it was close", "so close", "a live show". */
const STATE_AFTER = set('am is are was were be been being so too very how really pretty quite get gets got come comes came stay stand sit live a an some any');
const HAPPENED = set('yesterday last ago');

/** The other reading of a word that has two, when its place asks for it: "it was read", "no use", "they refund it". */
export function otherReading(words, i, pauses) {
  const low = k => words[k]?.low ?? '', x = words[i], a = i > 0 && !pauses(i - 1) ? low(i - 1) : '';
  if (low(i + 1) === 'to' && !pauses(i)) {
    if (x.low === 'use' && (words.length === 2 || /^did(?:n't)?$/.test(a) || /^did(?:n't)?$/.test(low(i - 2)))) return 'jus';
    if (x.low === 'used') return BE.has(a) && a !== 'am' && !/ing$/.test(low(i + 2)) && VERBS.has(low(i + 2)) ? '' : 'just';
    if (x.low === 'supposed') return 'səˈpoʊst';
  }
  const { other, note = '' } = x.entry ?? {};
  if (!other) return '';
  if (x.low === 'read') return isPast(words, i, pauses) ? other : '';
  const state = STATE_AFTER.has(a) || /'(?:s|re|m)$/.test(a) || (x.low === 'close' && !pauses(i) && /^(?:to|by|call|friends?)$/.test(low(i + 1))) || (x.low === 'live' && low(i + 1) === 'music');
  return (note.startsWith('verbo') && VERB_AFTER.has(a)) || (note.startsWith('substantivo') && NOUN_AFTER.has(a)) || (note.startsWith('adjetivo') && state) ? other : '';
}

/** Whether "read" is the past, which is written like the present. "She read it": the present would have an -s. */
function isPast(words, i, pauses) {
  const low = k => words[k]?.low ?? '';
  let k = i - 1;
  while (BETWEEN.test(low(k)) && !pauses(k)) k--;
  if (k < 0 || pauses(k)) return false;
  if (/^(?:have|has|had|was|were|been|be|is|are|.+'ve)$/.test(low(k))) return true;
  if (LEADS.has(low(k)) || !PRONOUN.has(low(k)) || (HELPER.has(low(k - 1)) && !pauses(k - 1))) return false;
  if (/^(?:he|she|it)$/.test(low(k))) return true;
  const ends = j => /[.?!]/.test(words[j]?.post ?? '.');
  let from = i, to = i;
  while (!ends(from - 1)) from--;
  while (!ends(to)) to++;
  return words.slice(from, to + 1).some(x => HAPPENED.has(x.low));
}
