// American pronunciation: ARPAbet to IPA, and what happens to words in connected speech.

const VOWELS = {
  AA: 'ɑ', AE: 'æ', AO: 'ɔ', AW: 'aʊ', AY: 'aɪ', EH: 'ɛ', EY: 'eɪ', IH: 'ɪ', IY: 'i', OW: 'oʊ', OY: 'ɔɪ', UH: 'ʊ', UW: 'u',
};
const CONSONANTS = {
  B: 'b', CH: 'tʃ', D: 'd', DH: 'ð', F: 'f', G: 'ɡ', HH: 'h', JH: 'dʒ', K: 'k', L: 'l', M: 'm', N: 'n', NG: 'ŋ', P: 'p', R: 'r', S: 's', SH: 'ʃ',
  T: 't', TH: 'θ', V: 'v', W: 'w', Y: 'j', Z: 'z', ZH: 'ʒ',
};
const ONSETS = new Set(('P L|P R|B L|B R|T R|D R|K L|K R|G L|G R|F L|F R|TH R|SH R|S P|S T|S K|S M|S N|S L|S W|T W|D W|K W|G W|TH W|P Y|B Y|F Y|V Y|M Y|K Y|HH Y|' +
  'S P R|S P L|S T R|S K R|S K W|S P Y|S K Y').split('|'));

const isVowel = p => /\d$/.test(p);
const legalOnset = c => (c.length === 0 ? true : c.length === 1 ? c[0] !== 'NG' : ONSETS.has(c.join(' ')));

function phoneToIpa(p) {
  if (!isVowel(p)) return CONSONANTS[p];
  const base = p.slice(0, -1), stressed = p.at(-1) !== '0';
  if (base === 'ER') return stressed ? 'ɝ' : 'ɚ';
  if (base === 'AH') return stressed ? 'ʌ' : 'ə';
  return VOWELS[base];
}

function syllables(phones) {
  const nuclei = phones.flatMap((p, i) => (isVowel(p) ? [i] : []));
  const starts = nuclei.map((n, k) => {
    if (k === 0) return 0;
    let s = nuclei[k - 1] + 1;
    while (!legalOnset(phones.slice(s, n))) s++;
    return s;
  });
  return starts.map((s, k) => phones.slice(s, starts[k + 1] ?? phones.length));
}

const hasFlap = phones => phones.some((p, i) => p === 'T' && i > 0 && (isVowel(phones[i - 1]) || phones[i - 1] === 'R') && /^[A-Z]+0$/.test(phones[i + 1] ?? ''));

/** @returns {{phones: string[], ipa: string, syl: number, strong: number, flap?: true}} */
export function toEntry(arpabet) {
  const phones = arpabet.trim().split(/\s+/);
  const syl = syllables(phones);
  const stressOf = s => s.find(isVowel)?.at(-1);
  const mark = s => (syl.length < 2 ? '' : { 1: 'ˈ', 2: 'ˌ' }[stressOf(s)] ?? '');
  const strong = Math.max(syl.findIndex(s => stressOf(s) === '1'), 0) + 1;
  return { phones, ipa: syl.map(s => mark(s) + s.map(phoneToIpa).join('')).join(''), syl: syl.length, strong, ...(hasFlap(phones) && { flap: true }) };
}

/** A sound goes between slashes. Signs for stress, tone and linking, and the written short forms, stand alone. */
export const signs = ipa => ipa.split(' ').map(x => (/[a-zɐ-ʯæðŋθ]/i.test(x) && !x.includes("'") ? `/${x}/` : x)).join(' ');

const WEAK = {
  a: 'ə', an: 'ən', the: 'ðə', and: 'ən', or: 'ɚ', but: 'bət', to: 'tə', of: 'əv', for: 'fɚ', from: 'frəm', at: 'ət', in: 'ɪn', on: 'ɑn', by: 'baɪ', with: 'wɪð', as: 'əz', than: 'ðən', that: 'ðət', if: 'ɪf',
  i: 'aɪ', you: 'jə', he: 'i', she: 'ʃi', it: 'ɪt', we: 'wi', they: 'ðeɪ', me: 'mi', him: 'ɪm', her: 'ɚ', us: 'əs', them: 'ðəm', my: 'maɪ', your: 'jɚ', his: 'ɪz', our: 'ɑr', their: 'ðɚ', its: 'ɪts', there: 'ðɚ',
  am: 'əm', is: 'ɪz', are: 'ɚ', was: 'wəz', were: 'wɚ', be: 'bi', been: 'bɪn', do: 'də', does: 'dəz', did: 'dɪd', have: 'əv', has: 'əz', had: 'əd',
  can: 'kən', could: 'kəd', will: 'əl', would: 'wəd', should: 'ʃəd', must: 'məst', might: 'maɪt', may: 'meɪ', some: 'səm', so: 'soʊ',
  "i'm": 'aɪm', "it's": 'ɪts', "you're": 'jɚ', "we're": 'wɪr', "they're": 'ðɚ', "he's": 'iz', "she's": 'ʃiz', "that's": 'ðæts', "there's": 'ðɚz',
  "i'll": 'aɪl', "you'll": 'jəl', "we'll": 'wɪl', "he'll": 'il', "she'll": 'ʃil', "they'll": 'ðeɪl', "it'll": 'ɪɾəl', "i've": 'aɪv', "you've": 'juv', "we've": 'wiv', "they've": 'ðeɪv',
  "i'd": 'aɪd', "you'd": 'jud', "he'd": 'id', "she'd": 'ʃid', "we'd": 'wid', "they'd": 'ðeɪd', let: 'lɛt', "let's": 'lɛts',
};
// These are strong when they close a phrase: "Yes, I am." "Who is it for?"
const STRONG_AT_END = new Set('am is are was were be do does did have has had can could will would should must might may to of for from at in on by with there'.split(' '));

const REDUCTIONS = [
  ['what do you', 'whaddaya'], ['what are you', 'whaddaya'], ['a lot of', 'a lotta'], ['going to', 'gonna', 'verb'], ['want to', 'wanna', 'verb'], ['got to', 'gotta', 'verb'],
  ['have to', 'hafta', 'verb'], ['has to', 'hasta', 'verb'], ['used to', 'useta'], ['supposed to', 'sposta', 'verb'], ['did you', 'didja'], ['would you', 'wouldja'], ['could you', 'couldja'],
  ["don't you", 'doncha'], ["didn't you", 'didncha'], ["won't you", 'woncha'], ["can't you", 'cancha'], ['got you', 'gotcha'], ["don't know", 'dunno'], ['out of', 'outta'], ['kind of', 'kinda'], ['sort of', 'sorta'],
  ['lots of', 'lotsa'], ['let me', 'lemme'], ['give me', 'gimme'], ['should have', 'shoulda', 'participle'], ['could have', 'coulda', 'participle'], ['would have', 'woulda', 'participle'],
  ['might have', 'mighta', 'participle'], ['must have', 'musta', 'participle'],
];
const NOT_A_VERB = new Set(('the a an my your his her our their its this that these those some any every each all both no one two three what which where who how it him them us me you ' +
  'work school bed church college class town lunch dinner breakfast bars places parties and or but in on at with for from').split(' '));

const isVowelStart = e => e && isVowel(e.phones[0]);
const lastPhone = e => e?.phones.at(-1) ?? '';
const PALATAL = { T: 'tʃ', D: 'dʒ', S: 'ʃ', Z: 'ʒ' };

function split(sentence) {
  return sentence.replace(/[\u2018\u2019]/g, "'").split(/\s+/).filter(Boolean).map(raw => {
    const [, pre, w, post] = /^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u.exec(raw);
    return { pre, w, post, low: w.toLowerCase() };
  });
}

/**
 * @param {string} sentence
 * @param {(word: string) => ReturnType<typeof toEntry> | null} lookup
 * @returns {{words: {pre: string, w: string, post: string, strong: boolean, link: string, ipa?: string}[], notes: {span: string, says: string, kind: string}[]}}
 */
export function annotate(sentence, lookup) {
  const words = split(sentence).map(x => ({ ...x, entry: lookup(x.low) }));
  const pauses = i => i === words.length - 1 || /[^'\s]/.test(words[i].post) || /[^'\s]/.test(words[i + 1]?.pre ?? '');
  const notes = [];
  const used = new Set();
  // "There is a line" is weak; "over there" is a place and stays strong.
  const opens = i => (!pauses(i) && /^(is|are|was|were|has|have|had|will|would|could|can|might|may|must|should|used|isn't|aren't|wasn't|weren't|won't)$/.test(words[i + 1].low)) || (i > 0 && !pauses(i) && /^(is|are|was|were|isn't|aren't|wasn't|weren't|will|has|have)$/.test(words[i - 1].low));
  words.forEach((x, i) => {
    const weak = x.low === 'there' && !opens(i) ? null : WEAK[x.low];
    x.strong = !weak || (STRONG_AT_END.has(x.low) && pauses(i) && i > 0);
    x.ipa = weak && !x.strong ? weak : x.entry?.ipa;
    x.link = !pauses(i) && x.entry && !isVowel(lastPhone(x.entry)) && isVowelStart(words[i + 1].entry) ? '‿' : '';
  });
  const at = (i, phrase) => {
    const p = phrase.split(' ');
    return p.every((w, k) => words[i + k]?.low === w && !used.has(i + k) && (k === p.length - 1 || !pauses(i + k))) ? p.length : 0;
  };
  const spanOf = (i, n) => words.slice(i, i + n).map(x => x.w).join(' ');
  words.forEach((_, i) => {
    for (const [phrase, says, needs] of REDUCTIONS) {
      const n = at(i, phrase);
      if (!n) continue;
      const next = pauses(i + n - 1) ? null : words[i + n];
      if (needs && (!next || NOT_A_VERB.has(next.low) || /^\p{Lu}/u.test(next.w))) continue;
      for (let k = 0; k < n; k++) used.add(i + k);
      notes.push({ span: spanOf(i, n), says, kind: 'reduction' });
      break;
    }
  });
  words.forEach((x, i) => {
    const y = words[i + 1];
    if (pauses(i) || used.has(i) || !x.entry || !y.entry) return;
    const end = lastPhone(x.entry), before = x.entry.phones.at(-2) ?? '';
    if (PALATAL[end] && /^(you|your|you're|yet|year|years)$/.test(y.low)) notes.push({ span: spanOf(i, 2), says: PALATAL[end], kind: 'palatal' });
    else if ((end === 'T' || end === 'D') && (isVowel(before) || before === 'R') && isVowelStart(y.entry)) {
      notes.push({ span: spanOf(i, 2), says: `${x.ipa.slice(0, -1)}ɾ‿${y.ipa}`.replace(/[ˈˌ]/g, ''), kind: 'flap' });
    } else if (/^(he|him|his|her)$/.test(y.low) && !isVowel(end) && !y.strong) notes.push({ span: spanOf(i, 2), says: `${x.ipa}‿${WEAK[y.low]}`.replace(/[ˈˌ]/g, ''), kind: 'h-drop' });
  });
  return { words: words.map(({ pre, w, post, strong, link, ipa }) => ({ pre, w, post, strong, link, ...(ipa && { ipa }) })), notes };
}

const CLAUSE = /^(and|but|or|so|because|when|if|before|after|that|who|which|where|while|until|than|although|unless|since|as)$/i;
const PREPOSITION = /^(in|at|on|for|with|to|from|by|about|into|of)$/i;

function cut(words) {
  if (words.length <= 6) return [words];
  const middle = words.length / 2;
  const nearest = test => words.map((w, i) => [i, w]).filter(([i, w]) => i >= 2 && i <= words.length - 2 && test.test(w)).sort((a, b) => Math.abs(a[0] - middle) - Math.abs(b[0] - middle))[0]?.[0];
  const i = nearest(CLAUSE) ?? (words.length > 8 ? nearest(PREPOSITION) : undefined);
  return i ? [...cut(words.slice(0, i)), ...cut(words.slice(i))] : [words];
}

/** Breath groups for shadowing. */
export function chunk(sentence) {
  return sentence.split(/(?<=[,;:.!?])\s+/).flatMap(part => cut(part.split(/\s+/))).map(w => w.join(' '));
}
