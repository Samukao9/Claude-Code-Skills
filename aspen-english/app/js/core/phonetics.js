// American pronunciation: ARPAbet to IPA, and what happens to words in connected speech.
import { weakForms, otherReading, TITLE } from './weak.js';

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
  const pauses = i => i === words.length - 1 || (/[^'\s]/.test(words[i].post) && !TITLE.test(words[i].low)) || /[^'\s]/.test(words[i + 1]?.pre ?? '');
  const weakOf = weakForms(words.map(x => ({ ...x, vowel: !!isVowelStart(x.entry) })), pauses);
  const notes = [];
  const used = new Set();
  words.forEach((x, i) => {
    const weak = weakOf(i);
    x.strong = !weak;
    x.ipa = weak || otherReading(words, i, pauses) || x.entry?.ipa;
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
    } else if (/^(he|him|his|her)$/.test(y.low) && !isVowel(end) && !y.strong) notes.push({ span: spanOf(i, 2), says: `${x.ipa}‿${y.ipa}`.replace(/[ˈˌ]/g, ''), kind: 'h-drop' });
  });
  return { words: words.map(({ pre, w, post, strong, link, ipa }) => ({ pre, w, post, strong, link, ...(ipa && { ipa }) })), notes };
}

const set = s => new Set(s.split(' '));
const CLAUSE = set('and but or so because when if before after that who whom which where while until than although unless since as');
const PREPOSITION = set('in at on for with to from by about into');
/** The voice never stops after these: "out of", "as if", "in that drawer". */
const HOLDS = set('as so such in on at of for with to from by into about than and but or not even just only out');
const TAKES_TO = set('going used supposed had have has got want wants wanted how what where ought able need needs try tries tried trying');
const AFTER_SO = set('i you he she it we they the a my your his her our their that then there this people nobody everybody');

/** Whether a clause opens at word i, so that a breath can come before it. */
function opensClause(words, i, weakOf) {
  const [z, a, w, b, c] = [-2, -1, 0, 1, 2].map(k => words[i + k]?.low ?? '');
  if (/^(?:and|but|or)$/.test(w)) return true; // "came in | and ate"
  if (!CLAUSE.has(w) || HOLDS.has(a)) return false;
  if (w === 'that') return !!weakOf(i);
  if (w === 'as') return /^(?:if|though|long|soon|far)$/.test(b) || (b !== 'well' && z !== 'as' && c !== 'as');
  if (w === 'so') return AFTER_SO.has(b) && !/^(?:says?|said|think|hope|do|does|did|is|was|been?)$/.test(a);
  return true;
}
const opensPlace = (words, i) => PREPOSITION.has(words[i].low) && !HOLDS.has(words[i - 1].low) && !CLAUSE.has(words[i + 1]?.low) && !(words[i].low === 'to' && TAKES_TO.has(words[i - 1].low));

function breathe(words) {
  const weakOf = weakForms(words, i => i === words.length - 1);
  const cut = (from, to) => {
    const size = to - from, middle = from + size / 2;
    if (size <= 6) return [[from, to]];
    const nearest = (test, room) => words.map((_, i) => i).filter(i => i >= from + room && i <= to - room && test(words, i, weakOf)).sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle))[0];
    const i = nearest(opensClause, 2) ?? (size > 8 ? nearest(opensPlace, 3) : undefined);
    return i ? [...cut(from, i), ...cut(i, to)] : [[from, to]];
  };
  return cut(0, words.length).map(([a, b]) => words.slice(a, b).map(x => x.pre + x.w + x.post).join(' '));
}

/** Breath groups for shadowing. */
export function chunk(sentence) {
  return sentence.split(/(?<=[,;:.!?])(?<!\b(?:Mr|Mrs|Ms|Dr|St)\.)(?!(?<=\b[ap]\.m\.)\s+\p{Ll})\s+/u).flatMap(part => breathe(split(part)));
}
